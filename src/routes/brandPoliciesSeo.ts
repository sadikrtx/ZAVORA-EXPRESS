import type { Express, Request, Response, NextFunction, RequestHandler } from 'express';
import { eq, asc, desc, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  brandSettings,
  policyPages,
  cleanupReviewItems,
  resellerProducts,
  stores,
  orders,
  users,
  externalSources,
  payverifySettings,
} from '../db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { sanitizeSafeHttpUrl } from '../utils/businessRules.ts';

const POLICY_ORDER = ['privacy', 'terms', 'return-refund', 'delivery', 'faq'];

const DEFAULT_BRAND = {
  id: 'default',
  brandName: 'ZAVORA Express',
  brandNameBn: 'জাভোরা এক্সপ্রেস',
  taglineEn: 'Multi-Vendor E-Commerce Marketplace & Partner Hub',
  taglineBn: 'মাল্টি-ভেন্ডর ই-কমার্স মার্কেটপ্লেস ও পার্টনার হাব',
  logoUrl: '',
  faviconUrl: '/favicon.svg',
  hotline: '',
  whatsapp: '',
  email: '',
  address: '',
  facebookUrl: '',
  youtubeUrl: '',
  telegramUrl: '',
  smsSenderId: 'ZAVORA',
};

export function isPreviewOrTestHost(req: Request): boolean {
  if (String(process.env.NOINDEX || '').toLowerCase() === 'true') return true;
  if (String(process.env.APP_ENV || '').toLowerCase() === 'staging') return true;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  if (!host) return false;
  return (
    host.includes('ais-dev-') ||
    host.includes('ais-pre-') ||
    host.includes('.run.app') ||
    host.includes('localhost') ||
    host.includes('127.0.0.1') ||
    host.startsWith('test.') ||
    host.startsWith('staging.')
  );
}

function isPreviewDomainUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-') ||
    lower.includes('.run.app') ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1')
  );
}

function getBaseOrigin(req: Request): string {
  const candidates = [
    process.env.SITE_URL,
    process.env.PUBLIC_SITE_URL,
    process.env.CANONICAL_SITE_URL,
    process.env.APP_URL,
  ]
    .map((v) => String(v || '').trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const prodCandidate = candidates.find((u) => !isPreviewDomainUrl(u));
  if (prodCandidate) return prodCandidate;

  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (host && !isPreviewDomainUrl(host)) {
    return `${proto}://${host}`;
  }
  return 'https://zavora.bd';
}

function toCanonicalSlugSegment(title: string): string {
  return (
    String(title || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72) || 'product'
  );
}

function isTestRecord(text: string): boolean {
  const v = String(text || '').trim();
  if (!v) return false;
  return /\bTEST\b/i.test(v) || /^test[-_\s]/i.test(v) || /p16_\d+/i.test(v);
}

function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeOptionalUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/')) return val.slice(0, 500);
  const safe = sanitizeSafeHttpUrl(val);
  return safe || '';
}

function sanitizeImageOrLogoUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/')) return val.slice(0, 500);
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(val) && val.length <= 250000) {
    return val;
  }
  const safe = sanitizeSafeHttpUrl(val);
  return safe || '';
}

async function getBrandRow() {
  const rows = await db
    .select()
    .from(brandSettings)
    .where(eq(brandSettings.id, 'default'))
    .limit(1);
  if (rows.length > 0) {
    return {
      ...DEFAULT_BRAND,
      ...rows[0],
      faviconUrl: rows[0].faviconUrl || '/favicon.svg',
    };
  }
  return DEFAULT_BRAND;
}

export function createRobotsNoIndexMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    if (isPreviewOrTestHost(req)) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  };
}

export function registerBrandPoliciesSeoRoutes(
  app: Express,
  deps: {
    requireAuth: RequestHandler;
    requireAdminPermission: (perm: any) => RequestHandler;
    recordAuditLog: (params: {
      actorUid: string;
      actorEmail: string;
      actorRole: string;
      action: string;
      targetEntity: string;
      targetId: string;
      details: string;
    }) => Promise<void>;
  }
) {
  const { requireAuth, requireAdminPermission, recordAuditLog } = deps;

  // ============================================================================
  // ADMIN: Production Config Fail-Safe Health Check (booleans only, zero secrets)
  // ============================================================================
  app.get(
    '/api/admin/config-health',
    requireAuth,
    requireAdminPermission('view'),
    async (req: AuthRequest, res: Response) => {
      try {
        const pvRows = await db
          .select({
            isEnabled: payverifySettings.isEnabled,
            hasKey: sql<boolean>`(${payverifySettings.storeApiKeyEncrypted} IS NOT NULL AND ${payverifySettings.storeApiKeyEncrypted} <> '')`,
            hasWebhook: sql<boolean>`(${payverifySettings.webhookSecretEncrypted} IS NOT NULL AND ${payverifySettings.webhookSecretEncrypted} <> '')`,
          })
          .from(payverifySettings)
          .where(eq(payverifySettings.id, 'default'))
          .limit(1);

        let dbConnected = false;
        try {
          await db.execute(sql`SELECT 1`);
          dbConnected = true;
        } catch {
          dbConnected = false;
        }

        const pv = pvRows[0];
        const checks = [
          {
            key: 'DATABASE_URL',
            labelBn: 'ডাটাবেস সংযোগ',
            ok: dbConnected,
            warningBn: 'ডাটাবেস সংযোগ পাওয়া যাচ্ছে না।',
            fixGuidanceBn: 'সার্ভার এনভায়রনমেন্টে সঠিক DATABASE_URL সেট করে অ্যাপ রিস্টার্ট করুন।',
          },
          {
            key: 'APP_URL',
            labelBn: 'অ্যাপ ডোমেইন (APP_URL)',
            ok: Boolean(String(process.env.APP_URL || '').trim()),
            warningBn: 'প্রোডাকশন ডোমেইন APP_URL সেট করা নেই।',
            fixGuidanceBn: 'সার্ভার এনভায়রনমেন্টে APP_URL=https://আপনার-ডোমেইন.com সেট করুন যাতে সাইটম্যাপ ও ইনভাইট লিংক সঠিক হয়।',
          },
          {
            key: 'ENCRYPTION_KEY',
            labelBn: 'সার্ভার এনক্রিপশন কী',
            ok: Boolean(
              String(process.env.EXTERNAL_API_ENCRYPTION_KEY || process.env.JWT_SECRET || '').trim()
            ),
            warningBn:
              'এনক্রিপশন কী সেট না থাকায় সার্ভার রিস্টার্টে মেমোরি ফলব্যাক ব্যবহার হতে পারে। প্রোডাকশনের আগে স্থায়ী কী দিন।',
            fixGuidanceBn: 'Settings → Secrets-এ ৩২+ অক্ষরের স্থায়ী EXTERNAL_API_ENCRYPTION_KEY সেট করুন।',
          },
          {
            key: 'PAYVERIFY',
            labelBn: 'PayVerify পেমেন্ট গেটওয়ে',
            ok: Boolean(pv?.isEnabled && pv?.hasKey && pv?.hasWebhook),
            warningBn:
              'PayVerify এখনো সম্পূর্ণ কনফিগার বা সক্রিয় করা হয়নি (প্যাকেজ কেনার সময় স্পষ্ট সতর্কতা দেখাবে)।',
            fixGuidanceBn: 'অ্যাডমিন → ইন্টিগ্রেশন ও সিঙ্ক ট্যাবে PayVerify API Key ও Webhook Secret দিয়ে চালু করুন।',
          },
          {
            key: 'NOINDEX_PREVIEW',
            labelBn: 'ইনডেক্সিং প্রটেকশন',
            ok: true,
            warningBn: '',
            noteBn: isPreviewOrTestHost(req)
              ? 'প্রিভিউ/টেস্ট মোড: Google ইনডেক্সিং বন্ধ (noindex সক্রিয়)।'
              : 'প্রোডাকশন মোড: সার্চ ইঞ্জিন ইনডেক্সিং চালু।',
          },
        ];

        const missingCount = checks.filter((c) => !c.ok).length;
        res.json({ ok: true, checks, missingCount });
      } catch (error) {
        console.error('GET /api/admin/config-health error:', error);
        res.status(500).json({ error: 'কনফিগারেশন স্ট্যাটাস চেক করা যায়নি।' });
      }
    }
  );

  // ============================================================================
  // PUBLIC: Brand Settings
  // ============================================================================
  app.get('/api/public/brand', async (_req: Request, res: Response) => {
    try {
      const brand = await getBrandRow();
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json({ ok: true, brand });
    } catch (error) {
      console.error('GET /api/public/brand error:', error);
      res.status(500).json({ error: 'ব্র্যান্ড তথ্য লোড করা যায়নি।' });
    }
  });

  // ============================================================================
  // PUBLIC: Policy Pages (Bangla-first, admin-editable)
  // ============================================================================
  app.get('/api/public/policies', async (_req: Request, res: Response) => {
    try {
      const rows = await db.select().from(policyPages);
      rows.sort((a, b) => {
        const ai = POLICY_ORDER.indexOf(a.slug);
        const bi = POLICY_ORDER.indexOf(b.slug);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      });
      res.json({ ok: true, policies: rows });
    } catch (error) {
      console.error('GET /api/public/policies error:', error);
      res.status(500).json({ error: 'নীতিমালা লোড করা যায়নি।' });
    }
  });

  app.get('/api/public/policies/:slug', async (req: Request, res: Response) => {
    try {
      const slug = String(req.params.slug || '').trim().toLowerCase();
      if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
        return res.status(400).json({ error: 'অবৈধ নীতিমালা লিংক।' });
      }
      const rows = await db
        .select()
        .from(policyPages)
        .where(eq(policyPages.slug, slug))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'নীতিমালাটি পাওয়া যায়নি।' });
      }
      res.json({ ok: true, policy: rows[0] });
    } catch (error) {
      console.error('GET /api/public/policies/:slug error:', error);
      res.status(500).json({ error: 'নীতিমালা লোড করা যায়নি।' });
    }
  });

  // ============================================================================
  // SEO: robots.txt (blocks indexing on preview/test hosts automatically)
  // ============================================================================
  app.get('/robots.txt', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    if (isPreviewOrTestHost(req)) {
      return res.send(
        ['User-agent: *', 'Disallow: /', '', '# Preview/Test environment — indexing disabled'].join('\n')
      );
    }
    const origin = getBaseOrigin(req);
    return res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /seller',
        'Disallow: /reseller',
        'Disallow: /checkout/',
        'Disallow: /api/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
      ].join('\n')
    );
  });

  // ============================================================================
  // SEO: sitemap.xml (marketplace, categories, products, stores, policies)
  // ============================================================================
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    try {
      const origin = getBaseOrigin(req);
      const [publishedProducts, publishedStores, policies, testReviewRows] = await Promise.all([
        db
          .select({
            id: resellerProducts.id,
            title: resellerProducts.title,
            category: resellerProducts.category,
            showOnMarketplace: resellerProducts.showOnMarketplace,
            marketplaceApprovalStatus: resellerProducts.marketplaceApprovalStatus,
            updatedAt: resellerProducts.updatedAt,
          })
          .from(resellerProducts)
          .where(eq(resellerProducts.publicationStatus, 'PUBLISHED')),
        db
          .select({
            id: stores.id,
            name: stores.name,
            slug: stores.slug,
            contactPhone: stores.contactPhone,
            contactEmail: stores.contactEmail,
            storeAddress: stores.storeAddress,
            tagline: stores.tagline,
            publicDiscoveryEnabled: stores.publicDiscoveryEnabled,
            updatedAt: stores.updatedAt,
          })
          .from(stores)
          .where(eq(stores.status, 'PUBLISHED')),
        db.select({ slug: policyPages.slug, updatedAt: policyPages.updatedAt }).from(policyPages),
        db
          .select({ entityType: cleanupReviewItems.entityType, entityId: cleanupReviewItems.entityId, tag: cleanupReviewItems.tag })
          .from(cleanupReviewItems),
      ]);

      const testProductIds = new Set<number>();
      const testStoreIds = new Set<number>();
      for (const r of testReviewRows) {
        if (String(r.tag || '').toUpperCase() === 'TEST') {
          const idNum = Number(r.entityId);
          if (r.entityType === 'product' && Number.isFinite(idNum)) testProductIds.add(idNum);
          if (r.entityType === 'store' && Number.isFinite(idNum)) testStoreIds.add(idNum);
        }
      }

      const urls: Array<{ loc: string; lastmod?: string; changefreq: string; priority: string }> = [
        { loc: `${origin}/`, changefreq: 'daily', priority: '1.0' },
        { loc: `${origin}/partner`, changefreq: 'weekly', priority: '0.8' },
      ];

      for (const pol of policies) {
        urls.push({
          loc: `${origin}/policy/${encodeURIComponent(pol.slug)}`,
          lastmod: pol.updatedAt ? new Date(pol.updatedAt).toISOString().split('T')[0] : undefined,
          changefreq: 'monthly',
          priority: '0.6',
        });
      }

      const categories = new Set<string>();
      for (const p of publishedProducts) {
        if (!p.showOnMarketplace || p.marketplaceApprovalStatus !== 'APPROVED') continue;
        if (testProductIds.has(p.id) || isTestRecord(p.title)) continue;
        if (p.category && p.category.trim() && p.category.trim().toLowerCase() !== 'null') {
          categories.add(p.category.trim());
        }
        const canonicalSlug = `${toCanonicalSlugSegment(p.title)}-${p.id}`;
        urls.push({
          loc: `${origin}/product/${encodeURIComponent(canonicalSlug)}`,
          lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString().split('T')[0] : undefined,
          changefreq: 'weekly',
          priority: '0.8',
        });
      }

      for (const cat of Array.from(categories).sort()) {
        urls.push({
          loc: `${origin}/?category=${encodeURIComponent(cat)}`,
          changefreq: 'weekly',
          priority: '0.7',
        });
      }

      for (const s of publishedStores) {
        if (!s.slug) continue;
        if (!s.publicDiscoveryEnabled) continue;
        if (testStoreIds.has(s.id) || isTestRecord(s.name) || isTestRecord(s.slug)) continue;
        if (/^store-/i.test(s.slug) || /super\s*admin|\(admin\)|_admin/i.test(`${s.name} ${s.slug}`)) continue;
        const hasRealContact = Boolean(
          String(s.contactPhone || '').trim() ||
            String(s.contactEmail || '').trim() ||
            String(s.storeAddress || '').trim()
        );
        const isGenericDefaultStore =
          !hasRealContact &&
          (!String(s.tagline || '').trim() ||
            String(s.tagline || '').trim() === 'Authentic & Curated Merchandise');
        if (isGenericDefaultStore) continue;
        urls.push({
          loc: `${origin}/store/${encodeURIComponent(s.slug)}`,
          lastmod: s.updatedAt ? new Date(s.updatedAt).toISOString().split('T')[0] : undefined,
          changefreq: 'weekly',
          priority: '0.7',
        });
      }

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((u) => {
          const lastmodTag = u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : '';
          return `  <url><loc>${escapeXml(u.loc)}</loc>${lastmodTag}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
        }),
        '</urlset>',
      ].join('\n');

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch (error) {
      console.error('GET /sitemap.xml error:', error);
      res.status(500).setHeader('Content-Type', 'text/plain').send('Failed to generate sitemap');
    }
  });

  // ============================================================================
  // ADMIN: Combined Brand + Policy Pages + Cleanup Review Queue + Live Counts
  // ============================================================================
  app.get(
    '/api/admin/brand-policies-cleanup',
    requireAuth,
    requireAdminPermission('view'),
    async (_req: AuthRequest, res: Response) => {
      try {
        const [
          brand,
          policies,
          cleanupQueue,
          usersCount,
          storesCount,
          productsCount,
          publishedProductsCount,
          ordersCount,
          externalSourcesCount,
          categoriesRows,
        ] = await Promise.all([
          getBrandRow(),
          db.select().from(policyPages),
          db
            .select()
            .from(cleanupReviewItems)
            .orderBy(
              sql`CASE WHEN ${cleanupReviewItems.status} = 'PENDING' THEN 0 ELSE 1 END`,
              desc(cleanupReviewItems.id)
            ),
          db.select({ c: sql<number>`count(*)::int` }).from(users),
          db.select({ c: sql<number>`count(*)::int` }).from(stores),
          db.select({ c: sql<number>`count(*)::int` }).from(resellerProducts),
          db
            .select({ c: sql<number>`count(*)::int` })
            .from(resellerProducts)
            .where(eq(resellerProducts.publicationStatus, 'PUBLISHED')),
          db.select({ c: sql<number>`count(*)::int` }).from(orders),
          db.select({ c: sql<number>`count(*)::int` }).from(externalSources),
          db
            .select({ cat: resellerProducts.category })
            .from(resellerProducts)
            .where(eq(resellerProducts.publicationStatus, 'PUBLISHED')),
        ]);

        policies.sort((a, b) => {
          const ai = POLICY_ORDER.indexOf(a.slug);
          const bi = POLICY_ORDER.indexOf(b.slug);
          return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
        });

        const uniqueCategories = new Set(
          categoriesRows
            .map((r) => String(r.cat || '').trim())
            .filter((c) => c && c.toLowerCase() !== 'null')
        );

        res.json({
          ok: true,
          brand,
          policies,
          cleanupQueue,
          stats: {
            users: usersCount[0]?.c ?? 0,
            stores: storesCount[0]?.c ?? 0,
            products: productsCount[0]?.c ?? 0,
            publishedProducts: publishedProductsCount[0]?.c ?? 0,
            orders: ordersCount[0]?.c ?? 0,
            categories: uniqueCategories.size,
            externalSources: externalSourcesCount[0]?.c ?? 0,
            pendingCleanup: cleanupQueue.filter((i) => i.status === 'PENDING').length,
          },
        });
      } catch (error) {
        console.error('GET /api/admin/brand-policies-cleanup error:', error);
        res.status(500).json({ error: 'ডাটা লোড করা যায়নি।' });
      }
    }
  );

  // ============================================================================
  // ADMIN: Update Brand Settings (single source of truth)
  // ============================================================================
  app.put(
    '/api/admin/brand',
    requireAuth,
    requireAdminPermission('edit'),
    async (req: AuthRequest, res: Response) => {
      try {
        const body = req.body || {};
        const brandName = String(body.brandName || '').trim().slice(0, 120);
        const brandNameBn = String(body.brandNameBn || '').trim().slice(0, 120);
        if (!brandName || !brandNameBn) {
          return res.status(400).json({ error: 'ব্র্যান্ডের ইংরেজি ও বাংলা নাম আবশ্যক।' });
        }

        const payload = {
          id: 'default',
          brandName,
          brandNameBn,
          taglineEn: String(body.taglineEn || '').trim().slice(0, 240),
          taglineBn: String(body.taglineBn || '').trim().slice(0, 240),
          logoUrl: sanitizeImageOrLogoUrl(body.logoUrl),
          faviconUrl: sanitizeImageOrLogoUrl(body.faviconUrl) || '/favicon.svg',
          hotline: String(body.hotline || '').trim().slice(0, 40),
          whatsapp: String(body.whatsapp || '').trim().slice(0, 40),
          email: String(body.email || '').trim().slice(0, 120),
          address: String(body.address || '').trim().slice(0, 300),
          facebookUrl: sanitizeOptionalUrl(body.facebookUrl),
          youtubeUrl: sanitizeOptionalUrl(body.youtubeUrl),
          telegramUrl: sanitizeOptionalUrl(body.telegramUrl),
          smsSenderId: String(body.smsSenderId || 'ZAVORA').trim().slice(0, 20),
          updatedByUid: req.user?.uid || 'admin',
          updatedAt: new Date(),
        };

        const existing = await db
          .select({ id: brandSettings.id })
          .from(brandSettings)
          .where(eq(brandSettings.id, 'default'))
          .limit(1);

        if (existing.length > 0) {
          await db
            .update(brandSettings)
            .set(payload)
            .where(eq(brandSettings.id, 'default'));
        } else {
          await db.insert(brandSettings).values(payload);
        }

        await recordAuditLog({
          actorUid: req.user?.uid || 'admin',
          actorEmail: req.user?.email || '',
          actorRole: req.user?.role || 'super_admin',
          action: 'BRAND_SETTINGS_UPDATED',
          targetEntity: 'brand_settings',
          targetId: 'default',
          details: JSON.stringify({ brandName, brandNameBn, smsSenderId: payload.smsSenderId }),
        });

        res.json({ ok: true, brand: payload });
      } catch (error) {
        console.error('PUT /api/admin/brand error:', error);
        res.status(500).json({ error: 'ব্র্যান্ড সেটিংস সংরক্ষণ করা যায়নি।' });
      }
    }
  );

  // ============================================================================
  // ADMIN: Update Policy Page (Bangla)
  // ============================================================================
  app.put(
    '/api/admin/policies/:slug',
    requireAuth,
    requireAdminPermission('edit'),
    async (req: AuthRequest, res: Response) => {
      try {
        const slug = String(req.params.slug || '').trim().toLowerCase();
        if (!POLICY_ORDER.includes(slug)) {
          return res.status(400).json({ error: 'অবৈধ নীতিমালা আইডি।' });
        }

        const titleBn = String(req.body?.titleBn || '').trim().slice(0, 160);
        const titleEn = String(req.body?.titleEn || '').trim().slice(0, 160);
        const contentBn = String(req.body?.contentBn || '').trim().slice(0, 20000);
        if (!titleBn || !contentBn) {
          return res.status(400).json({ error: 'নীতিমালার বাংলা শিরোনাম ও বিবরণ আবশ্যক।' });
        }

        const existing = await db
          .select()
          .from(policyPages)
          .where(eq(policyPages.slug, slug))
          .limit(1);

        const nextRow = {
          slug,
          titleBn,
          titleEn: titleEn || existing[0]?.titleEn || slug,
          contentBn,
          updatedByUid: req.user?.uid || 'admin',
          updatedAt: new Date(),
        };

        if (existing.length > 0) {
          await db.update(policyPages).set(nextRow).where(eq(policyPages.slug, slug));
        } else {
          await db.insert(policyPages).values(nextRow);
        }

        await recordAuditLog({
          actorUid: req.user?.uid || 'admin',
          actorEmail: req.user?.email || '',
          actorRole: req.user?.role || 'super_admin',
          action: 'POLICY_PAGE_UPDATED',
          targetEntity: 'policy_pages',
          targetId: slug,
          details: JSON.stringify({ titleBn }),
        });

        res.json({ ok: true, policy: nextRow });
      } catch (error) {
        console.error('PUT /api/admin/policies/:slug error:', error);
        res.status(500).json({ error: 'নীতিমালা সংরক্ষণ করা যায়নি।' });
      }
    }
  );

  // ============================================================================
  // ADMIN: Cleanup Review Queue Decision (KEEP | TEST | DELETE)
  // Never auto-deletes — deletes only when owner explicitly chooses DELETE
  // ============================================================================
  app.post(
    '/api/admin/cleanup-review/:id/decide',
    requireAuth,
    requireAdminPermission('edit'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ error: 'অবৈধ আইটেম আইডি।' });
        }

        const decision = String(req.body?.decision || '').trim().toUpperCase();
        if (!['KEEP', 'TEST', 'DELETE'].includes(decision)) {
          return res.status(400).json({ error: 'অবৈধ সিদ্ধান্ত।' });
        }

        const existingRows = await db
          .select()
          .from(cleanupReviewItems)
          .where(eq(cleanupReviewItems.id, id))
          .limit(1);
        const item = existingRows[0];
        if (!item) {
          return res.status(404).json({ error: 'পর্যালোচনা আইটেম পাওয়া যায়নি।' });
        }
        if (item.status !== 'PENDING' && decision === 'DELETE') {
          return res.status(400).json({ error: 'এই আইটেমটিতে ইতোমধ্যে সিদ্ধান্ত নেওয়া হয়েছে।' });
        }

        let nextStatus: 'KEEP' | 'DELETED' = item.status === 'DELETED' ? 'DELETED' : 'KEEP';
        let nextTag = item.tag;
        let deletedEntity = false;

        if (decision === 'TEST') {
          nextTag = 'TEST';
          nextStatus = 'KEEP';
        } else if (decision === 'KEEP') {
          nextStatus = 'KEEP';
        } else if (decision === 'DELETE') {
          // Strict owner-initiated deletion only for the recorded entity
          if (item.entityType === 'order') {
            const ordId = Number(item.entityId);
            if (Number.isInteger(ordId) && ordId > 0) {
              const del = await db.delete(orders).where(eq(orders.id, ordId)).returning({ id: orders.id });
              deletedEntity = del.length > 0;
            }
          } else if (item.entityType === 'product') {
            const prodId = Number(item.entityId);
            if (Number.isInteger(prodId) && prodId > 0) {
              const del = await db
                .delete(resellerProducts)
                .where(eq(resellerProducts.id, prodId))
                .returning({ id: resellerProducts.id });
              deletedEntity = del.length > 0;
            }
          } else if (item.entityType === 'external_source') {
            const srcId = Number(item.entityId);
            if (Number.isInteger(srcId) && srcId > 0) {
              const del = await db
                .delete(externalSources)
                .where(eq(externalSources.id, srcId))
                .returning({ id: externalSources.id });
              deletedEntity = del.length > 0;
            }
          } else if (item.entityType === 'user') {
            // Never delete super_admin accounts via cleanup queue
            const uRows = await db
              .select({ uid: users.uid, role: users.role })
              .from(users)
              .where(eq(users.uid, item.entityId))
              .limit(1);
            if (uRows[0] && uRows[0].role === 'super_admin') {
              return res.status(400).json({ error: 'সুপার অ্যাডমিন অ্যাকাউন্ট এখান থেকে মুছে ফেলা যাবে না।' });
            }
            if (uRows[0]) {
              const del = await db
                .delete(users)
                .where(eq(users.uid, item.entityId))
                .returning({ uid: users.uid });
              deletedEntity = del.length > 0;
            }
          }
          nextStatus = 'DELETED';
        }

        const updated = await db
          .update(cleanupReviewItems)
          .set({
            status: nextStatus,
            tag: nextTag,
            decidedByUid: req.user?.uid || 'admin',
            decidedAt: new Date(),
          })
          .where(eq(cleanupReviewItems.id, id))
          .returning();

        await recordAuditLog({
          actorUid: req.user?.uid || 'admin',
          actorEmail: req.user?.email || '',
          actorRole: req.user?.role || 'super_admin',
          action: 'CLEANUP_REVIEW_DECISION',
          targetEntity: item.entityType,
          targetId: item.entityId,
          details: JSON.stringify({ reviewItemId: id, decision, deletedEntity, label: item.label }),
        });

        res.json({ ok: true, item: updated[0], deletedEntity });
      } catch (error) {
        console.error('POST /api/admin/cleanup-review/:id/decide error:', error);
        res.status(500).json({ error: 'সিদ্ধান্ত সংরক্ষণ করা যায়নি।' });
      }
    }
  );
}
