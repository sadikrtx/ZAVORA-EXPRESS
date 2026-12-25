import type { Express, RequestHandler } from 'express';
import crypto from 'node:crypto';
import { eq, desc, and, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  sellerExternalConnections,
  externalProductLinks,
  externalSyncLogs,
  externalOrderPushes,
  zavoraApiKeys,
  resellerProducts,
  stores,
  orders,
  notifications,
  users,
  plans,
  resellerStoreLinks,
  featureRegistry,
  payverifySettings,
  externalSources,
} from '../db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  normalizeAppRole,
  maskSecretApiKey,
  sanitizeSafeHttpUrl,
} from '../utils/businessRules.ts';
import {
  encryptSecret,
  decryptSecret,
  generateIntegrationApiKey,
  hashIntegrationApiKey,
  verifyHashTimingSafe,
  validateExternalShopUrl,
} from '../utils/secretVault.ts';

export interface NormalizedExternalProduct {
  externalProductId: string;
  title: string;
  description: string;
  category: string;
  sku: string;
  priceBdt: number;
  stockQuantity: number;
  imageUrl: string;
  gallery: string[];
  variants: Array<{ name: string; sku?: string; priceBdt?: number; stock?: number }>;
  isActive: boolean;
  hash: string;
}

export function normalizeExternalProductPayload(raw: any): NormalizedExternalProduct | null {
  if (!raw || typeof raw !== 'object') return null;
  const externalProductId = String(
    raw.externalProductId ?? raw.external_id ?? raw.id ?? raw.productId ?? ''
  ).trim();
  if (!externalProductId) return null;

  const title = String(
    raw.title ?? raw.name ?? raw.product_name ?? raw.titleBn ?? ''
  ).trim().slice(0, 220);
  if (!title) return null;

  const description = String(raw.description ?? raw.details ?? title).trim().slice(0, 8000);
  const category = String(raw.category ?? raw.categoryName ?? 'General').trim().slice(0, 80) || 'General';
  const sku = String(raw.sku ?? raw.sku_code ?? `EXT-${externalProductId}`).trim().slice(0, 80);

  const rawPrice = Number(
    raw.sellingPriceBdt ?? raw.priceBdt ?? raw.price ?? raw.retail_bdt ?? raw.wholesale_bdt ?? 0
  );
  const priceBdt = Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.round(rawPrice) : 0;

  const rawStock = Number(
    raw.stockQuantity ?? raw.stock ?? raw.inventory_qty ?? raw.quantity ?? 0
  );
  const stockQuantity = Number.isFinite(rawStock) && rawStock >= 0 ? Math.round(rawStock) : 0;

  const galleryArr: string[] = [];
  if (Array.isArray(raw.images)) {
    for (const img of raw.images) {
      const u = typeof img === 'string' ? sanitizeSafeHttpUrl(img) : sanitizeSafeHttpUrl(img?.url || '');
      if (u && !galleryArr.includes(u)) galleryArr.push(u);
    }
  }
  if (Array.isArray(raw.gallery)) {
    for (const img of raw.gallery) {
      const u = typeof img === 'string' ? sanitizeSafeHttpUrl(img) : sanitizeSafeHttpUrl(img?.url || '');
      if (u && !galleryArr.includes(u)) galleryArr.push(u);
    }
  }
  const singleImg = sanitizeSafeHttpUrl(raw.imageUrl ?? raw.image_url ?? raw.image ?? raw.thumbnail ?? '');
  const imageUrl = singleImg || galleryArr[0] || '';
  if (imageUrl && !galleryArr.includes(imageUrl)) galleryArr.unshift(imageUrl);

  const rawVariants = Array.isArray(raw.variants ?? raw.variations) ? (raw.variants ?? raw.variations) : [];
  const variants = rawVariants.slice(0, 50).map((v: any) => ({
    name: String(v?.name ?? v?.label ?? v?.size ?? v?.color ?? 'Standard').trim().slice(0, 80),
    sku: v?.sku ? String(v.sku).trim().slice(0, 60) : undefined,
    priceBdt: Number.isFinite(Number(v?.priceBdt ?? v?.price)) ? Math.round(Number(v.priceBdt ?? v.price)) : undefined,
    stock: Number.isFinite(Number(v?.stock ?? v?.stockQuantity)) ? Math.round(Number(v.stock ?? v.stockQuantity)) : undefined,
  }));

  const statusStr = String(raw.publicationStatus ?? raw.status ?? 'ACTIVE').toUpperCase();
  const isActive =
    raw.isActive !== false &&
    raw.hidden !== true &&
    raw.deleted !== true &&
    statusStr !== 'HIDDEN' &&
    statusStr !== 'DELETED' &&
    statusStr !== 'ARCHIVED' &&
    statusStr !== 'DRAFT' &&
    statusStr !== 'UNPUBLISHED';

  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ title, description, category, sku, priceBdt, stockQuantity, imageUrl, gallery: galleryArr, variants, isActive }))
    .digest('hex');

  return {
    externalProductId,
    title,
    description,
    category,
    sku,
    priceBdt,
    stockQuantity,
    imageUrl,
    gallery: galleryArr,
    variants,
    isActive,
    hash,
  };
}

function serializeSafeConnection(conn: any) {
  return {
    id: conn.id,
    ownerUid: conn.ownerUid,
    storeId: conn.storeId,
    shopName: conn.shopName,
    shopUrl: conn.shopUrl,
    apiKeyMasked: conn.apiKeyMasked,
    hasApiKey: Boolean(conn.apiKeyEncrypted),
    status: conn.status,
    statusLabelBn:
      conn.status === 'DISCONNECTED'
        ? 'বিচ্ছিন্ন'
        : conn.status === 'ERROR'
        ? 'ত্রুটি'
        : 'সংযুক্ত',
    lastTestAt: conn.lastTestAt,
    lastTestMessage: conn.lastTestMessage,
    lastSyncAt: conn.lastSyncAt,
    lastSyncStatus: conn.lastSyncStatus,
    lastSyncError: conn.lastSyncError,
    productCount: conn.productCount,
    autoSyncEnabled: conn.autoSyncEnabled,
    syncIntervalMinutes: conn.syncIntervalMinutes,
    createdAt: conn.createdAt,
    updatedAt: conn.updatedAt,
  };
}

async function fetchExternalJson(
  url: string,
  apiKey: string,
  opts: RequestInit = {},
  timeoutMs = 12000
): Promise<{ ok: boolean; status: number; data: any; errorText: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'x-api-key': apiKey,
        ...((opts.headers as Record<string, string>) || {}),
      },
      signal: controller.signal,
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 300) };
    }
    if (!res.ok) {
      const msg = String(data?.error || data?.message || `HTTP ${res.status}`);
      return { ok: false, status: res.status, data, errorText: msg };
    }
    return { ok: true, status: res.status, data, errorText: '' };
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

export async function runImportOrSyncForConnection(params: {
  conn: any;
  triggerType: 'IMPORT' | 'MANUAL' | 'SCHEDULED';
  externalProducts: NormalizedExternalProduct[];
  selectedExternalIds?: string[];
  markMissingHidden?: boolean;
}) {
  const { conn, triggerType, externalProducts, selectedExternalIds, markMissingHidden } = params;
  const selectedSet = selectedExternalIds ? new Set(selectedExternalIds.map(String)) : null;

  const existingLinks = await db
    .select()
    .from(externalProductLinks)
    .where(eq(externalProductLinks.connectionId, conn.id));
  const linkByExtId = new Map<string, any>();
  for (const lk of existingLinks) linkByExtId.set(String(lk.externalProductId), lk);

  // Prompt 14: load owner's package import limit (blocks new additions beyond limit, never deletes existing)
  const [ownerRow] = await db.select({ planId: users.planId }).from(users).where(eq(users.uid, conn.ownerUid)).limit(1);
  const [planRow] = await db
    .select({ maxImportedProducts: plans.maxImportedProducts, nameBn: plans.nameBn })
    .from(plans)
    .where(eq(plans.id, ownerRow?.planId || 'plan_free'))
    .limit(1);
  const [allOwnerExtLinks, allOwnerResellLinks] = await Promise.all([
    db.select({ id: externalProductLinks.id }).from(externalProductLinks).where(eq(externalProductLinks.ownerUid, conn.ownerUid)),
    db.select({ id: resellerStoreLinks.id }).from(resellerStoreLinks).where(and(eq(resellerStoreLinks.resellerUid, conn.ownerUid), eq(resellerStoreLinks.status, 'ACTIVE'))),
  ]);
  const maxImportLimit = Number(planRow?.maxImportedProducts ?? 3);
  let currentImportedTotal = allOwnerExtLinks.length + allOwnerResellLinks.length;

  let addedCount = 0;
  let updatedCount = 0;
  let hiddenCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  const details: Array<{ externalProductId: string; title: string; action: string; reason?: string }> = [];

  const seenExtIds = new Set<string>();

  for (const prod of externalProducts) {
    seenExtIds.add(prod.externalProductId);
    if (selectedSet && !selectedSet.has(prod.externalProductId)) {
      continue;
    }

    try {
      const existingLink = linkByExtId.get(prod.externalProductId);
      if (existingLink) {
        // Re-import / Sync update — never duplicate
        if (!prod.isActive) {
          await db
            .update(resellerProducts)
            .set({
              publicationStatus: 'UNPUBLISHED',
              stockQuantity: prod.stockQuantity,
              updatedAt: new Date(),
            })
            .where(eq(resellerProducts.id, existingLink.zavoraProductId));
          await db
            .update(externalProductLinks)
            .set({
              externalStatus: 'HIDDEN',
              lastSyncedHash: prod.hash,
              connectionDisconnected: false,
              lastSyncedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(externalProductLinks.id, existingLink.id));
          hiddenCount++;
          details.push({ externalProductId: prod.externalProductId, title: prod.title, action: 'HIDDEN', reason: 'বাইরের শপে লুকানো বা বন্ধ করা হয়েছে' });
        } else if (existingLink.lastSyncedHash !== prod.hash || existingLink.externalStatus !== 'ACTIVE' || existingLink.connectionDisconnected) {
          await db
            .update(resellerProducts)
            .set({
              title: prod.title,
              description: prod.description,
              category: prod.category,
              imageUrl: prod.imageUrl || 'https://placehold.co/600x600?text=Product',
              galleryJson: JSON.stringify(prod.gallery),
              variantsJson: JSON.stringify(prod.variants),
              sellingPriceBdt: prod.priceBdt,
              stockQuantity: prod.stockQuantity,
              publicationStatus: existingLink.externalStatus === 'HIDDEN' ? 'PUBLISHED' : undefined,
              updatedAt: new Date(),
            })
            .where(eq(resellerProducts.id, existingLink.zavoraProductId));
          await db
            .update(externalProductLinks)
            .set({
              externalStatus: 'ACTIVE',
              externalSku: prod.sku,
              lastSyncedHash: prod.hash,
              connectionDisconnected: false,
              lastSyncedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(externalProductLinks.id, existingLink.id));
          updatedCount++;
          details.push({ externalProductId: prod.externalProductId, title: prod.title, action: 'UPDATED' });
        } else {
          skippedCount++;
          details.push({ externalProductId: prod.externalProductId, title: prod.title, action: 'SKIPPED', reason: 'কোনো পরিবর্তন নেই' });
        }
      } else {
        // New import — defaults: marketplace OFF, resell OFF
        if (!prod.isActive && triggerType === 'SCHEDULED') {
          skippedCount++;
          details.push({ externalProductId: prod.externalProductId, title: prod.title, action: 'SKIPPED', reason: 'বাইরের শপে নিষ্ক্রিয়' });
          continue;
        }
        if (currentImportedTotal >= maxImportLimit) {
          skippedCount++;
          details.push({
            externalProductId: prod.externalProductId,
            title: prod.title,
            action: 'SKIPPED',
            reason: `আপনার ${planRow?.nameBn || 'Free'} প্যাকেজের ইমপোর্ট সীমা (${maxImportLimit}টি) পূর্ণ হয়েছে। আরো পণ্য ইমপোর্ট করতে প্যাকেজ আপগ্রেড করুন।`,
          });
          continue;
        }
        currentImportedTotal++;
        const uniqueSku = `${prod.sku}-${conn.id}`.slice(0, 100);
        const [createdProd] = await db
          .insert(resellerProducts)
          .values({
            storeId: conn.storeId,
            ownerUid: conn.ownerUid,
            ownershipType: 'RESELLER_OWNED',
            title: prod.title,
            brandName: conn.shopName,
            category: prod.category,
            description: prod.description,
            imageUrl: prod.imageUrl || 'https://placehold.co/600x600?text=Product',
            galleryJson: JSON.stringify(prod.gallery),
            sku: uniqueSku,
            variantsJson: JSON.stringify(prod.variants),
            privatePurchaseCostBdt: 0,
            sellingPriceBdt: prod.priceBdt,
            stockQuantity: prod.stockQuantity,
            publicationStatus: prod.isActive ? 'PUBLISHED' : 'UNPUBLISHED',
            showOnMarketplace: false, // Prompt 13 default: marketplace OFF
            resellEnabled: false, // Prompt 13 default: resell OFF
            marketplaceApprovalStatus: 'NOT_SUBMITTED',
          })
          .returning();

        await db.insert(externalProductLinks).values({
          connectionId: conn.id,
          ownerUid: conn.ownerUid,
          zavoraProductId: createdProd.id,
          externalProductId: prod.externalProductId,
          externalSku: prod.sku,
          lastSyncedHash: prod.hash,
          externalStatus: prod.isActive ? 'ACTIVE' : 'HIDDEN',
          connectionDisconnected: false,
          lastSyncedAt: new Date(),
        });
        addedCount++;
        details.push({ externalProductId: prod.externalProductId, title: prod.title, action: 'ADDED' });
      }
    } catch (err: any) {
      failedCount++;
      details.push({
        externalProductId: prod.externalProductId,
        title: prod.title,
        action: 'FAILED',
        reason: String(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে'),
      });
    }
  }

  // On full sync, hide previously linked products missing from external shop (never hard-delete!)
  if (markMissingHidden) {
    for (const lk of existingLinks) {
      if (!seenExtIds.has(String(lk.externalProductId)) && lk.externalStatus === 'ACTIVE') {
        await db
          .update(resellerProducts)
          .set({ publicationStatus: 'UNPUBLISHED', updatedAt: new Date() })
          .where(eq(resellerProducts.id, lk.zavoraProductId));
        await db
          .update(externalProductLinks)
          .set({ externalStatus: 'HIDDEN', lastSyncedAt: new Date(), updatedAt: new Date() })
          .where(eq(externalProductLinks.id, lk.id));
        hiddenCount++;
        details.push({ externalProductId: lk.externalProductId, title: lk.externalSku || lk.externalProductId, action: 'HIDDEN', reason: 'বাইরের শপ থেকে সরানো হয়েছে' });
      }
    }
  }

  const allLinksNow = await db
    .select({ id: externalProductLinks.id })
    .from(externalProductLinks)
    .where(eq(externalProductLinks.connectionId, conn.id));

  const logStatus = failedCount > 0 ? (addedCount + updatedCount + hiddenCount > 0 ? 'PARTIAL' : 'ERROR') : 'SUCCESS';
  const errorSummaryBn = failedCount > 0 ? `${failedCount}টি প্রোডাক্ট প্রক্রিয়া করা যায়নি।` : null;

  await db
    .update(sellerExternalConnections)
    .set({
      productCount: allLinksNow.length,
      lastSyncAt: new Date(),
      lastSyncStatus: logStatus,
      lastSyncError: errorSummaryBn,
      status: logStatus === 'ERROR' ? 'ERROR' : 'CONNECTED',
      updatedAt: new Date(),
    })
    .where(eq(sellerExternalConnections.id, conn.id));

  const [syncLog] = await db
    .insert(externalSyncLogs)
    .values({
      connectionId: conn.id,
      ownerUid: conn.ownerUid,
      shopName: conn.shopName,
      triggerType,
      addedCount,
      updatedCount,
      hiddenCount,
      skippedCount,
      failedCount,
      status: logStatus,
      errorSummaryBn,
      detailsJson: JSON.stringify(details.slice(0, 100)),
    })
    .returning();

  return { addedCount, updatedCount, hiddenCount, skippedCount, failedCount, status: logStatus, details, syncLog };
}

export async function attemptDeliverExternalOrderPush(pushRow: any): Promise<any> {
  const connRows = await db
    .select()
    .from(sellerExternalConnections)
    .where(eq(sellerExternalConnections.id, pushRow.connectionId))
    .limit(1);
  if (connRows.length === 0 || connRows[0].status === 'DISCONNECTED') {
    const [upd] = await db
      .update(externalOrderPushes)
      .set({
        status: 'FAILED',
        attempts: (pushRow.attempts || 0) + 1,
        lastError: 'বাইরের শপটি বিচ্ছিন্ন অবস্থায় রয়েছে।',
        lastAttemptAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(externalOrderPushes.id, pushRow.id))
      .returning();
    return upd;
  }

  const conn = connRows[0];
  const apiKey = decryptSecret(conn.apiKeyEncrypted);
  if (!apiKey) {
    const [upd] = await db
      .update(externalOrderPushes)
      .set({
        status: 'FAILED',
        attempts: (pushRow.attempts || 0) + 1,
        lastError: 'API কী ডিক্রিপ্ট করা যায়নি। পুনরায় সংযোগ দিন।',
        lastAttemptAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(externalOrderPushes.id, pushRow.id))
      .returning();
    return upd;
  }

  const urlCheck = await validateExternalShopUrl(conn.shopUrl);
  if (!urlCheck.ok) {
    const [upd] = await db
      .update(externalOrderPushes)
      .set({
        status: 'FAILED',
        attempts: (pushRow.attempts || 0) + 1,
        lastError: urlCheck.error,
        lastAttemptAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(externalOrderPushes.id, pushRow.id))
      .returning();
    return upd;
  }

  const res = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/orders`, apiKey, {
    method: 'POST',
    body: pushRow.payloadJson,
  });

  if (res.ok) {
    const extOrderId = String(res.data?.order?.id ?? res.data?.externalOrderId ?? res.data?.id ?? '').slice(0, 120) || null;
    const extStatus = String(res.data?.order?.status ?? res.data?.status ?? 'PENDING').slice(0, 60);
    const [upd] = await db
      .update(externalOrderPushes)
      .set({
        status: 'PUSHED',
        externalOrderId: extOrderId,
        externalOrderStatus: extStatus,
        attempts: (pushRow.attempts || 0) + 1,
        lastError: null,
        lastAttemptAt: new Date(),
        lastStatusSyncAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(externalOrderPushes.id, pushRow.id))
      .returning();
    return upd;
  }

  const [upd] = await db
    .update(externalOrderPushes)
    .set({
      status: 'FAILED',
      attempts: (pushRow.attempts || 0) + 1,
      lastError: res.errorText,
      lastAttemptAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(externalOrderPushes.id, pushRow.id))
    .returning();

  await db.insert(notifications).values({
    recipientUid: conn.ownerUid,
    titleEn: `External Order Push Failed: ${pushRow.orderNumber}`,
    titleBn: `বাইরের শপে অর্ডার পাঠানো ব্যর্থ: #${pushRow.orderNumber}`,
    messageEn: `Failed pushing order #${pushRow.orderNumber} to ${conn.shopName}. Retry from External Shop page.`,
    messageBn: `${conn.shopName}-এ অর্ডার #${pushRow.orderNumber} পাঠানো যায়নি (${res.errorText})। "বাইরের শপ কানেক্ট" পেজ থেকে পুনরায় চেষ্টা করুন।`,
    category: 'EXTERNAL_SYNC',
    isRead: false,
  });

  return upd;
}

/**
 * Called after any Zavora order is created.
 * Queues & attempts delivery to external shops for any imported products in the order.
 * Never throws or blocks the Zavora order itself!
 */
export async function queueAndPushExternalOrdersForOrder(orderRow: any, items: any[]): Promise<void> {
  try {
    if (!orderRow?.id || !Array.isArray(items) || items.length === 0) return;
    const productIds = items
      .map((i) => Number(i?.sourceProductId || i?.productId || 0))
      .filter((id) => Number.isFinite(id) && id > 0);
    if (productIds.length === 0) return;

    const links = await db
      .select()
      .from(externalProductLinks)
      .where(inArray(externalProductLinks.zavoraProductId, productIds));
    if (links.length === 0) return;

    const groupedByConn = new Map<number, any[]>();
    const linkByProdId = new Map<number, any>();
    for (const lk of links) linkByProdId.set(lk.zavoraProductId, lk);

    for (const item of items) {
      const pid = Number(item?.sourceProductId || item?.productId || 0);
      const lk = linkByProdId.get(pid);
      if (!lk) continue;
      const list = groupedByConn.get(lk.connectionId) || [];
      list.push({
        externalProductId: lk.externalProductId,
        sku: lk.externalSku || item?.sku || '',
        title: item?.title || item?.productTitle || '',
        variant: item?.variant || item?.selectedVariant || 'Standard',
        quantity: Number(item?.quantity || item?.qty || 1),
        unitPriceBdt: Number(item?.unitPriceBdt || item?.sellingPriceBdt || item?.priceBdt || 0),
      });
      groupedByConn.set(lk.connectionId, list);
    }

    for (const [connId, extItems] of groupedByConn.entries()) {
      const connRows = await db
        .select()
        .from(sellerExternalConnections)
        .where(eq(sellerExternalConnections.id, connId))
        .limit(1);
      if (connRows.length === 0) continue;
      const conn = connRows[0];

      const payload = {
        zavoraOrderId: orderRow.id,
        zavoraOrderNumber: orderRow.orderNumber,
        customerName: orderRow.customerName,
        customerPhone: orderRow.customerPhone,
        shippingAddress: orderRow.shippingAddress,
        district: orderRow.district || 'Dhaka',
        totalAmountBdt: extItems.reduce((s, it) => s + it.unitPriceBdt * it.quantity, 0),
        items: extItems,
      };

      const existing = await db
        .select()
        .from(externalOrderPushes)
        .where(and(eq(externalOrderPushes.connectionId, connId), eq(externalOrderPushes.orderId, orderRow.id)))
        .limit(1);

      const pushRow =
        existing.length > 0
          ? existing[0]
          : (
              await db
                .insert(externalOrderPushes)
                .values({
                  connectionId: connId,
                  ownerUid: conn.ownerUid,
                  orderId: orderRow.id,
                  orderNumber: orderRow.orderNumber,
                  payloadJson: JSON.stringify(payload),
                  status: 'PENDING',
                  attempts: 0,
                })
                .returning()
            )[0];

      // Attempt immediate push (errors safely caught & queued for retry)
      await attemptDeliverExternalOrderPush(pushRow).catch(() => {});
    }
  } catch (err) {
    console.error('External order push queue warning:', err);
  }
}

// Sliding-window rate limiter per Integration API key id
const integrationRateBuckets = new Map<number, number[]>();
function checkRateLimit(keyId: number, limitPerMinute: number): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const list = (integrationRateBuckets.get(keyId) || []).filter((ts) => ts >= windowStart);
  if (list.length >= Math.max(5, limitPerMinute)) {
    integrationRateBuckets.set(keyId, list);
    return false;
  }
  list.push(now);
  integrationRateBuckets.set(keyId, list);
  return true;
}

export interface ExternalShopApiDeps {
  requireAuth: RequestHandler;
  requireApprovedVendor: RequestHandler;
  requireAdminPermission: (perm: any) => RequestHandler;
  recordAuditLog: (entry: any) => Promise<void>;
}

export function registerExternalShopApiRoutes(app: Express, deps: ExternalShopApiDeps) {
  const { requireAuth, requireApprovedVendor, requireAdminPermission, recordAuditLog } = deps;

  const ensureSellerOnly: RequestHandler = (req: AuthRequest, res, next) => {
    const role = normalizeAppRole(req.user?.role || '');
    if (role !== 'seller') {
      return res.status(403).json({ error: 'এই সেকশনটি শুধুমাত্র সেলারদের জন্য।' });
    }
    next();
  };

  // ==========================================================================
  // A. SELLER EXTERNAL SHOP CONNECT, IMPORT, BULK CHANNEL, SYNC & ORDER PUSHES
  // ==========================================================================
  app.get('/api/seller/external-shops', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const [connections, logs, pushes, links] = await Promise.all([
        db
          .select()
          .from(sellerExternalConnections)
          .where(eq(sellerExternalConnections.ownerUid, uid))
          .orderBy(desc(sellerExternalConnections.id)),
        db
          .select()
          .from(externalSyncLogs)
          .where(eq(externalSyncLogs.ownerUid, uid))
          .orderBy(desc(externalSyncLogs.id)),
        db
          .select()
          .from(externalOrderPushes)
          .where(eq(externalOrderPushes.ownerUid, uid))
          .orderBy(desc(externalOrderPushes.id)),
        db
          .select()
          .from(externalProductLinks)
          .where(eq(externalProductLinks.ownerUid, uid))
          .orderBy(desc(externalProductLinks.id)),
      ]);

      const linkedProdIds = links.map((l) => l.zavoraProductId);
      const linkedProds =
        linkedProdIds.length > 0
          ? await db
              .select({
                id: resellerProducts.id,
                title: resellerProducts.title,
                imageUrl: resellerProducts.imageUrl,
                sellingPriceBdt: resellerProducts.sellingPriceBdt,
                resellerPriceBdt: resellerProducts.resellerPriceBdt,
                maxSellingPriceBdt: resellerProducts.maxSellingPriceBdt,
                stockQuantity: resellerProducts.stockQuantity,
                publicationStatus: resellerProducts.publicationStatus,
                showOnMarketplace: resellerProducts.showOnMarketplace,
                resellEnabled: resellerProducts.resellEnabled,
                marketplaceApprovalStatus: resellerProducts.marketplaceApprovalStatus,
              })
              .from(resellerProducts)
              .where(inArray(resellerProducts.id, linkedProdIds))
          : [];
      const prodById = new Map(linkedProds.map((p) => [p.id, p]));

      res.json({
        connections: connections.map(serializeSafeConnection),
        syncLogs: logs.slice(0, 60),
        orderPushes: pushes.slice(0, 60),
        importedProducts: links
          .map((lk) => {
            const p = prodById.get(lk.zavoraProductId);
            if (!p) return null;
            return {
              linkId: lk.id,
              connectionId: lk.connectionId,
              externalProductId: lk.externalProductId,
              externalStatus: lk.externalStatus,
              connectionDisconnected: lk.connectionDisconnected,
              lastSyncedAt: lk.lastSyncedAt,
              ...p,
            };
          })
          .filter(Boolean),
      });
    } catch (error) {
      console.error('Load seller external shops error:', error);
      res.status(500).json({ error: 'বাইরের শপের তথ্য লোড করা যায়নি।' });
    }
  });

  app.post('/api/seller/external-shops', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const shopName = String(req.body?.shopName || '').trim().slice(0, 120);
      const rawUrl = String(req.body?.shopUrl || '').trim();
      const apiKey = String(req.body?.apiKey || '').trim();

      if (!shopName || shopName.length < 2) {
        return res.status(400).json({ error: 'শপের নাম লিখুন (যেমন: ZAVORA Express)।' });
      }
      if (!apiKey || apiKey.length < 8) {
        return res.status(400).json({ error: 'সঠিক API Key লিখুন।' });
      }
      const urlCheck = await validateExternalShopUrl(rawUrl);
      if (!urlCheck.ok) {
        return res.status(400).json({ error: urlCheck.error });
      }

      const myStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.ownerUid, uid)).limit(1);
      if (myStores.length === 0) {
        return res.status(400).json({ error: 'প্রথমে আপনার Zavora স্টোর সেটআপ করুন।' });
      }

      const [created] = await db
        .insert(sellerExternalConnections)
        .values({
          ownerUid: uid,
          storeId: myStores[0].id,
          shopName,
          shopUrl: urlCheck.baseUrl,
          apiKeyEncrypted: encryptSecret(apiKey),
          apiKeyMasked: maskSecretApiKey(apiKey),
          status: 'CONNECTED',
          autoSyncEnabled: true,
        })
        .returning();

      res.status(201).json({ connection: serializeSafeConnection(created) });
    } catch (error) {
      console.error('Create external shop connection error:', error);
      res.status(500).json({ error: 'শপ কানেক্ট করা যায়নি।' });
    }
  });

  app.post('/api/seller/external-shops/:id/test', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const connId = Number(req.params.id);
      const rows = await db
        .select()
        .from(sellerExternalConnections)
        .where(and(eq(sellerExternalConnections.id, connId), eq(sellerExternalConnections.ownerUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'কানেকশন পাওয়া যায়নি।' });
      const conn = rows[0];
      const apiKey = decryptSecret(conn.apiKeyEncrypted);
      if (!apiKey) {
        return res.status(400).json({ ok: false, message: 'API কী পড়া যায়নি। অনুগ্রহ করে নতুন কী দিন।' });
      }
      const urlCheck = await validateExternalShopUrl(conn.shopUrl);
      if (!urlCheck.ok) {
        return res.status(400).json({ ok: false, message: urlCheck.error });
      }

      const result = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/products?limit=1`, apiKey);
      const nextStatus = result.ok ? 'CONNECTED' : 'ERROR';
      const msg = result.ok
        ? 'সংযোগ সফল হয়েছে! প্রোডাক্ট ইমপোর্ট করার জন্য প্রস্তুত।'
        : `সংযোগ ব্যর্থ হয়েছে: ${result.errorText}`;

      const [updated] = await db
        .update(sellerExternalConnections)
        .set({
          status: nextStatus,
          lastTestAt: new Date(),
          lastTestMessage: msg,
          updatedAt: new Date(),
        })
        .where(eq(sellerExternalConnections.id, conn.id))
        .returning();

      res.status(result.ok ? 200 : 502).json({
        ok: result.ok,
        message: msg,
        connection: serializeSafeConnection(updated),
      });
    } catch (error) {
      console.error('Test external shop error:', error);
      res.status(500).json({ ok: false, message: 'সংযোগ পরীক্ষা করা যায়নি।' });
    }
  });

  app.post('/api/seller/external-shops/:id/preview', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const connId = Number(req.params.id);
      const rows = await db
        .select()
        .from(sellerExternalConnections)
        .where(and(eq(sellerExternalConnections.id, connId), eq(sellerExternalConnections.ownerUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'কানেকশন পাওয়া যায়নি।' });
      const conn = rows[0];
      if (conn.status === 'DISCONNECTED') {
        return res.status(400).json({ error: 'এই শপটি বিচ্ছিন্ন অবস্থায় রয়েছে।' });
      }
      const apiKey = decryptSecret(conn.apiKeyEncrypted);
      const urlCheck = await validateExternalShopUrl(conn.shopUrl);
      if (!urlCheck.ok) return res.status(400).json({ error: urlCheck.error });

      const result = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/products`, apiKey);
      if (!result.ok) {
        return res.status(502).json({ error: `বাইরের শপ থেকে প্রোডাক্ট আনা যায়নি: ${result.errorText}` });
      }
      const rawList = Array.isArray(result.data?.products)
        ? result.data.products
        : Array.isArray(result.data?.data)
        ? result.data.data
        : Array.isArray(result.data)
        ? result.data
        : [];
      const normalized = rawList.map(normalizeExternalProductPayload).filter(Boolean) as NormalizedExternalProduct[];
      const existingLinks = await db
        .select({ externalProductId: externalProductLinks.externalProductId })
        .from(externalProductLinks)
        .where(eq(externalProductLinks.connectionId, conn.id));
      const existingSet = new Set(existingLinks.map((l) => l.externalProductId));

      res.json({
        products: normalized.map((p) => ({
          ...p,
          alreadyImported: existingSet.has(p.externalProductId),
        })),
      });
    } catch (error) {
      console.error('Preview external products error:', error);
      res.status(500).json({ error: 'প্রোডাক্ট প্রিভিউ লোড করা যায়নি।' });
    }
  });

  app.post('/api/seller/external-shops/:id/import', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const connId = Number(req.params.id);
      const selectedIds = Array.isArray(req.body?.externalProductIds)
        ? req.body.externalProductIds.map(String)
        : [];
      if (selectedIds.length === 0) {
        return res.status(400).json({ error: 'ইমপোর্ট করার জন্য কমপক্ষে একটি প্রোডাক্ট নির্বাচন করুন।' });
      }

      const rows = await db
        .select()
        .from(sellerExternalConnections)
        .where(and(eq(sellerExternalConnections.id, connId), eq(sellerExternalConnections.ownerUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'কানেকশন পাওয়া যায়নি।' });
      const conn = rows[0];
      const apiKey = decryptSecret(conn.apiKeyEncrypted);
      const urlCheck = await validateExternalShopUrl(conn.shopUrl);
      if (!urlCheck.ok) return res.status(400).json({ error: urlCheck.error });

      const result = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/products`, apiKey);
      if (!result.ok) {
        return res.status(502).json({ error: `বাইরের শপ থেকে প্রোডাক্ট আনা যায়নি: ${result.errorText}` });
      }
      const rawList = Array.isArray(result.data?.products)
        ? result.data.products
        : Array.isArray(result.data?.data)
        ? result.data.data
        : Array.isArray(result.data)
        ? result.data
        : [];
      const normalized = rawList.map(normalizeExternalProductPayload).filter(Boolean) as NormalizedExternalProduct[];

      const summary = await runImportOrSyncForConnection({
        conn,
        triggerType: 'IMPORT',
        externalProducts: normalized,
        selectedExternalIds: selectedIds,
        markMissingHidden: false,
      });
      res.json(summary);
    } catch (error) {
      console.error('Import external products error:', error);
      res.status(500).json({ error: 'প্রোডাক্ট ইমপোর্ট করা যায়নি।' });
    }
  });

  app.post('/api/seller/external-shops/:id/sync', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const connId = Number(req.params.id);
      const rows = await db
        .select()
        .from(sellerExternalConnections)
        .where(and(eq(sellerExternalConnections.id, connId), eq(sellerExternalConnections.ownerUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'কানেকশন পাওয়া যায়নি।' });
      const conn = rows[0];
      if (conn.status === 'DISCONNECTED') {
        return res.status(400).json({ error: 'বিচ্ছিন্ন শপ সিঙ্ক করা যাবে না।' });
      }
      const apiKey = decryptSecret(conn.apiKeyEncrypted);
      const urlCheck = await validateExternalShopUrl(conn.shopUrl);
      if (!urlCheck.ok) return res.status(400).json({ error: urlCheck.error });

      const result = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/products`, apiKey);
      if (!result.ok) {
        await db
          .update(sellerExternalConnections)
          .set({ status: 'ERROR', lastSyncAt: new Date(), lastSyncStatus: 'ERROR', lastSyncError: result.errorText, updatedAt: new Date() })
          .where(eq(sellerExternalConnections.id, conn.id));
        await db.insert(externalSyncLogs).values({
          connectionId: conn.id,
          ownerUid: conn.ownerUid,
          shopName: conn.shopName,
          triggerType: 'MANUAL',
          status: 'ERROR',
          errorSummaryBn: `সিঙ্ক ব্যর্থ: ${result.errorText}`,
        });
        await db.insert(notifications).values({
          recipientUid: conn.ownerUid,
          titleEn: `Sync Failed: ${conn.shopName}`,
          titleBn: `সিঙ্ক ব্যর্থ হয়েছে: ${conn.shopName}`,
          messageEn: result.errorText,
          messageBn: `${conn.shopName} সিঙ্ক করা যায়নি (${result.errorText})। "বাইরের শপ কানেক্ট" থেকে আবার চেষ্টা করুন।`,
          category: 'EXTERNAL_SYNC',
          isRead: false,
        });
        return res.status(502).json({ error: `সিঙ্ক ব্যর্থ: ${result.errorText}` });
      }

      const rawList = Array.isArray(result.data?.products)
        ? result.data.products
        : Array.isArray(result.data?.data)
        ? result.data.data
        : Array.isArray(result.data)
        ? result.data
        : [];
      const normalized = rawList.map(normalizeExternalProductPayload).filter(Boolean) as NormalizedExternalProduct[];

      const summary = await runImportOrSyncForConnection({
        conn,
        triggerType: 'MANUAL',
        externalProducts: normalized,
        markMissingHidden: true,
      });

      // Also sync back status of any previously pushed orders
      const pushedOrders = await db
        .select()
        .from(externalOrderPushes)
        .where(and(eq(externalOrderPushes.connectionId, conn.id), eq(externalOrderPushes.status, 'PUSHED')));
      for (const p of pushedOrders.slice(0, 20)) {
        if (!p.externalOrderId) continue;
        const stRes = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/orders/${encodeURIComponent(p.externalOrderId)}`, apiKey);
        if (stRes.ok && stRes.data?.order?.status) {
          await db
            .update(externalOrderPushes)
            .set({ externalOrderStatus: String(stRes.data.order.status).slice(0, 60), lastStatusSyncAt: new Date(), updatedAt: new Date() })
            .where(eq(externalOrderPushes.id, p.id));
        }
      }

      res.json(summary);
    } catch (error) {
      console.error('Sync external shop error:', error);
      res.status(500).json({ error: 'সিঙ্ক সম্পন্ন করা যায়নি।' });
    }
  });

  app.post('/api/seller/external-shops/:id/disconnect', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const connId = Number(req.params.id);
      const rows = await db
        .select()
        .from(sellerExternalConnections)
        .where(and(eq(sellerExternalConnections.id, connId), eq(sellerExternalConnections.ownerUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'কানেকশন পাওয়া যায়নি।' });

      const [updated] = await db
        .update(sellerExternalConnections)
        .set({ status: 'DISCONNECTED', autoSyncEnabled: false, updatedAt: new Date() })
        .where(eq(sellerExternalConnections.id, connId))
        .returning();

      // Keep imported products intact, just mark them disconnected
      await db
        .update(externalProductLinks)
        .set({ connectionDisconnected: true, updatedAt: new Date() })
        .where(eq(externalProductLinks.connectionId, connId));

      res.json({ connection: serializeSafeConnection(updated) });
    } catch (error) {
      console.error('Disconnect external shop error:', error);
      res.status(500).json({ error: 'বিচ্ছিন্ন করা যায়নি।' });
    }
  });

  // Bulk channel settings for imported products (marketplace/resell/reseller price/max price)
  app.post('/api/seller/external-shops/products/bulk-channel', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const productIds = Array.isArray(req.body?.productIds)
        ? req.body.productIds.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
        : [];
      if (productIds.length === 0) {
        return res.status(400).json({ error: 'কমপক্ষে একটি প্রোডাক্ট নির্বাচন করুন।' });
      }
      const showOnMarketplace = req.body?.showOnMarketplace !== undefined ? Boolean(req.body.showOnMarketplace) : undefined;
      const resellEnabled = req.body?.resellEnabled !== undefined ? Boolean(req.body.resellEnabled) : undefined;
      const resellerPriceBdt = req.body?.resellerPriceBdt !== undefined ? Math.round(Number(req.body.resellerPriceBdt)) : undefined;
      const maxSellingPriceBdt = req.body?.maxSellingPriceBdt !== undefined ? Math.round(Number(req.body.maxSellingPriceBdt)) : undefined;

      if (resellEnabled === true && (!resellerPriceBdt || resellerPriceBdt <= 0)) {
        return res.status(400).json({ error: 'রিসেল চালু করতে রিসেলার প্রাইস নির্ধারণ করা আবশ্যক।' });
      }
      if (resellerPriceBdt !== undefined && maxSellingPriceBdt !== undefined && maxSellingPriceBdt > 0 && maxSellingPriceBdt < resellerPriceBdt) {
        return res.status(400).json({ error: 'সর্বোচ্চ বিক্রয় মূল্য অবশ্যই রিসেলার প্রাইসের চেয়ে বড় বা সমান হতে হবে।' });
      }

      const owned = await db
        .select()
        .from(resellerProducts)
        .where(and(eq(resellerProducts.ownerUid, uid), inArray(resellerProducts.id, productIds)));
      if (owned.length === 0) {
        return res.status(404).json({ error: 'আপনার কোনো প্রোডাক্ট পাওয়া যায়নি।' });
      }

      let updatedCount = 0;
      for (const p of owned) {
        const patch: Record<string, any> = { updatedAt: new Date() };
        if (showOnMarketplace !== undefined) {
          patch.showOnMarketplace = showOnMarketplace;
          if (showOnMarketplace && p.marketplaceApprovalStatus === 'NOT_SUBMITTED') {
            patch.marketplaceApprovalStatus = 'PENDING';
            patch.marketplaceSubmittedAt = new Date();
          }
        }
        if (resellEnabled !== undefined) patch.resellEnabled = resellEnabled;
        if (resellerPriceBdt !== undefined && resellerPriceBdt > 0) patch.resellerPriceBdt = resellerPriceBdt;
        if (maxSellingPriceBdt !== undefined && maxSellingPriceBdt > 0) patch.maxSellingPriceBdt = maxSellingPriceBdt;

        await db.update(resellerProducts).set(patch).where(eq(resellerProducts.id, p.id));
        updatedCount++;
      }

      res.json({ ok: true, updatedCount });
    } catch (error) {
      console.error('Bulk channel update error:', error);
      res.status(500).json({ error: 'বাল্ক সেটিংস আপডেট করা যায়নি।' });
    }
  });

  // Retry failed outbound order push
  app.post('/api/seller/external-shops/order-pushes/:pushId/retry', requireAuth, requireApprovedVendor, ensureSellerOnly, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const pushId = Number(req.params.pushId);
      const rows = await db
        .select()
        .from(externalOrderPushes)
        .where(and(eq(externalOrderPushes.id, pushId), eq(externalOrderPushes.ownerUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'অর্ডার পুশ রেকর্ড পাওয়া যায়নি।' });
      const result = await attemptDeliverExternalOrderPush(rows[0]);
      res.json({ push: result });
    } catch (error) {
      console.error('Retry order push error:', error);
      res.status(500).json({ error: 'পুনরায় চেষ্টা করা যায়নি।' });
    }
  });

  // ==========================================================================
  // B. ADMIN "ইন্টিগ্রেশন" SECTION (Connections, API Keys Masked/Revoke, Sync Health)
  // ==========================================================================
  app.get('/api/admin/integrations', requireAuth, requireAdminPermission('view'), async (_req, res) => {
    try {
      const [connections, apiKeys, logs, pushes] = await Promise.all([
        db.select().from(sellerExternalConnections).orderBy(desc(sellerExternalConnections.id)),
        db
          .select({
            id: zavoraApiKeys.id,
            label: zavoraApiKeys.label,
            shopName: zavoraApiKeys.shopName,
            ownerUid: zavoraApiKeys.ownerUid,
            keyPrefix: zavoraApiKeys.keyPrefix,
            keyMasked: zavoraApiKeys.keyMasked,
            rateLimitPerMinute: zavoraApiKeys.rateLimitPerMinute,
            status: zavoraApiKeys.status,
            lastUsedAt: zavoraApiKeys.lastUsedAt,
            revokedAt: zavoraApiKeys.revokedAt,
            createdAt: zavoraApiKeys.createdAt,
          })
          .from(zavoraApiKeys)
          .orderBy(desc(zavoraApiKeys.id)),
        db.select().from(externalSyncLogs).orderBy(desc(externalSyncLogs.id)),
        db.select().from(externalOrderPushes).orderBy(desc(externalOrderPushes.id)),
      ]);
      res.json({
        connections: connections.map(serializeSafeConnection),
        apiKeys,
        syncLogs: logs.slice(0, 100),
        failedPushes: pushes.filter((p) => p.status === 'FAILED').slice(0, 50),
        stats: {
          totalConnections: connections.length,
          connectedCount: connections.filter((c) => c.status === 'CONNECTED').length,
          errorCount: connections.filter((c) => c.status === 'ERROR').length,
          activeApiKeys: apiKeys.filter((k) => k.status === 'ACTIVE').length,
          failedPushCount: pushes.filter((p) => p.status === 'FAILED').length,
        },
      });
    } catch (error) {
      console.error('Admin integrations load error:', error);
      res.status(500).json({ error: 'ইন্টিগ্রেশন তথ্য লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/integrations/api-keys', requireAuth, requireAdminPermission('manage_integrations'), async (req: AuthRequest, res) => {
    try {
      const label = String(req.body?.label || '').trim().slice(0, 100);
      const shopName = String(req.body?.shopName || '').trim().slice(0, 100);
      const ownerUid = String(req.body?.ownerUid || '').trim() || null;
      const rateLimitPerMinute = Math.max(10, Math.min(600, Math.round(Number(req.body?.rateLimitPerMinute || 60))));
      if (!label || !shopName) {
        return res.status(400).json({ error: 'লেবেল ও শপের নাম আবশ্যক।' });
      }
      const generated = generateIntegrationApiKey();
      const [created] = await db
        .insert(zavoraApiKeys)
        .values({
          label,
          shopName,
          ownerUid,
          keyPrefix: generated.keyPrefix,
          keyHash: generated.keyHash,
          keyMasked: generated.keyMasked,
          rateLimitPerMinute,
          status: 'ACTIVE',
          createdByUid: req.user!.uid,
        })
        .returning({
          id: zavoraApiKeys.id,
          label: zavoraApiKeys.label,
          shopName: zavoraApiKeys.shopName,
          ownerUid: zavoraApiKeys.ownerUid,
          keyMasked: zavoraApiKeys.keyMasked,
          rateLimitPerMinute: zavoraApiKeys.rateLimitPerMinute,
          status: zavoraApiKeys.status,
          createdAt: zavoraApiKeys.createdAt,
        });
      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'CREATE_INTEGRATION_API_KEY',
        targetEntity: 'zavora_api_keys',
        targetId: String(created.id),
        details: `Created integration key ${generated.keyMasked} for ${shopName}`,
      });
      // Return plaintext ONCE on creation only
      res.status(201).json({ apiKey: created, oneTimePlainKey: generated.plainKey });
    } catch (error) {
      console.error('Create integration api key error:', error);
      res.status(500).json({ error: 'API কী তৈরি করা যায়নি।' });
    }
  });

  app.post('/api/admin/integrations/api-keys/:id/revoke', requireAuth, requireAdminPermission('manage_integrations'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const [updated] = await db
        .update(zavoraApiKeys)
        .set({ status: 'REVOKED', revokedAt: new Date() })
        .where(eq(zavoraApiKeys.id, id))
        .returning({
          id: zavoraApiKeys.id,
          label: zavoraApiKeys.label,
          shopName: zavoraApiKeys.shopName,
          keyMasked: zavoraApiKeys.keyMasked,
          status: zavoraApiKeys.status,
          revokedAt: zavoraApiKeys.revokedAt,
        });
      if (!updated) return res.status(404).json({ error: 'API কী পাওয়া যায়নি।' });
      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'REVOKE_INTEGRATION_API_KEY',
        targetEntity: 'zavora_api_keys',
        targetId: String(id),
        details: `Revoked integration key ${updated.keyMasked}`,
      });
      res.json({ apiKey: updated });
    } catch (error) {
      console.error('Revoke integration api key error:', error);
      res.status(500).json({ error: 'API কী বাতিল করা যায়নি।' });
    }
  });

  // Unified Connector Registry (PayVerify, SendX, Xona, XADIK AI, External Shop / KenaX)
  type ConnectorKey = 'sendx' | 'xona' | 'xadik_ai';
  const CONNECTOR_FEATURE_KEYS: Record<ConnectorKey, { key: string; nameEn: string; nameBn: string; defaultUrl: string }> = {
    sendx: {
      key: 'connector_sendx_v1',
      nameEn: 'SendX Email & SMS Connector',
      nameBn: 'SendX মেসেজিং কানেক্টর',
      defaultUrl: 'https://api.sendx.io/api/v1',
    },
    xona: {
      key: 'connector_xona_v1',
      nameEn: 'Xona Automation Connector',
      nameBn: 'Xona অটোমেশন কানেক্টর',
      defaultUrl: '',
    },
    xadik_ai: {
      key: 'connector_xadik_ai_v1',
      nameEn: 'XADIK AI Connector',
      nameBn: 'XADIK AI কানেক্টর',
      defaultUrl: '',
    },
  };

  interface StoredConnectorConfig {
    apiBaseUrl?: string;
    apiKeyEncrypted?: string;
    apiKeyMasked?: string;
    senderId?: string;
    isEnabled?: boolean;
    lastTestAt?: string | null;
    lastTestOk?: boolean | null;
    lastTestMessage?: string | null;
    logs?: Array<{ at: string; ok: boolean; message: string }>;
  }

  const readConnectorConfig = async (ck: ConnectorKey): Promise<StoredConnectorConfig> => {
    const meta = CONNECTOR_FEATURE_KEYS[ck];
    const rows = await db
      .select()
      .from(featureRegistry)
      .where(eq(featureRegistry.key, meta.key))
      .limit(1);
    if (rows.length === 0 || !rows[0].descriptionEn) return {};
    try {
      const parsed = JSON.parse(rows[0].descriptionEn);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  };

  const writeConnectorConfig = async (ck: ConnectorKey, payload: StoredConnectorConfig) => {
    const meta = CONNECTOR_FEATURE_KEYS[ck];
    const json = JSON.stringify(payload);
    const existing = await db
      .select({ key: featureRegistry.key })
      .from(featureRegistry)
      .where(eq(featureRegistry.key, meta.key))
      .limit(1);
    if (existing.length > 0) {
      await db
        .update(featureRegistry)
        .set({ descriptionEn: json, updatedAt: new Date() })
        .where(eq(featureRegistry.key, meta.key));
    } else {
      await db.insert(featureRegistry).values({
        key: meta.key,
        nameEn: meta.nameEn,
        nameBn: meta.nameBn,
        descriptionEn: json,
        descriptionBn: meta.nameBn,
        globalEnabled: Boolean(payload.isEnabled),
        allowedPlans: '[]',
        allowedRoles: '["SUPER_ADMIN"]',
        userOverrides: '{}',
        storeOverrides: '{}',
      });
    }
  };

  app.get('/api/admin/integrations/connectors', requireAuth, requireAdminPermission('view'), async (_req, res) => {
    try {
      const [pvRows, sendx, xona, xadikAi, extConns, apiKeysRows, srcRows, syncLogRows] = await Promise.all([
        db.select().from(payverifySettings).where(eq(payverifySettings.id, 'default')).limit(1),
        readConnectorConfig('sendx'),
        readConnectorConfig('xona'),
        readConnectorConfig('xadik_ai'),
        db.select().from(sellerExternalConnections).orderBy(desc(sellerExternalConnections.id)),
        db.select({ id: zavoraApiKeys.id, status: zavoraApiKeys.status, keyMasked: zavoraApiKeys.keyMasked, lastUsedAt: zavoraApiKeys.lastUsedAt }).from(zavoraApiKeys),
        db.select().from(externalSources).orderBy(desc(externalSources.id)),
        db.select().from(externalSyncLogs).orderBy(desc(externalSyncLogs.id)),
      ]);

      const pv = pvRows[0];
      const pvConfigured = Boolean(pv?.isEnabled && pv?.storeApiKeyEncrypted);
      const pvHasKey = Boolean(pv?.storeApiKeyEncrypted);

      const envGeminiKey = String(process.env.GEMINI_API_KEY || '').trim();
      const xadikHasKey = Boolean(xadikAi.apiKeyEncrypted || envGeminiKey);
      const xadikMasked = xadikAi.apiKeyEncrypted
        ? xadikAi.apiKeyMasked || '••••••••'
        : envGeminiKey
          ? maskSecretApiKey(envGeminiKey)
          : '';

      const activeApiKeys = apiKeysRows.filter((k) => k.status === 'ACTIVE');
      const connectedExt = extConns.filter((c) => c.status === 'CONNECTED');
      const errorExt = extConns.filter((c) => c.status === 'ERROR');
      const latestSyncAt = syncLogRows[0]?.createdAt || srcRows.find((s) => s.lastSyncAt)?.lastSyncAt || null;

      const connectors = [
        {
          id: 'payverify',
          nameBn: 'PayVerify পেমেন্ট গেটওয়ে',
          categoryBn: 'পেমেন্ট গেটওয়ে',
          descriptionBn: 'স্বয়ংক্রিয় প্যাকেজ পেমেন্ট যাচাই ও ইনভয়েস ভেরিফিকেশন।',
          status: !pvHasKey ? 'UNCONFIGURED' : pv?.lastTestOk === false ? 'ERROR' : pvConfigured ? 'CONNECTED' : 'DISABLED',
          isConfigured: pvConfigured,
          hasKey: pvHasKey,
          maskedKey: pv?.storeApiKeyMasked || '',
          webhookMasked: pv?.webhookSecretMasked || '',
          apiBaseUrl: pv?.apiBaseUrl || 'https://payverify.bd',
          isEnabled: Boolean(pv?.isEnabled),
          sandboxMode: Boolean(pv?.sandboxMode),
          lastTestAt: pv?.lastTestAt || null,
          lastTestOk: pv?.lastTestOk ?? null,
          lastTestMessage: pv?.lastTestMessage || null,
          webhookPath: '/api/webhooks/payverify',
          editableType: 'payverify',
          logs: pv?.lastTestAt
            ? [{ at: new Date(pv.lastTestAt).toISOString(), ok: Boolean(pv.lastTestOk), message: pv.lastTestMessage || '' }]
            : [],
        },
        {
          id: 'sendx',
          nameBn: 'SendX মেসেজিং (ইমেইল/SMS)',
          categoryBn: 'মেসেজিং ও নোটিফিকেশন',
          descriptionBn: 'অর্ডার আপডেট, OTP এবং নোটিফিকেশন পাঠানোর বাইরের গেটওয়ে।',
          status: !sendx.apiKeyEncrypted ? 'UNCONFIGURED' : sendx.lastTestOk === false ? 'ERROR' : sendx.isEnabled ? 'CONNECTED' : 'DISABLED',
          isConfigured: Boolean(sendx.apiKeyEncrypted && sendx.isEnabled),
          hasKey: Boolean(sendx.apiKeyEncrypted),
          maskedKey: sendx.apiKeyMasked || '',
          apiBaseUrl: sendx.apiBaseUrl || 'https://api.sendx.io/api/v1',
          senderId: sendx.senderId || '',
          isEnabled: Boolean(sendx.isEnabled),
          lastTestAt: sendx.lastTestAt || null,
          lastTestOk: sendx.lastTestOk ?? null,
          lastTestMessage: sendx.lastTestMessage || null,
          webhookPath: '/api/webhooks/sendx',
          editableType: 'generic',
          logs: Array.isArray(sendx.logs) ? sendx.logs.slice(0, 10) : [],
        },
        {
          id: 'xona',
          nameBn: 'Xona অটোমেশন ও সিঙ্ক',
          categoryBn: 'অটোমেশন কানেক্টর',
          descriptionBn: 'কুরিয়ার, অর্ডার ওয়ার্কফ্লো এবং কাস্টম অটোমেশন সংযোগ।',
          status: !xona.apiKeyEncrypted ? 'UNCONFIGURED' : xona.lastTestOk === false ? 'ERROR' : xona.isEnabled ? 'CONNECTED' : 'DISABLED',
          isConfigured: Boolean(xona.apiKeyEncrypted && xona.isEnabled),
          hasKey: Boolean(xona.apiKeyEncrypted),
          maskedKey: xona.apiKeyMasked || '',
          apiBaseUrl: xona.apiBaseUrl || '',
          senderId: xona.senderId || '',
          isEnabled: Boolean(xona.isEnabled),
          lastTestAt: xona.lastTestAt || null,
          lastTestOk: xona.lastTestOk ?? null,
          lastTestMessage: xona.lastTestMessage || null,
          webhookPath: '/api/webhooks/xona',
          editableType: 'generic',
          logs: Array.isArray(xona.logs) ? xona.logs.slice(0, 10) : [],
        },
        {
          id: 'xadik_ai',
          nameBn: 'XADIK AI ইঞ্জিন',
          categoryBn: 'AI ও অ্যানালিটিক্স',
          descriptionBn: 'কৌশলগত পণ্য বিশ্লেষণ ও মার্জিন সহায়তার জন্য সার্ভার-সাইড AI কী।',
          status: !xadikHasKey ? 'UNCONFIGURED' : xadikAi.lastTestOk === false ? 'ERROR' : 'CONNECTED',
          isConfigured: xadikHasKey,
          hasKey: xadikHasKey,
          maskedKey: xadikMasked,
          usingEnvKey: Boolean(!xadikAi.apiKeyEncrypted && envGeminiKey),
          apiBaseUrl: xadikAi.apiBaseUrl || '',
          isEnabled: xadikHasKey && (xadikAi.isEnabled !== false),
          lastTestAt: xadikAi.lastTestAt || null,
          lastTestOk: xadikAi.lastTestOk ?? null,
          lastTestMessage: xadikAi.lastTestMessage || (envGeminiKey && !xadikAi.apiKeyEncrypted ? 'সার্ভার এনভায়রনমেন্ট কী (ENV) শনাক্ত হয়েছে।' : null),
          webhookPath: '',
          editableType: 'generic',
          logs: Array.isArray(xadikAi.logs) ? xadikAi.logs.slice(0, 10) : [],
        },
        {
          id: 'external_shop',
          nameBn: 'বাইরের শপ API / KenaX',
          categoryBn: 'পণ্য ও অর্ডার সিঙ্ক',
          descriptionBn: `সক্রিয় API কী: ${activeApiKeys.length}টি • সংযুক্ত শপ: ${connectedExt.length}টি • সোর্স ফিড: ${srcRows.length}টি`,
          status: errorExt.length > 0 ? 'ERROR' : activeApiKeys.length > 0 || connectedExt.length > 0 || srcRows.length > 0 ? 'CONNECTED' : 'UNCONFIGURED',
          isConfigured: activeApiKeys.length > 0 || connectedExt.length > 0 || srcRows.length > 0,
          hasKey: activeApiKeys.length > 0,
          maskedKey: activeApiKeys[0]?.keyMasked || '',
          apiBaseUrl: '',
          isEnabled: activeApiKeys.length > 0 || connectedExt.length > 0 || srcRows.length > 0,
          lastTestAt: latestSyncAt,
          lastTestOk: errorExt.length > 0 ? false : activeApiKeys.length > 0 || srcRows.length > 0 ? true : null,
          lastTestMessage:
            errorExt.length > 0
              ? `${errorExt.length}টি বাহ্যিক শপ কানেকশনে ত্রুটি আছে।`
              : `${activeApiKeys.length}টি সক্রিয় কী ও ${srcRows.length}টি সোর্স ফিড প্রস্তুত।`,
          webhookPath: '/api/v1/integration/products',
          editableType: 'readonly_hub',
          logs: syncLogRows.slice(0, 5).map((l: any) => ({
            at: l.createdAt ? new Date(l.createdAt).toISOString() : new Date().toISOString(),
            ok: String(l.status || '').toUpperCase() === 'SUCCESS',
            message: String(l.message || l.syncType || 'সিঙ্ক সম্পন্ন'),
          })),
        },
      ];

      res.json({
        connectors,
        sources: srcRows.map((s: any) => ({
          id: s.id,
          displayName: s.displayName,
          baseUrl: s.baseUrl,
          integrationType: s.integrationType,
          authMethod: s.authMethod,
          hasConfiguredSecret: Boolean(s.hasConfiguredSecret),
          secretKeyMasked: s.secretKeyMasked || '',
          syncSchedule: s.syncSchedule,
          lastSyncAt: s.lastSyncAt,
          lastSyncStatus: s.lastSyncStatus,
          lastErrorLog: s.lastErrorLog,
          fieldMappingJson: s.fieldMappingJson,
          syncHistory: (() => {
            try {
              const p = JSON.parse(s.syncHistoryJson || '[]');
              return Array.isArray(p) ? p.slice(0, 10) : [];
            } catch {
              return [];
            }
          })(),
        })),
      });
    } catch (error) {
      console.error('Admin connectors load error:', error);
      res.status(500).json({ error: 'কানেক্টর তথ্য লোড করা যায়নি।' });
    }
  });

  app.put('/api/admin/integrations/connectors/:key', requireAuth, requireAdminPermission('manage_integrations'), async (req: AuthRequest, res) => {
    try {
      const ck = String(req.params.key || '').toLowerCase() as ConnectorKey;
      if (!CONNECTOR_FEATURE_KEYS[ck]) {
        return res.status(400).json({ error: 'অবৈধ কানেক্টর কী।' });
      }
      const existing = await readConnectorConfig(ck);
      const rawUrl = String(req.body?.apiBaseUrl ?? existing.apiBaseUrl ?? CONNECTOR_FEATURE_KEYS[ck].defaultUrl).trim();
      if (rawUrl) {
        const urlCheck = await validateExternalShopUrl(rawUrl);
        if (!urlCheck.ok) {
          return res.status(400).json({ error: urlCheck.error });
        }
      }
      const incomingKey = String(req.body?.apiKey || '').trim();
      const clearKey = Boolean(req.body?.clearApiKey);
      const senderId = String(req.body?.senderId ?? existing.senderId ?? '').trim().slice(0, 60);
      const isEnabled = req.body?.isEnabled !== undefined ? Boolean(req.body.isEnabled) : Boolean(existing.isEnabled);

      const nextPayload: StoredConnectorConfig = {
        ...existing,
        apiBaseUrl: rawUrl,
        senderId,
        isEnabled,
        apiKeyEncrypted: clearKey ? '' : incomingKey ? encryptSecret(incomingKey) : existing.apiKeyEncrypted || '',
        apiKeyMasked: clearKey ? '' : incomingKey ? maskSecretApiKey(incomingKey) : existing.apiKeyMasked || '',
        logs: Array.isArray(existing.logs) ? existing.logs : [],
      };
      await writeConnectorConfig(ck, nextPayload);
      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'UPDATE_INTEGRATION_CONNECTOR',
        targetEntity: 'feature_registry',
        targetId: CONNECTOR_FEATURE_KEYS[ck].key,
        details: `Updated connector ${ck} (enabled=${isEnabled}, keyUpdated=${Boolean(incomingKey)}, cleared=${clearKey})`,
      });
      res.json({
        ok: true,
        connector: {
          id: ck,
          apiBaseUrl: nextPayload.apiBaseUrl,
          senderId: nextPayload.senderId,
          isEnabled: nextPayload.isEnabled,
          hasKey: Boolean(nextPayload.apiKeyEncrypted),
          maskedKey: nextPayload.apiKeyMasked || '',
        },
      });
    } catch (error) {
      console.error('Update connector error:', error);
      res.status(500).json({ error: 'কানেক্টর সংরক্ষণ করা যায়নি।' });
    }
  });

  app.post('/api/admin/integrations/connectors/:key/test', requireAuth, requireAdminPermission('manage_integrations'), async (req: AuthRequest, res) => {
    try {
      const key = String(req.params.key || '').toLowerCase();
      if (key === 'external_shop') {
        const [keysRows, connsRows] = await Promise.all([
          db.select({ status: zavoraApiKeys.status }).from(zavoraApiKeys),
          db.select({ status: sellerExternalConnections.status }).from(sellerExternalConnections),
        ]);
        const activeKeys = keysRows.filter((k) => k.status === 'ACTIVE').length;
        const connected = connsRows.filter((c) => c.status === 'CONNECTED').length;
        const ok = activeKeys > 0 || connected > 0;
        return res.json({
          ok,
          message: ok
            ? `বাইরের শপ API চালু আছে (${activeKeys}টি সক্রিয় কী, ${connected}টি সংযুক্ত শপ)।`
            : 'এখনো কোনো সক্রিয় API কী বা বাইরের শপ সংযুক্ত নেই।',
        });
      }
      if (!CONNECTOR_FEATURE_KEYS[key as ConnectorKey]) {
        return res.status(400).json({ error: 'অবৈধ কানেক্টর কী।' });
      }
      const ck = key as ConnectorKey;
      const existing = await readConnectorConfig(ck);
      const nowIso = new Date().toISOString();

      let ok = false;
      let message = '';

      if (ck === 'xadik_ai') {
        const hasDbKey = Boolean(existing.apiKeyEncrypted);
        const hasEnvKey = Boolean(String(process.env.GEMINI_API_KEY || '').trim());
        if (!hasDbKey && !hasEnvKey) {
          ok = false;
          message = 'কোনো AI API কী কনফিগার করা হয়নি।';
        } else {
          ok = true;
          message = hasDbKey
            ? 'সংরক্ষিত XADIK AI কী শনাক্ত হয়েছে এবং সার্ভার-সাইড এনক্রিপ্টেড অবস্থায় নিরাপদ আছে।'
            : 'সার্ভার এনভায়রনমেন্ট থেকে AI কী সক্রিয় রয়েছে।';
        }
      } else {
        if (!existing.apiKeyEncrypted) {
          ok = false;
          message = 'আগে API কী সংরক্ষণ করুন — এখন কনফিগার করা হয়নি।';
        } else if (!existing.apiBaseUrl) {
          ok = false;
          message = 'সার্ভার/API বেস URL দেওয়া হয়নি।';
        } else {
          const urlCheck = await validateExternalShopUrl(existing.apiBaseUrl);
          if (!urlCheck.ok) {
            ok = false;
            message = urlCheck.error || 'অবৈধ API URL।';
          } else {
            const plainKey = decryptSecret(existing.apiKeyEncrypted);
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 8000);
            let probeStatus = 0;
            let probeErr = '';
            try {
              const r = await fetch(urlCheck.baseUrl, {
                method: 'GET',
                headers: { Authorization: `Bearer ${plainKey}` },
                signal: controller.signal,
              });
              probeStatus = r.status;
            } catch (fe: any) {
              probeErr = fe?.name === 'AbortError' ? 'টাইমআউট (৮ সেকেন্ড)' : (fe?.message || 'সার্ভারে পৌঁছানো যায়নি');
            } finally {
              clearTimeout(timer);
            }
            if (probeStatus === 401 || probeStatus === 403) {
              ok = false;
              message = `সার্ভার সাড়া দিয়েছে কিন্তু API কী অগ্রহণযোগ্য (HTTP ${probeStatus})।`;
            } else if (probeStatus >= 200 && probeStatus < 500) {
              ok = true;
              message = `সার্ভারের সাথে সংযোগ সফল হয়েছে (HTTP ${probeStatus})।`;
            } else {
              ok = false;
              message = `সংযোগ ব্যর্থ: ${probeErr || `HTTP ${probeStatus}`}`;
            }
          }
        }
      }

      const prevLogs = Array.isArray(existing.logs) ? existing.logs : [];
      await writeConnectorConfig(ck, {
        ...existing,
        lastTestAt: nowIso,
        lastTestOk: ok,
        lastTestMessage: message,
        logs: [{ at: nowIso, ok, message }, ...prevLogs].slice(0, 15),
      });
      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'TEST_INTEGRATION_CONNECTOR',
        targetEntity: 'feature_registry',
        targetId: CONNECTOR_FEATURE_KEYS[ck].key,
        details: `Tested connector ${ck}: ok=${ok} — ${message}`,
      });
      res.json({ ok, message, testedAt: nowIso });
    } catch (error) {
      console.error('Test connector error:', error);
      res.status(500).json({ ok: false, message: 'সংযোগ পরীক্ষা করা যায়নি।' });
    }
  });

  // ==========================================================================
  // C. ZAVORA INTEGRATION API (External shops call these with API key auth)
  // ==========================================================================
  const requireIntegrationApiKey: RequestHandler = async (req: any, res, next) => {
    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const headerKey = String(req.headers['x-api-key'] || '').trim();
    const rawKey = bearer || headerKey;
    if (!rawKey) {
      return res.status(401).json({ error: 'Missing API key' });
    }
    try {
      const incomingHash = hashIntegrationApiKey(rawKey);
      const rows = await db
        .select()
        .from(zavoraApiKeys)
        .where(eq(zavoraApiKeys.keyHash, incomingHash))
        .limit(1);
      if (rows.length === 0 || !verifyHashTimingSafe(rows[0].keyHash, incomingHash)) {
        return res.status(401).json({ error: 'Invalid API key' });
      }
      const keyRow = rows[0];
      if (keyRow.status !== 'ACTIVE') {
        return res.status(403).json({ error: 'API key revoked' });
      }
      if (!checkRateLimit(keyRow.id, keyRow.rateLimitPerMinute)) {
        return res.status(429).json({ error: 'Rate limit exceeded' });
      }
      req.integrationKey = keyRow;
      db.update(zavoraApiKeys)
        .set({ lastUsedAt: new Date() })
        .where(eq(zavoraApiKeys.id, keyRow.id))
        .catch(() => {});
      next();
    } catch {
      return res.status(500).json({ error: 'Authentication error' });
    }
  };

  // List products
  app.get('/api/v1/integration/products', requireIntegrationApiKey, async (req: any, res) => {
    try {
      const keyRow = req.integrationKey;
      const limit = Math.max(1, Math.min(200, Math.round(Number(req.query.limit || 100))));
      const list = keyRow.ownerUid
        ? await db.select().from(resellerProducts).where(eq(resellerProducts.ownerUid, keyRow.ownerUid)).orderBy(desc(resellerProducts.id)).limit(limit)
        : await db.select().from(resellerProducts).orderBy(desc(resellerProducts.id)).limit(limit);
      res.json({
        products: list.map((p) => ({
          id: String(p.id),
          title: p.title,
          description: p.description,
          category: p.category,
          sku: p.sku,
          priceBdt: p.sellingPriceBdt,
          stockQuantity: p.stockQuantity,
          imageUrl: p.imageUrl,
          gallery: (() => { try { return JSON.parse(p.galleryJson || '[]'); } catch { return []; } })(),
          variants: (() => { try { return JSON.parse(p.variantsJson || '[]'); } catch { return []; } })(),
          publicationStatus: p.publicationStatus,
          isActive: p.publicationStatus === 'PUBLISHED',
        })),
      });
    } catch (error) {
      console.error('Integration list products error:', error);
      res.status(500).json({ error: 'Failed to list products' });
    }
  });

  // Get single product
  app.get('/api/v1/integration/products/:id', requireIntegrationApiKey, async (req: any, res) => {
    try {
      const keyRow = req.integrationKey;
      const pid = Number(req.params.id);
      const rows = await db.select().from(resellerProducts).where(eq(resellerProducts.id, pid)).limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
      const p = rows[0];
      if (keyRow.ownerUid && p.ownerUid !== keyRow.ownerUid) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      res.json({
        product: {
          id: String(p.id),
          title: p.title,
          description: p.description,
          category: p.category,
          sku: p.sku,
          priceBdt: p.sellingPriceBdt,
          stockQuantity: p.stockQuantity,
          imageUrl: p.imageUrl,
          gallery: (() => { try { return JSON.parse(p.galleryJson || '[]'); } catch { return []; } })(),
          variants: (() => { try { return JSON.parse(p.variantsJson || '[]'); } catch { return []; } })(),
          publicationStatus: p.publicationStatus,
          isActive: p.publicationStatus === 'PUBLISHED',
        },
      });
    } catch (error) {
      console.error('Integration get product error:', error);
      res.status(500).json({ error: 'Failed to get product' });
    }
  });

  // Stock update
  app.put('/api/v1/integration/products/:id/stock', requireIntegrationApiKey, async (req: any, res) => {
    try {
      const keyRow = req.integrationKey;
      const pid = Number(req.params.id);
      const nextStock = Math.round(Number(req.body?.stockQuantity ?? req.body?.stock));
      if (!Number.isFinite(nextStock) || nextStock < 0) {
        return res.status(400).json({ error: 'Invalid stockQuantity' });
      }
      const rows = await db.select().from(resellerProducts).where(eq(resellerProducts.id, pid)).limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
      if (keyRow.ownerUid && rows[0].ownerUid !== keyRow.ownerUid) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      const [updated] = await db
        .update(resellerProducts)
        .set({ stockQuantity: nextStock, updatedAt: new Date() })
        .where(eq(resellerProducts.id, pid))
        .returning({ id: resellerProducts.id, stockQuantity: resellerProducts.stockQuantity });
      res.json({ product: updated });
    } catch (error) {
      console.error('Integration stock update error:', error);
      res.status(500).json({ error: 'Failed to update stock' });
    }
  });

  // Create order
  app.post('/api/v1/integration/orders', requireIntegrationApiKey, async (req: any, res) => {
    try {
      const keyRow = req.integrationKey;
      const customerName = String(req.body?.customerName || '').trim().slice(0, 120);
      const customerPhone = String(req.body?.customerPhone || '').trim().slice(0, 40);
      const shippingAddress = String(req.body?.shippingAddress || '').trim().slice(0, 400);
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      if (!customerName || !customerPhone || !shippingAddress || items.length === 0) {
        return res.status(400).json({ error: 'customerName, customerPhone, shippingAddress, and items are required' });
      }
      const ownerUid = keyRow.ownerUid || 'usr_reseller_dhaka';
      const stRows = await db.select().from(stores).where(eq(stores.ownerUid, ownerUid)).limit(1);
      if (stRows.length === 0) return res.status(400).json({ error: 'No target store found' });

      const subtotalBdt = items.reduce((s: number, it: any) => s + Math.round(Number(it?.unitPriceBdt || 0)) * Math.max(1, Math.round(Number(it?.quantity || 1))), 0);
      const orderNumber = `EXT-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
      const [created] = await db
        .insert(orders)
        .values({
          orderNumber,
          storeId: stRows[0].id,
          resellerUid: ownerUid,
          fulfillmentOwnerUid: ownerUid,
          customerName,
          customerPhone,
          shippingAddress,
          itemsSnapshotJson: JSON.stringify(items),
          subtotalBdt,
          shippingChargeBdt: 0,
          totalAmountBdt: Math.round(Number(req.body?.totalAmountBdt || subtotalBdt)),
          totalResellerProfitBdt: 0,
          platformCommissionBdt: 0,
          orderType: 'EXTERNAL_API',
          orderStatus: 'PENDING',
          deliveryStatus: 'PENDING_DISPATCH',
          timelineJson: JSON.stringify([{ status: 'PENDING', timestamp: new Date().toISOString(), note: `Created via Integration API (${keyRow.shopName})` }]),
        })
        .returning({ id: orders.id, orderNumber: orders.orderNumber, orderStatus: orders.orderStatus });

      res.status(201).json({ order: created });
    } catch (error) {
      console.error('Integration create order error:', error);
      res.status(500).json({ error: 'Failed to create order' });
    }
  });

  // Get & Update order status
  app.get('/api/v1/integration/orders/:id', requireIntegrationApiKey, async (req: any, res) => {
    try {
      const keyRow = req.integrationKey;
      const oid = Number(req.params.id);
      const rows = await db.select().from(orders).where(eq(orders.id, oid)).limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'Order not found' });
      if (keyRow.ownerUid && rows[0].resellerUid !== keyRow.ownerUid) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      res.json({ order: { id: rows[0].id, orderNumber: rows[0].orderNumber, status: rows[0].orderStatus } });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch order' });
    }
  });

  app.put('/api/v1/integration/orders/:id/status', requireIntegrationApiKey, async (req: any, res) => {
    try {
      const keyRow = req.integrationKey;
      const oid = Number(req.params.id);
      const nextStatus = String(req.body?.status || '').toUpperCase();
      if (!nextStatus) return res.status(400).json({ error: 'status required' });
      const rows = await db.select().from(orders).where(eq(orders.id, oid)).limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'Order not found' });
      if (keyRow.ownerUid && rows[0].resellerUid !== keyRow.ownerUid) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      const existingTimeline = (() => { try { return JSON.parse(rows[0].timelineJson || '[]'); } catch { return []; } })();
      existingTimeline.push({ status: nextStatus, timestamp: new Date().toISOString(), note: `Updated via Integration API (${keyRow.shopName})` });
      const [updated] = await db
        .update(orders)
        .set({ orderStatus: nextStatus, timelineJson: JSON.stringify(existingTimeline), updatedAt: new Date() })
        .where(eq(orders.id, oid))
        .returning({ id: orders.id, orderNumber: orders.orderNumber, orderStatus: orders.orderStatus });
      res.json({ order: updated });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update order status' });
    }
  });
}

let scheduledSyncRunning = false;
export async function runDueScheduledExternalSyncs(): Promise<void> {
  if (scheduledSyncRunning) return;
  scheduledSyncRunning = true;
  try {
    const activeConns = await db
      .select()
      .from(sellerExternalConnections)
      .where(
        and(
          eq(sellerExternalConnections.status, 'CONNECTED'),
          eq(sellerExternalConnections.autoSyncEnabled, true)
        )
      );
    const now = Date.now();
    for (const conn of activeConns) {
      const intervalMs = Math.max(15, Number(conn.syncIntervalMinutes || 60)) * 60_000;
      const lastTs = conn.lastSyncAt ? new Date(conn.lastSyncAt).getTime() : 0;
      if (now - lastTs < intervalMs) continue;

      const apiKey = decryptSecret(conn.apiKeyEncrypted);
      if (!apiKey) continue;
      const urlCheck = await validateExternalShopUrl(conn.shopUrl);
      if (!urlCheck.ok) continue;

      const result = await fetchExternalJson(`${urlCheck.baseUrl}/api/v1/integration/products`, apiKey);
      if (!result.ok) {
        await db
          .update(sellerExternalConnections)
          .set({
            status: 'ERROR',
            lastSyncAt: new Date(),
            lastSyncStatus: 'ERROR',
            lastSyncError: result.errorText,
            updatedAt: new Date(),
          })
          .where(eq(sellerExternalConnections.id, conn.id));
        await db.insert(externalSyncLogs).values({
          connectionId: conn.id,
          ownerUid: conn.ownerUid,
          shopName: conn.shopName,
          triggerType: 'SCHEDULED',
          status: 'ERROR',
          errorSummaryBn: `অটো-সিঙ্ক ব্যর্থ: ${result.errorText}`,
        });
        await db.insert(notifications).values({
          recipientUid: conn.ownerUid,
          titleEn: `Auto-Sync Failed: ${conn.shopName}`,
          titleBn: `অটো-সিঙ্ক ব্যর্থ হয়েছে: ${conn.shopName}`,
          messageEn: result.errorText,
          messageBn: `${conn.shopName} অটো-সিঙ্ক করা যায়নি (${result.errorText})। "বাইরের শপ কানেক্ট" থেকে পরীক্ষা করুন।`,
          category: 'EXTERNAL_SYNC',
          isRead: false,
        });
        continue;
      }

      const rawList = Array.isArray(result.data?.products)
        ? result.data.products
        : Array.isArray(result.data?.data)
        ? result.data.data
        : Array.isArray(result.data)
        ? result.data
        : [];
      const normalized = rawList
        .map(normalizeExternalProductPayload)
        .filter(Boolean) as NormalizedExternalProduct[];

      await runImportOrSyncForConnection({
        conn,
        triggerType: 'SCHEDULED',
        externalProducts: normalized,
        markMissingHidden: true,
      });

      const pushedOrders = await db
        .select()
        .from(externalOrderPushes)
        .where(
          and(
            eq(externalOrderPushes.connectionId, conn.id),
            eq(externalOrderPushes.status, 'PUSHED')
          )
        );
      for (const p of pushedOrders.slice(0, 20)) {
        if (!p.externalOrderId) continue;
        const stRes = await fetchExternalJson(
          `${urlCheck.baseUrl}/api/v1/integration/orders/${encodeURIComponent(p.externalOrderId)}`,
          apiKey
        );
        if (stRes.ok && stRes.data?.order?.status) {
          await db
            .update(externalOrderPushes)
            .set({
              externalOrderStatus: String(stRes.data.order.status).slice(0, 60),
              lastStatusSyncAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(externalOrderPushes.id, p.id));
        }
      }
    }
  } catch (err) {
    console.error('Scheduled external sync error:', err);
  } finally {
    scheduledSyncRunning = false;
  }
}

