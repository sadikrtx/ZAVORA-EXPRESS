import { eq } from 'drizzle-orm';
import { db, createPool } from './index.ts';
import {
  users,
  plans,
  featureRegistry,
  stores,
  externalBrands,
  externalSources,
  marketplaceCatalogProducts,
  resellingPermissions,
  resellerProducts,
  orders,
  financialLedger,
  withdrawals,
  notifications,
  auditLogs,
  copyrightClaims,
  serviceCategories,
  serviceCatalog,
  serviceOrders,
  serviceOrderMessages,
  cartActivities,
  wishlistActivities,
  productCategories,
  productBrands,
  categoryRequests,
  dealers,
  purchaseOrders,
  purchaseReceivings,
  dealerPayments,
  dealerLedger,
  dealerDocuments,
  dealerReturns,
  dealerAuditLogs,
  suppliers,
  supplierPurchaseOrders,
  supplierPurchaseReceivings,
  supplierPayments,
  supplierLedger,
  supplierDocuments,
  supplierReturns,
  supplierAuditLogs,
  tenantDomains,
  courierIntegrations,
} from './schema.ts';
import { STUDIO_VISUALS } from '../utils/productVisuals.ts';
import { computeNormalizedProductHash, normalizeAppRole, isDemoLockedAccount } from '../utils/businessRules.ts';
import { hashPassword, isBannedDemoPassword, isPasswordHashed } from '../utils/password.ts';
import { ensureProductionBootstrap } from './productionBootstrap.ts';

async function ensurePrompt2SchemaColumns() {
  try {
    const pool = createPool();
    const check = await pool.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND ((table_name = 'users' AND column_name IN ('seller_mobile', 'reseller_mobile'))
          OR (table_name = 'stores' AND column_name = 'slug_edit_count')
          OR (table_name = 'reseller_products' AND column_name IN ('show_on_marketplace', 'resell_enabled', 'reseller_price_bdt', 'max_selling_price_bdt')))
    `);
    if ((check.rowCount || 0) >= 7) {
      return;
    }
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS district text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_application_status text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_application_date timestamp;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_store_name text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_district text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_address text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_mobile text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reseller_application_status text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reseller_application_date timestamp;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reseller_store_name text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reseller_district text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reseller_address text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS reseller_mobile text;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS district text;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS store_description text;
      ALTER TABLE stores ADD COLUMN IF NOT EXISTS slug_edit_count integer NOT NULL DEFAULT 0;
      ALTER TABLE reseller_products ADD COLUMN IF NOT EXISTS show_on_marketplace boolean NOT NULL DEFAULT false;
      ALTER TABLE reseller_products ADD COLUMN IF NOT EXISTS resell_enabled boolean NOT NULL DEFAULT false;
      ALTER TABLE reseller_products ADD COLUMN IF NOT EXISTS reseller_price_bdt integer;
      ALTER TABLE reseller_products ADD COLUMN IF NOT EXISTS max_selling_price_bdt integer;
    `);
  } catch (err) {
    console.warn('Idempotent schema migration warning:', err);
  }
}

async function normalizeExistingRolesAndSecurity() {
  try {
    const existingUsers = await db.select().from(users);
    for (const u of existingUsers) {
      const updates: Record<string, any> = {};
      const currentRole = String(u.role || '').trim();
      const canonical = normalizeAppRole(currentRole);

      if (!currentRole) {
        updates.role = 'customer';
      } else if (
        currentRole === 'RESELLER' ||
        currentRole === 'SELLER' ||
        currentRole === 'CUSTOMER' ||
        currentRole === 'SUPER_ADMIN' ||
        currentRole === 'ADMIN'
      ) {
        if (u.role !== canonical) {
          updates.role = canonical;
        }
      }

      if (u.passwordHash && isBannedDemoPassword(u.passwordHash)) {
        updates.passwordHash = null;
      }

      if (isDemoLockedAccount(u) && u.passwordHash) {
        updates.passwordHash = null;
      }

      if (Object.keys(updates).length > 0) {
        updates.updatedAt = new Date();
        await db.update(users).set(updates).where(eq(users.uid, u.uid));
      }
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();
    if (adminEmail && adminPassword && !isBannedDemoPassword(adminPassword)) {
      const existingAdmin = await db
        .select()
        .from(users)
        .where(eq(users.email, adminEmail))
        .limit(1);
      const hashed = isPasswordHashed(adminPassword) ? adminPassword : hashPassword(adminPassword);
      if (existingAdmin.length > 0) {
        await db
          .update(users)
          .set({
            role: 'admin',
            accountStatus: 'APPROVED',
            passwordHash: hashed,
            emailVerified: true,
            updatedAt: new Date(),
          })
          .where(eq(users.uid, existingAdmin[0].uid));
      } else {
        await db.insert(users).values({
          uid: `usr_admin_${Date.now()}`,
          email: adminEmail,
          passwordHash: hashed,
          fullName: 'Zavora Express Admin',
          phoneVerified: true,
          emailVerified: true,
          role: 'admin',
          accountStatus: 'APPROVED',
          planId: 'plan_vip',
          businessName: 'Zavora Express Operations',
        });
      }
    }
  } catch (err) {
    console.error('Role normalization & security scrub failed:', err);
  }
}

export async function ensureSeeded() {
  if (process.env.DATABASE_URL?.trim()) {
    await ensureProductionBootstrap();
    return;
  }
  try {
    await ensurePrompt2SchemaColumns();
    const existingPlans = await db.select().from(plans).limit(1);
    if (existingPlans.length > 0) {
      await ensureStaffAccountsSeeded();
      await normalizeExistingRolesAndSecurity();
      await ensureServicesHubSeeded();
      await ensureCategoriesAndBrandsSeeded();
      await ensureDealerManagementSeeded();
      await ensureSupplierManagementSeeded();
      await ensureCustomDomainsSeeded();
      await ensureBulkResellerOrdersSeeded();
      return;
    }

    console.log('Seeding KenaX Reseller Hub initial database records...');

    // 1. Seed Default Plans (Free, Starter, Pro, VIP)
    await db.insert(plans).values([
      {
        id: 'plan_free',
        nameEn: 'Free',
        nameBn: 'ফ্রি প্ল্যান',
        taglineEn: 'For new sellers testing their first independent store',
        taglineBn: 'নতুন উদ্যোক্তাদের প্রথম অনলাইন স্টোর শুরু করার জন্য',
        monthlyPriceBdt: 0,
        yearlyPriceBdt: 0,
        maxOwnProducts: 10,
        maxStores: 1,
        maxImportedProducts: 3,
        allowCustomDomain: false,
        allowMarketplaceAccess: true,
        allowBrandingCustomization: true,
        allowAnalytics: false,
        allowBulkActions: false,
        allowExports: false,
        allowApiAccess: false,
        allowAiAdvisor: false,
        commissionRatePercent: 8,
        isActive: true,
      },
      {
        id: 'plan_starter',
        nameEn: 'Starter',
        nameBn: 'স্টার্টার প্ল্যান',
        taglineEn: 'For growing resellers combining own inventory & verified brands',
        taglineBn: 'নিজস্ব পণ্য ও ভেরিফাইড ব্র্যান্ডের পণ্য একসাথে বিক্রির জন্য',
        monthlyPriceBdt: 990,
        yearlyPriceBdt: 9900,
        maxOwnProducts: 50,
        maxStores: 1,
        maxImportedProducts: 20,
        allowCustomDomain: false,
        allowMarketplaceAccess: true,
        allowBrandingCustomization: true,
        allowAnalytics: true,
        allowBulkActions: false,
        allowExports: true,
        allowApiAccess: false,
        allowAiAdvisor: true,
        commissionRatePercent: 5,
        isActive: true,
      },
      {
        id: 'plan_pro',
        nameEn: 'Pro',
        nameBn: 'প্রো প্ল্যান',
        taglineEn: 'For established D2C stores with custom domain & priority sourcing',
        taglineBn: 'কাস্টম ডোমেইন ও প্রাইভেট মার্কেটপ্লেস অগ্রাধিকারসহ পূর্ণাঙ্গ স্টোর',
        monthlyPriceBdt: 2490,
        yearlyPriceBdt: 24900,
        maxOwnProducts: 250,
        maxStores: 2,
        maxImportedProducts: 100,
        allowCustomDomain: true,
        allowMarketplaceAccess: true,
        allowBrandingCustomization: true,
        allowAnalytics: true,
        allowBulkActions: true,
        allowExports: true,
        allowApiAccess: true,
        allowAiAdvisor: true,
        commissionRatePercent: 3,
        isActive: true,
      },
      {
        id: 'plan_vip',
        nameEn: 'VIP Enterprise',
        nameBn: 'ভিআইপি এন্টারপ্রাইজ',
        taglineEn: 'Unlimited scale, VIP brand allocations & lowest commission',
        taglineBn: 'সর্বোচ্চ ক্যাটালগ সুবিধা, ভিআইপি ব্র্যান্ড অ্যাক্সেস ও সর্বনিম্ন কমিশন',
        monthlyPriceBdt: 5990,
        yearlyPriceBdt: 59900,
        maxOwnProducts: 2000,
        maxStores: 5,
        maxImportedProducts: 500,
        allowCustomDomain: true,
        allowMarketplaceAccess: true,
        allowBrandingCustomization: true,
        allowAnalytics: true,
        allowBulkActions: true,
        allowExports: true,
        allowApiAccess: true,
        allowAiAdvisor: true,
        commissionRatePercent: 2,
        isActive: true,
      },
    ]);

    // 2. Seed Central Feature Registry
    await db.insert(featureRegistry).values([
      {
        key: 'own_product_creation',
        nameEn: 'Reseller-Owned Product Creation (Type A)',
        nameBn: 'নিজস্ব পণ্য তৈরি ও ব্র্যান্ডিং (টাইপ A)',
        descriptionEn: 'Allow resellers to create private products with custom brand, SKU, and cost.',
        descriptionBn: 'রিসেলারদের নিজস্ব ব্র্যান্ড ও এসকেইউসহ পণ্য তৈরির অনুমতি।',
        globalEnabled: true,
        allowedPlans: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
        allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
        userOverrides: JSON.stringify({}),
      },
      {
        key: 'private_marketplace_access',
        nameEn: 'Private Reseller Marketplace Access (Type B)',
        nameBn: 'প্রাইভেট রিসেলার মার্কেটপ্লেস অ্যাক্সেস (টাইপ B)',
        descriptionEn: 'Access to discover external brand products and request reselling permissions.',
        descriptionBn: 'অনুমোদিত এক্সটার্নাল ব্র্যান্ডের পণ্য দেখা ও পারমিশন রিকোয়েস্ট করার সুবিধা।',
        globalEnabled: true,
        allowedPlans: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
        allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
        userOverrides: JSON.stringify({}),
      },
      {
        key: 'custom_domain_mapping',
        nameEn: 'Custom Domain Storefront Binding',
        nameBn: 'কাস্টম ডোমেইন সংযুক্তকরণ',
        descriptionEn: 'Bind an external domain (e.g. shop.mybrand.bd) to a reseller storefront.',
        descriptionBn: 'স্টোরফ্রন্টে নিজস্ব কাস্টম ডোমেইন যুক্ত করার সুবিধা।',
        globalEnabled: true,
        allowedPlans: JSON.stringify(['plan_pro', 'plan_vip']),
        allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
        userOverrides: JSON.stringify({}),
      },
      {
        key: 'advanced_profit_analytics',
        nameEn: 'Private Margin & Profit Analytics',
        nameBn: 'প্রাইভেট মুনাফা ও অ্যানালিটিক্স রিপোর্ট',
        descriptionEn: 'Detailed cost-to-margin breakdown across Type A and Type B products.',
        descriptionBn: 'নিজস্ব ও ইমপোর্টেড পণ্যের বিস্তারিত লাভ-ক্ষতির হিসাব।',
        globalEnabled: true,
        allowedPlans: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
        allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
        userOverrides: JSON.stringify({}),
      },
      {
        key: 'financial_withdrawals',
        nameEn: 'Wallet Payout & Withdrawal Requests',
        nameBn: 'ওয়ালেট উত্তোলন (Withdrawal) সুবিধা',
        descriptionEn: 'Enable resellers to request payouts via bKash, Nagad, or Bank transfer.',
        descriptionBn: 'বিকাশ, নগদ বা ব্যাংকের মাধ্যমে মুনাফা উত্তোলনের আবেদন।',
        globalEnabled: true,
        allowedPlans: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
        allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
        userOverrides: JSON.stringify({}),
      },
      {
        key: 'ai_strategic_advisor',
        nameEn: 'High-Thinking Strategic Merchandising Advisor',
        nameBn: 'এআই মার্চেন্ডাইজিং ও প্রাইসিং উপদেষ্টা',
        descriptionEn: 'Complex portfolio margin and catalog optimization powered by Gemini 4 Argon.',
        descriptionBn: 'স্টোরের মূল্য নির্ধারণ ও পণ্য নির্বাচন বিশ্লেষণ।',
        globalEnabled: true,
        allowedPlans: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
        allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
        userOverrides: JSON.stringify({}),
      },
    ]);

    // 3. Seed Users (No hardcoded demo passwords; demo store dashboard locked)
    await db.insert(users).values([
      {
        uid: 'usr_super_admin',
        email: 'sadikrtx3060@gmail.com',
        passwordHash: null,
        fullName: 'Sadik Rahman (Admin)',
        phone: '01711000001',
        phoneVerified: true,
        emailVerified: true,
        role: 'admin',
        accountStatus: 'APPROVED',
        planId: 'plan_vip',
        businessName: 'Zavora Express Operations',
        address: 'Gulshan-2, Dhaka 1212',
        walletBalanceBdt: 148500,
        pendingSettlementBdt: 12000,
      },
      {
        uid: 'usr_reseller_dhaka',
        email: 'reseller@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Tariqul Islam',
        phone: '01712889900',
        phoneVerified: true,
        emailVerified: true,
        role: 'reseller',
        accountStatus: 'APPROVED',
        planId: 'plan_pro',
        businessName: 'Dhaka Style Studio Ltd.',
        nidNumber: '1992269481002',
        address: 'House 14, Road 7, Dhanmondi, Dhaka',
        walletBalanceBdt: 34250,
        pendingSettlementBdt: 4800,
      },
      {
        uid: 'usr_reseller_nusrat',
        email: 'nusrat@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Nusrat Jahan',
        phone: '01819445566',
        phoneVerified: true,
        emailVerified: true,
        role: 'reseller',
        accountStatus: 'APPROVED',
        planId: 'plan_vip',
        businessName: 'Nusrat Tech & Lifestyle',
        nidNumber: '1995301928374',
        address: 'Banani Road 11, Dhaka',
        walletBalanceBdt: 68900,
        pendingSettlementBdt: 9200,
      },
      {
        uid: 'usr_reseller_pending',
        email: 'pending@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Rafiqul Hasan',
        phone: '01911223344',
        phoneVerified: false,
        emailVerified: true,
        role: 'customer',
        accountStatus: 'PENDING',
        planId: 'plan_free',
        businessName: 'Chattogram Heritage Mart',
        nidNumber: '1998445566778',
        address: 'Agrabad, Chattogram',
        walletBalanceBdt: 0,
        pendingSettlementBdt: 0,
      },
      {
        uid: 'usr_reseller_suspended',
        email: 'suspended@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Kamal Uddin',
        phone: '01611998877',
        phoneVerified: true,
        emailVerified: true,
        role: 'reseller',
        accountStatus: 'SUSPENDED',
        planId: 'plan_free',
        businessName: 'QuickFlip Deals BD',
        address: 'Mirpur-10, Dhaka',
        walletBalanceBdt: 1200,
        pendingSettlementBdt: 0,
      },
      {
        uid: 'usr_staff_admin',
        email: 'admin.ops@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Farhan Kabir (Administrator)',
        phone: '01711000002',
        phoneVerified: true,
        emailVerified: true,
        role: 'ADMINISTRATOR',
        accountStatus: 'APPROVED',
        planId: 'plan_vip',
        businessName: 'Zavora Platform Governance',
        customPermissionsJson: '[]',
        internalNotes: 'Operations Administrator with order & integration governance',
      },
      {
        uid: 'usr_staff_moderator',
        email: 'moderator@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Samia Akter (Moderator)',
        phone: '01711000003',
        phoneVerified: true,
        emailVerified: true,
        role: 'MODERATOR',
        accountStatus: 'APPROVED',
        planId: 'plan_vip',
        businessName: 'Zavora Catalog Trust & Safety',
        customPermissionsJson: '[]',
        internalNotes: 'Reviews reseller applications, product listings, and reselling permission requests',
      },
      {
        uid: 'usr_staff_finance',
        email: 'finance@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Mahmudul Bari (Finance Viewer)',
        phone: '01711000004',
        phoneVerified: true,
        emailVerified: true,
        role: 'FINANCE_VIEWER',
        accountStatus: 'APPROVED',
        planId: 'plan_vip',
        businessName: 'Zavora Treasury & Audit',
        customPermissionsJson: '[]',
        internalNotes: 'Authorized to view financial ledger, commissions, and export settlement reports',
      },
      {
        uid: 'usr_staff_auditor',
        email: 'auditor@kenaxhub.bd',
        passwordHash: null,
        fullName: 'Rashedul Alam (Read-Only Auditor)',
        phone: '01711000005',
        phoneVerified: true,
        emailVerified: true,
        role: 'READ_ONLY_AUDITOR',
        accountStatus: 'APPROVED',
        planId: 'plan_vip',
        businessName: 'Zavora Compliance Audit',
        customPermissionsJson: '[]',
        internalNotes: 'Strict read-only compliance observer across all modules',
      },
    ]);

    // 4. Seed Independent Branded Storefronts
    const insertedStores = await db
      .insert(stores)
      .values([
        {
          ownerUid: 'usr_reseller_dhaka',
          slug: 'dhaka-style-studio',
          name: 'Dhaka Style Studio',
          nameBn: 'ঢাকা স্টাইল স্টুডিও',
          tagline: 'Handcrafted Heritage Apparel & Curated Leather Goods',
          taglineBn: 'নিজস্ব ডিজাইনের ঐতিহ্যবাহী পোশাক এবং অনুমোদিত প্রিমিয়াম চামড়াজাত পণ্য',
          primaryColor: '#1E1B4B',
          accentColor: '#4F46E5',
          templateId: 'fashion_minimal',
          homepageLayout: 'split_hero_grid',
          categoriesJson: JSON.stringify(['Apparel', 'Saree & Ethnic', 'Leather Goods', 'Accessories']),
          contactEmail: 'hello@dhakastylestudio.bd',
          contactPhone: '+880 1712-889900',
          whatsappNumber: '+8801712889900',
          storeAddress: 'House 14, Road 7, Dhanmondi, Dhaka-1205',
          customDomain: 'shop.dhakastylestudio.bd',
          domainVerified: true,
          deliveryInsideDhakaBdt: 70,
          deliveryOutsideDhakaBdt: 130,
          freeDeliveryMinBdt: 3500,
          codEnabled: true,
          bkashMerchant: '01712889900',
          nagadMerchant: '01712889900',
          landingPageConfigJson: JSON.stringify({
            seoTitle: 'Dhaka Style Studio — Artisanal Fashion & Curated Goods',
            seoDescription: 'Shop bespoke handloom Panjabis, Jamdani sarees, and verified KenaX leather goods.',
          }),
          status: 'PUBLISHED',
          publicDiscoveryEnabled: true,
        },
        {
          ownerUid: 'usr_reseller_nusrat',
          slug: 'nusrat-tech-haven',
          name: 'Nusrat Tech & Lifestyle',
          nameBn: 'নুসরাত টেক অ্যান্ড লাইফস্টাইল',
          tagline: 'Precision Audio, Smart Timepieces & Modern Living',
          taglineBn: 'প্রিমিয়াম অডিও গিয়ার, স্মার্টওয়াচ এবং আধুনিক লাইফস্টাইল কালেকশন',
          primaryColor: '#0F172A',
          accentColor: '#4338CA',
          templateId: 'tech_grid',
          homepageLayout: 'split_hero_grid',
          categoriesJson: JSON.stringify(['Electronics', 'Watches', 'Home & Living', 'Skincare']),
          contactEmail: 'care@nusrattech.bd',
          contactPhone: '+880 1819-445566',
          whatsappNumber: '+8801819445566',
          storeAddress: 'Block E, Road 11, Banani, Dhaka-1213',
          customDomain: 'store.nusratlifestyle.com',
          domainVerified: true,
          deliveryInsideDhakaBdt: 60,
          deliveryOutsideDhakaBdt: 120,
          freeDeliveryMinBdt: 4000,
          codEnabled: true,
          bkashMerchant: '01819445566',
          nagadMerchant: '01819445566',
          landingPageConfigJson: JSON.stringify({
            seoTitle: 'Nusrat Tech & Lifestyle — Verified Gadgets & Home Goods',
            seoDescription: 'Official reseller store for premium audio, watches, and handcrafted ceramics.',
          }),
          status: 'PUBLISHED',
          publicDiscoveryEnabled: true,
        },
      ])
      .returning();

    const dhakaStoreId = insertedStores[0].id;
    const nusratStoreId = insertedStores[1].id;

    // 5. Seed External Brands (KenaX BD & Partner Websites)
    const insertedBrands = await db
      .insert(externalBrands)
      .values([
        {
          slug: 'kenax-bd-official',
          name: 'KenaX BD Official',
          officialWebsite: 'https://kenax.com.bd',
          verificationStatus: 'VERIFIED',
          connectionStatus: 'CONNECTED',
          marketplaceVisibility: 'PRIVATE_RESELLERS',
          permittedPlansJson: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
          approvalPolicy: 'MANUAL_ADMIN_APPROVAL',
          minMarginPercent: 18,
          brandPolicyNotes: 'Official KenaX BD master catalog. Resellers must maintain minimum retail price (MAP).',
        },
        {
          slug: 'apex-leather-guild',
          name: 'Apex Leather Guild BD',
          officialWebsite: 'https://apexguild-partner.com.bd',
          verificationStatus: 'VERIFIED',
          connectionStatus: 'CONNECTED',
          marketplaceVisibility: 'PRIVATE_RESELLERS',
          permittedPlansJson: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
          approvalPolicy: 'AUTO_FOR_PRO_VIP',
          minMarginPercent: 20,
          brandPolicyNotes: 'Export-grade full-grain leather bags and footwear. Auto-approved for Pro & VIP resellers.',
        },
        {
          slug: 'bengal-artisan-craft',
          name: 'Bengal Artisan Craft',
          officialWebsite: 'https://bengalartisan.org.bd',
          verificationStatus: 'VERIFIED',
          connectionStatus: 'CONNECTED',
          marketplaceVisibility: 'PRIVATE_RESELLERS',
          permittedPlansJson: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
          approvalPolicy: 'MANUAL_ADMIN_APPROVAL',
          minMarginPercent: 22,
          brandPolicyNotes: 'Handcrafted ceramic tableware and heritage textiles.',
        },
        {
          slug: 'novagadget-global',
          name: 'NovaGadget Global Feed',
          officialWebsite: 'https://novagadget-distribute.example.com',
          verificationStatus: 'PENDING_VERIFICATION',
          connectionStatus: 'UNCONFIGURED',
          marketplaceVisibility: 'HIDDEN',
          permittedPlansJson: JSON.stringify(['plan_pro', 'plan_vip']),
          approvalPolicy: 'STRICT_REVIEW',
          minMarginPercent: 15,
          brandPolicyNotes: 'Pending API credential verification from external supplier.',
        },
      ])
      .returning();

    const kenaxBrandId = insertedBrands[0].id;
    const apexBrandId = insertedBrands[1].id;
    const artisanBrandId = insertedBrands[2].id;
    const novaBrandId = insertedBrands[3].id;

    // 6. Seed External Product Sources & Integrations (including one with missing credentials for honest error reporting)
    const insertedSources = await db
      .insert(externalSources)
      .values([
        {
          brandId: kenaxBrandId,
          displayName: 'KenaX BD REST Catalog API v2',
          baseUrl: 'https://api.kenax.com.bd/v2/catalog/feed',
          integrationType: 'AUTHENTICATED_API',
          authMethod: 'BEARER_TOKEN',
          hasConfiguredSecret: true,
          secretKeyMasked: 'knx_live_••••••••••••••••89f2',
          syncSchedule: 'EVERY_6_HOURS',
          pricingRuleType: 'FIXED_RESELLER_DISCOUNT',
          pricingRuleValue: 22,
          stockSyncEnabled: true,
          resellerEligibility: 'APPROVED_RESELLERS',
          verificationStatus: 'VERIFIED',
          lastSyncAt: new Date(Date.now() - 1000 * 60 * 42),
          lastSyncStatus: 'SUCCESS',
          lastErrorLog: null,
        },
        {
          brandId: apexBrandId,
          displayName: 'Apex Leather Scheduled XML/JSON Feed',
          baseUrl: 'https://apexguild-partner.com.bd/feeds/reseller-inventory.json',
          integrationType: 'SCHEDULED_FEED',
          authMethod: 'HMAC_SIGNATURE',
          hasConfiguredSecret: true,
          secretKeyMasked: 'apx_hmac_••••••••••••••••31a0',
          syncSchedule: 'DAILY_MIDNIGHT',
          pricingRuleType: 'FIXED_RESELLER_DISCOUNT',
          pricingRuleValue: 25,
          stockSyncEnabled: true,
          resellerEligibility: 'STARTER_PRO_VIP',
          verificationStatus: 'VERIFIED',
          lastSyncAt: new Date(Date.now() - 1000 * 60 * 180),
          lastSyncStatus: 'SUCCESS',
          lastErrorLog: null,
        },
        {
          brandId: artisanBrandId,
          displayName: 'Bengal Artisan Verified CSV Batch Importer',
          baseUrl: 'https://bengalartisan.org.bd/exports/verified-reseller-batch.csv',
          integrationType: 'SECURE_CSV',
          authMethod: 'NONE_CSV',
          hasConfiguredSecret: true,
          secretKeyMasked: 'CSV_CHECKSUM_SHA256_VERIFIED',
          syncSchedule: 'MANUAL_ONLY',
          pricingRuleType: 'FIXED_RESELLER_DISCOUNT',
          pricingRuleValue: 24,
          stockSyncEnabled: true,
          resellerEligibility: 'APPROVED_RESELLERS',
          verificationStatus: 'VERIFIED',
          lastSyncAt: new Date(Date.now() - 1000 * 60 * 320),
          lastSyncStatus: 'SUCCESS',
          lastErrorLog: null,
        },
        {
          brandId: novaBrandId,
          displayName: 'NovaGadget Webhook & REST Endpoint (Unconfigured)',
          baseUrl: 'https://novagadget-distribute.example.com/api/v1/products',
          integrationType: 'WEBHOOK',
          authMethod: 'BEARER_TOKEN',
          hasConfiguredSecret: false,
          secretKeyMasked: null,
          syncSchedule: 'MANUAL_ONLY',
          pricingRuleType: 'FIXED_RESELLER_DISCOUNT',
          pricingRuleValue: 15,
          stockSyncEnabled: false,
          resellerEligibility: 'VIP_ONLY',
          verificationStatus: 'PENDING_VERIFICATION',
          lastSyncAt: new Date(Date.now() - 1000 * 60 * 90),
          lastSyncStatus: 'FAILED_MISSING_CREDENTIALS',
          lastErrorLog:
            'SYNC_ABORTED [ERR_MISSING_AUTH_SECRET]: No Bearer token or webhook secret is configured for NovaGadget Webhook & REST Endpoint. Configure valid supplier credentials in backend vault or use Authorized Secure CSV Import.',
        },
      ])
      .returning();

    const kenaxSourceId = insertedSources[0].id;
    const apexSourceId = insertedSources[1].id;
    const artisanSourceId = insertedSources[2].id;

    // 7. Seed Private Marketplace Catalog Products (TYPE B — External Sourced)
    const insertedMarketplaceProducts = await db
      .insert(marketplaceCatalogProducts)
      .values([
        {
          externalProductId: 'KNX-EXT-1001',
          brandId: kenaxBrandId,
          sourceId: kenaxSourceId,
          title: 'KenaX Pro Studio Wireless ANC Headphones',
          titleBn: 'জাভোরা প্রো স্টুডিও ওয়্যারলেস এএনসি হেডফোন',
          brandName: 'KenaX BD Official',
          category: 'Electronics',
          description:
            '45dB hybrid active noise cancellation, 40mm titanium-coated drivers, 50-hour battery life, and dual-device multipoint Bluetooth 5.4.',
          imageUrl: STUDIO_VISUALS.wirelessHeadphones,
          sku: 'KNX-ANC-PRO1',
          variantsJson: JSON.stringify(['Matte Obsidian', 'Brushed Silver']),
          wholesaleCostBdt: 3600,
          suggestedRetailPriceBdt: 4850,
          minResellerPriceBdt: 4400,
          stockQuantity: 64,
          sourceVerified: true,
          eligiblePlansJson: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
          publicationStatus: 'ACTIVE',
          normalizedHash: computeNormalizedProductHash(
            'KenaX Pro Studio Wireless ANC Headphones',
            'KNX-ANC-PRO1',
            'KenaX BD Official'
          ),
        },
        {
          externalProductId: 'APX-EXT-2001',
          brandId: apexBrandId,
          sourceId: apexSourceId,
          title: 'Apex Heritage Full-Grain Cognac Leather Briefcase',
          titleBn: 'অ্যাপেক্স হেরিটেজ ফুল-গ্রেইন কগন্যাক লেদার ব্রিফকেস',
          brandName: 'Apex Leather Guild BD',
          category: 'Leather Goods',
          description:
            'Vegetable-tanned Bangladeshi full-grain cowhide messenger briefcase with padded 16-inch laptop compartment and solid brass buckles.',
          imageUrl: STUDIO_VISUALS.leatherMessengerBag,
          sku: 'APX-BAG-201',
          variantsJson: JSON.stringify(['Cognac Tan', 'Espresso Brown']),
          wholesaleCostBdt: 4200,
          suggestedRetailPriceBdt: 5800,
          minResellerPriceBdt: 5200,
          stockQuantity: 38,
          sourceVerified: true,
          eligiblePlansJson: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
          publicationStatus: 'ACTIVE',
          normalizedHash: computeNormalizedProductHash(
            'Apex Heritage Full-Grain Cognac Leather Briefcase',
            'APX-BAG-201',
            'Apex Leather Guild BD'
          ),
        },
        {
          externalProductId: 'KNX-EXT-1002',
          brandId: kenaxBrandId,
          sourceId: kenaxSourceId,
          title: 'KenaX Sapphire Titanium Chronograph Watch',
          titleBn: 'জাভোরা স্যাফায়ার টাইটানিয়াম ক্রনোগ্রাফ ওয়াচ',
          brandName: 'KenaX BD Official',
          category: 'Watches',
          description:
            'Scratch-resistant sapphire crystal glass, brushed grade-2 titanium casing, Japanese quartz chronograph movement, 5ATM water resistance.',
          imageUrl: STUDIO_VISUALS.smartChronographWatch,
          sku: 'KNX-WCH-502',
          variantsJson: JSON.stringify(['Midnight Blue Dial', 'Stealth Black Dial']),
          wholesaleCostBdt: 5100,
          suggestedRetailPriceBdt: 6900,
          minResellerPriceBdt: 6200,
          stockQuantity: 29,
          sourceVerified: true,
          eligiblePlansJson: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
          publicationStatus: 'ACTIVE',
          normalizedHash: computeNormalizedProductHash(
            'KenaX Sapphire Titanium Chronograph Watch',
            'KNX-WCH-502',
            'KenaX BD Official'
          ),
        },
        {
          externalProductId: 'BAC-EXT-3001',
          brandId: artisanBrandId,
          sourceId: artisanSourceId,
          title: 'Bengal Artisan Matte Stoneware Ceramic Tea Set (5-Piece)',
          titleBn: 'বেঙ্গল আর্টিজান ম্যাট স্টোনওয়্যার সিরামিক টি-সেট (৫ পিস)',
          brandName: 'Bengal Artisan Craft',
          category: 'Home & Living',
          description:
            'Kiln-fired lead-free stoneware teapot with bamboo-carved knob, four matching cups, and seasoned natural oak serving tray.',
          imageUrl: STUDIO_VISUALS.ceramicTeaSet,
          sku: 'BAC-TEA-301',
          variantsJson: JSON.stringify(['Warm Travertine Cream', 'Speckled Sage']),
          wholesaleCostBdt: 2100,
          suggestedRetailPriceBdt: 2950,
          minResellerPriceBdt: 2650,
          stockQuantity: 45,
          sourceVerified: true,
          eligiblePlansJson: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
          publicationStatus: 'ACTIVE',
          normalizedHash: computeNormalizedProductHash(
            'Bengal Artisan Matte Stoneware Ceramic Tea Set (5-Piece)',
            'BAC-TEA-301',
            'Bengal Artisan Craft'
          ),
        },
        {
          externalProductId: 'KNX-EXT-1003',
          brandId: kenaxBrandId,
          sourceId: kenaxSourceId,
          title: 'KenaX Lab Botanical 10% Niacinamide Radiance Serum',
          titleBn: 'জাভোরা ল্যাব বোটানিক্যাল ১০% নিয়াসিনামাইড সিরাম',
          brandName: 'KenaX BD Official',
          category: 'Skincare',
          description:
            'Dermatologist-formulated 10% Niacinamide + 1% Zinc PCA serum in UV-protective amber glass dropper bottle.',
          imageUrl: STUDIO_VISUALS.amberSkincareSerum,
          sku: 'KNX-SRM-108',
          variantsJson: JSON.stringify(['50ml Dropper Bottle']),
          wholesaleCostBdt: 780,
          suggestedRetailPriceBdt: 1150,
          minResellerPriceBdt: 990,
          stockQuantity: 120,
          sourceVerified: true,
          eligiblePlansJson: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
          publicationStatus: 'ACTIVE',
          normalizedHash: computeNormalizedProductHash(
            'KenaX Lab Botanical 10% Niacinamide Radiance Serum',
            'KNX-SRM-108',
            'KenaX BD Official'
          ),
        },
        {
          externalProductId: 'APX-EXT-2002',
          brandId: apexBrandId,
          sourceId: apexSourceId,
          title: 'Apex Urban Craft Hand-Stitched Leather Sneaker',
          titleBn: 'অ্যাপেক্স আরবান ক্রাফট হ্যান্ড-স্টিচড লেদার স্নিকার্স',
          brandName: 'Apex Leather Guild BD',
          category: 'Apparel',
          description:
            'Full-grain navy calfskin upper with vulcanized natural rubber cupsole and memory-foam orthopedic footbed.',
          imageUrl: STUDIO_VISUALS.oxfordSneaker,
          sku: 'APX-SNK-404',
          variantsJson: JSON.stringify(['EU 40', 'EU 41', 'EU 42', 'EU 43']),
          wholesaleCostBdt: 2650,
          suggestedRetailPriceBdt: 3650,
          minResellerPriceBdt: 3300,
          stockQuantity: 52,
          sourceVerified: true,
          eligiblePlansJson: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
          publicationStatus: 'ACTIVE',
          normalizedHash: computeNormalizedProductHash(
            'Apex Urban Craft Hand-Stitched Leather Sneaker',
            'APX-SNK-404',
            'Apex Leather Guild BD'
          ),
        },
      ])
      .returning();

    const mpHeadphones = insertedMarketplaceProducts[0];
    const mpLeatherBag = insertedMarketplaceProducts[1];
    const mpWatch = insertedMarketplaceProducts[2];
    const mpTeaSet = insertedMarketplaceProducts[3];
    const mpSerum = insertedMarketplaceProducts[4];

    // 8. Seed Reselling Permission Requests (covering Approved, Request Pending, Denied)
    const insertedPermissions = await db
      .insert(resellingPermissions)
      .values([
        {
          resellerUid: 'usr_reseller_dhaka',
          resellerName: 'Tariqul Islam (Dhaka Style Studio)',
          resellerEmail: 'reseller@kenaxhub.bd',
          marketplaceProductId: mpLeatherBag.id,
          brandId: apexBrandId,
          status: 'APPROVED',
          requestNote: 'We have a strong executive clientele in Dhanmondi looking for full-grain leather briefcases.',
          adminReviewNote: 'Approved for Dhaka Style Studio under Pro Plan MAP compliance.',
          reviewedByUid: 'usr_super_admin',
          reviewedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
        },
        {
          resellerUid: 'usr_reseller_dhaka',
          resellerName: 'Tariqul Islam (Dhaka Style Studio)',
          resellerEmail: 'reseller@kenaxhub.bd',
          marketplaceProductId: mpWatch.id,
          brandId: kenaxBrandId,
          status: 'APPROVED',
          requestNote: 'Would like to feature the KenaX Sapphire Chronograph in our groom & executive accessories collection.',
          adminReviewNote: 'Verified store quality. Approved for reselling.',
          reviewedByUid: 'usr_super_admin',
          reviewedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
        },
        {
          resellerUid: 'usr_reseller_dhaka',
          resellerName: 'Tariqul Islam (Dhaka Style Studio)',
          resellerEmail: 'reseller@kenaxhub.bd',
          marketplaceProductId: mpTeaSet.id,
          brandId: artisanBrandId,
          status: 'REQUEST_PENDING',
          requestNote: 'Expanding into artisanal lifestyle gifting for festive season.',
          adminReviewNote: null,
        },
        {
          resellerUid: 'usr_reseller_nusrat',
          resellerName: 'Nusrat Jahan (Nusrat Tech & Lifestyle)',
          resellerEmail: 'nusrat@kenaxhub.bd',
          marketplaceProductId: mpHeadphones.id,
          brandId: kenaxBrandId,
          status: 'APPROVED',
          requestNote: 'Flagship audio item for Nusrat Tech & Lifestyle.',
          adminReviewNote: 'VIP Reseller approved.',
          reviewedByUid: 'usr_super_admin',
          reviewedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
        },
        {
          resellerUid: 'usr_reseller_nusrat',
          resellerName: 'Nusrat Jahan (Nusrat Tech & Lifestyle)',
          resellerEmail: 'nusrat@kenaxhub.bd',
          marketplaceProductId: mpSerum.id,
          brandId: kenaxBrandId,
          status: 'REQUEST_PENDING',
          requestNote: 'Requesting allocation of 50 units for our lifestyle skincare vertical.',
          adminReviewNote: null,
        },
      ])
      .returning();

    const dhakaBagPermId = insertedPermissions[0].id;
    const dhakaWatchPermId = insertedPermissions[1].id;
    const nusratHeadphonePermId = insertedPermissions[3].id;

    // 9. Seed Reseller Store Products (Both TYPE A: RESELLER_OWNED and TYPE B: MARKETPLACE_IMPORTED)
    const insertedResellerProducts = await db
      .insert(resellerProducts)
      .values([
        // Dhaka Style Studio — TYPE A (Reseller-Owned Product #1)
        {
          storeId: dhakaStoreId,
          ownerUid: 'usr_reseller_dhaka',
          ownershipType: 'RESELLER_OWNED',
          marketplaceProductId: null,
          permissionId: null,
          originalBrandName: null,
          title: 'Royal Indigo Zari Handloom Silk Panjabi',
          titleBn: 'রয়েল ইন্ডিগো জরি হ্যান্ডলুম সিল্ক পাঞ্জাবি',
          brandName: 'Dhaka Style Studio',
          category: 'Apparel',
          description:
            'Designed and woven exclusively in our Dhaka atelier using 100% pure Rajshahi mulberry silk with intricate golden Zari collar embroidery.',
          imageUrl: STUDIO_VISUALS.panjabiRoyalNavy,
          sku: 'DSS-OWN-PNJ01',
          variantsJson: JSON.stringify(['M (40)', 'L (42)', 'XL (44)']),
          privatePurchaseCostBdt: 1950,
          sellingPriceBdt: 3450,
          compareAtPriceBdt: 3900,
          stockQuantity: 28,
          shippingDetails: 'Inside Dhaka 48h Express (৳70), Outside Dhaka 3-4 days (৳130)',
          returnPolicy: '7-day size exchange or replacement on unused garments with tags intact.',
          publicationStatus: 'PUBLISHED',
          seoTitle: 'Royal Indigo Zari Silk Panjabi — Dhaka Style Studio',
          seoDescription: 'Exclusive handloom Rajshahi silk Panjabi by Dhaka Style Studio.',
        },
        // Dhaka Style Studio — TYPE A (Reseller-Owned Product #2)
        {
          storeId: dhakaStoreId,
          ownerUid: 'usr_reseller_dhaka',
          ownershipType: 'RESELLER_OWNED',
          marketplaceProductId: null,
          permissionId: null,
          originalBrandName: null,
          title: 'Dhakai Muslin Royal Plum Jamdani Saree',
          titleBn: 'ঢাকাই মসলিন রয়েল প্লাম জামদানি শাড়ি',
          brandName: 'Dhaka Style Studio',
          category: 'Saree & Ethnic',
          description:
            'Authentic 84-count handwoven Sonargaon Jamdani saree featuring geometric gold and copper zari motifs woven by master artisans.',
          imageUrl: STUDIO_VISUALS.jamdaniSaree,
          sku: 'DSS-OWN-JMD02',
          variantsJson: JSON.stringify(['Standard 12 Haat with Blouse Piece']),
          privatePurchaseCostBdt: 5800,
          sellingPriceBdt: 8900,
          compareAtPriceBdt: 9800,
          stockQuantity: 12,
          shippingDetails: 'Complimentary insured box delivery nationwide.',
          returnPolicy: '7-day verification & replacement guarantee.',
          publicationStatus: 'PUBLISHED',
          seoTitle: 'Dhakai Muslin Jamdani Saree — Dhaka Style Studio',
          seoDescription: 'Handwoven Sonargaon Jamdani saree by Dhaka Style Studio.',
        },
        // Dhaka Style Studio — TYPE B (Permitted Marketplace Listing #1 from Apex Leather Guild BD)
        {
          storeId: dhakaStoreId,
          ownerUid: 'usr_reseller_dhaka',
          ownershipType: 'MARKETPLACE_IMPORTED',
          marketplaceProductId: mpLeatherBag.id,
          permissionId: dhakaBagPermId,
          originalBrandName: 'Apex Leather Guild BD',
          title: 'Apex Heritage Full-Grain Cognac Leather Briefcase',
          titleBn: 'অ্যাপেক্স হেরিটেজ ফুল-গ্রেইন কগন্যাক লেদার ব্রিফকেস',
          brandName: 'Apex Leather Guild BD',
          category: 'Leather Goods',
          description:
            'Authorized reseller listing of Apex Leather Guild full-grain vegetable-tanned executive briefcase with solid brass hardware.',
          imageUrl: STUDIO_VISUALS.leatherMessengerBag,
          sku: 'APX-BAG-201',
          variantsJson: JSON.stringify(['Cognac Tan', 'Espresso Brown']),
          privatePurchaseCostBdt: 4200,
          sellingPriceBdt: 5800,
          compareAtPriceBdt: 6200,
          stockQuantity: 38,
          shippingDetails: 'Fulfilled via Apex Leather Guild Verified Hub (2-3 business days).',
          returnPolicy: '1-year official leather warranty + 7-day return.',
          publicationStatus: 'PUBLISHED',
          seoTitle: 'Apex Heritage Full-Grain Leather Briefcase | Dhaka Style Studio',
          seoDescription: 'Official authorized Apex Leather Guild briefcase at Dhaka Style Studio.',
        },
        // Dhaka Style Studio — TYPE B (Permitted Marketplace Listing #2 from KenaX BD Official)
        {
          storeId: dhakaStoreId,
          ownerUid: 'usr_reseller_dhaka',
          ownershipType: 'MARKETPLACE_IMPORTED',
          marketplaceProductId: mpWatch.id,
          permissionId: dhakaWatchPermId,
          originalBrandName: 'KenaX BD Official',
          title: 'KenaX Sapphire Titanium Chronograph Watch',
          titleBn: 'জাভোরা স্যাফায়ার টাইটানিয়াম ক্রনোগ্রাফ ওয়াচ',
          brandName: 'KenaX BD Official',
          category: 'Accessories',
          description:
            'Authorized KenaX BD timepiece with scratch-resistant sapphire crystal and Japanese quartz chronograph movement.',
          imageUrl: STUDIO_VISUALS.smartChronographWatch,
          sku: 'KNX-WCH-502',
          variantsJson: JSON.stringify(['Midnight Blue Dial', 'Stealth Black Dial']),
          privatePurchaseCostBdt: 5100,
          sellingPriceBdt: 6900,
          compareAtPriceBdt: 7500,
          stockQuantity: 29,
          shippingDetails: 'Direct insured courier delivery in 48 hours.',
          returnPolicy: 'Official 12-month KenaX BD movement warranty.',
          publicationStatus: 'PUBLISHED',
          seoTitle: 'KenaX Sapphire Titanium Chronograph | Dhaka Style Studio',
          seoDescription: 'Authorized KenaX BD Chronograph watch.',
        },
        // Nusrat Tech & Lifestyle — TYPE A (Reseller-Owned Product)
        {
          storeId: nusratStoreId,
          ownerUid: 'usr_reseller_nusrat',
          ownershipType: 'RESELLER_OWNED',
          marketplaceProductId: null,
          permissionId: null,
          originalBrandName: null,
          title: 'Nusrat Atelier Hand-Poured Ceramic Matcha & Tea Vessel',
          titleBn: 'নুসরাত অ্যাটেলিয়ার হ্যান্ড-মেইড সিরামিক টি সেট',
          brandName: 'Nusrat Atelier',
          category: 'Home & Living',
          description:
            'Designed in-house by Nusrat Atelier for minimalist desks and modern tea rituals.',
          imageUrl: STUDIO_VISUALS.ceramicTeaSet,
          sku: 'NTL-OWN-CER01',
          variantsJson: JSON.stringify(['Sandstone Matte']),
          privatePurchaseCostBdt: 1650,
          sellingPriceBdt: 2850,
          compareAtPriceBdt: 3200,
          stockQuantity: 19,
          shippingDetails: 'Shock-proof fragile packaging inside & outside Dhaka.',
          returnPolicy: 'Instant replacement if damaged in transit.',
          publicationStatus: 'PUBLISHED',
        },
        // Nusrat Tech & Lifestyle — TYPE B (Permitted Marketplace Listing from KenaX BD)
        {
          storeId: nusratStoreId,
          ownerUid: 'usr_reseller_nusrat',
          ownershipType: 'MARKETPLACE_IMPORTED',
          marketplaceProductId: mpHeadphones.id,
          permissionId: nusratHeadphonePermId,
          originalBrandName: 'KenaX BD Official',
          title: 'KenaX Pro Studio Wireless ANC Headphones',
          titleBn: 'জাভোরা প্রো স্টুডিও ওয়্যারলেস এএনসি হেডফোন',
          brandName: 'KenaX BD Official',
          category: 'Electronics',
          description:
            'Official KenaX BD 45dB Hybrid Active Noise Canceling wireless headphones.',
          imageUrl: STUDIO_VISUALS.wirelessHeadphones,
          sku: 'KNX-ANC-PRO1',
          variantsJson: JSON.stringify(['Matte Obsidian', 'Brushed Silver']),
          privatePurchaseCostBdt: 3600,
          sellingPriceBdt: 4850,
          compareAtPriceBdt: 5200,
          stockQuantity: 64,
          shippingDetails: 'Express 24h Dhaka delivery.',
          returnPolicy: '1-year official KenaX BD warranty.',
          publicationStatus: 'PUBLISHED',
        },
      ])
      .returning();

    // 10. Seed Initial Orders & Financial Ledger for Dhaka Style Studio
    const prodPanjabi = insertedResellerProducts[0];
    const prodBriefcase = insertedResellerProducts[2];

    const insertedOrders = await db
      .insert(orders)
      .values([
        {
          orderNumber: 'KXH-2026-1041',
          storeId: dhakaStoreId,
          resellerUid: 'usr_reseller_dhaka',
          customerName: 'Mahmudul Hasan',
          customerPhone: '01711334455',
          customerEmail: 'mahmudul@example.com',
          shippingAddress: 'Apartment 4B, Road 27, Banani, Dhaka',
          cityZone: 'INSIDE_DHAKA',
          postalCode: '1213',
          itemsSnapshotJson: JSON.stringify([
            {
              productId: prodPanjabi.id,
              title: prodPanjabi.title,
              sku: prodPanjabi.sku,
              variant: 'L (42)',
              ownershipType: 'RESELLER_OWNED',
              sourceBrand: 'Dhaka Style Studio',
              quantity: 1,
              unitSellingPriceBdt: 3450,
              unitCostBdt: 1950,
              lineProfitBdt: 1500,
              fulfillmentSource: 'RESELLER_SELF_FULFILLMENT',
            },
            {
              productId: prodBriefcase.id,
              title: prodBriefcase.title,
              sku: prodBriefcase.sku,
              variant: 'Cognac Tan',
              ownershipType: 'MARKETPLACE_IMPORTED',
              sourceBrand: 'Apex Leather Guild BD',
              quantity: 1,
              unitSellingPriceBdt: 5800,
              unitCostBdt: 4200,
              lineProfitBdt: 1600,
              fulfillmentSource: 'EXTERNAL_BRAND:Apex Leather Guild BD',
            },
          ]),
          subtotalBdt: 9250,
          shippingChargeBdt: 0,
          discountBdt: 0,
          totalAmountBdt: 9250,
          totalResellerProfitBdt: 2822,
          platformCommissionBdt: 278,
          paymentMethod: 'COD',
          paymentStatus: 'PAID',
          orderStatus: 'DELIVERED',
          fulfillmentRecordsJson: JSON.stringify([
            {
              source: 'RESELLER_SELF_FULFILLMENT',
              status: 'DELIVERED',
              itemSkus: ['DSS-OWN-PNJ01'],
            },
            {
              source: 'EXTERNAL_BRAND:Apex Leather Guild BD',
              status: 'DELIVERED',
              itemSkus: ['APX-BAG-201'],
            },
          ]),
          timelineJson: JSON.stringify([
            { status: 'PLACED', timestamp: new Date(Date.now() - 86400000 * 3).toISOString(), note: 'Order placed on Dhaka Style Studio storefront' },
            { status: 'CONFIRMED', timestamp: new Date(Date.now() - 86400000 * 2.5).toISOString(), note: 'Verified phone with customer' },
            { status: 'DELIVERED', timestamp: new Date(Date.now() - 86400000 * 1).toISOString(), note: 'Delivered & COD settled to ledger' },
          ]),
        },
        {
          orderNumber: 'KXH-2026-1042',
          storeId: dhakaStoreId,
          resellerUid: 'usr_reseller_dhaka',
          customerName: 'Farhana Yeasmin',
          customerPhone: '01815667788',
          customerEmail: 'farhana.y@example.com',
          shippingAddress: 'House 8, Uttara Sector 7, Dhaka',
          cityZone: 'INSIDE_DHAKA',
          postalCode: '1230',
          itemsSnapshotJson: JSON.stringify([
            {
              productId: insertedResellerProducts[1].id,
              title: insertedResellerProducts[1].title,
              sku: insertedResellerProducts[1].sku,
              variant: 'Standard 12 Haat',
              ownershipType: 'RESELLER_OWNED',
              sourceBrand: 'Dhaka Style Studio',
              quantity: 1,
              unitSellingPriceBdt: 8900,
              unitCostBdt: 5800,
              lineProfitBdt: 3100,
              fulfillmentSource: 'RESELLER_SELF_FULFILLMENT',
            },
          ]),
          subtotalBdt: 8900,
          shippingChargeBdt: 0,
          discountBdt: 0,
          totalAmountBdt: 8900,
          totalResellerProfitBdt: 2833,
          platformCommissionBdt: 267,
          paymentMethod: 'BKASH',
          paymentStatus: 'PAID',
          orderStatus: 'PROCESSING',
          fulfillmentRecordsJson: JSON.stringify([
            {
              source: 'RESELLER_SELF_FULFILLMENT',
              status: 'PACKING_AT_ATELIER',
              itemSkus: ['DSS-OWN-JMD02'],
            },
          ]),
          timelineJson: JSON.stringify([
            { status: 'PLACED', timestamp: new Date(Date.now() - 3600000 * 5).toISOString(), note: 'Order placed via Dhaka Style Studio' },
            { status: 'PROCESSING', timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), note: 'Quality check & luxury box packaging in progress' },
          ]),
        },
      ])
      .returning();

    // 11. Seed Financial Ledger
    await db.insert(financialLedger).values([
      {
        transactionCode: 'TXN-KXH-9001',
        resellerUid: 'usr_reseller_dhaka',
        orderId: insertedOrders[0].id,
        entryType: 'ORDER_PROFIT_CREDIT',
        amountBdt: 2822,
        balanceAfterBdt: 34250,
        settlementStatus: 'SETTLED',
        description: 'Net profit settled for Order #KXH-2026-1041 (after 3% Pro Plan platform commission ৳278)',
      },
      {
        transactionCode: 'TXN-KXH-9002',
        resellerUid: 'usr_reseller_dhaka',
        orderId: insertedOrders[1].id,
        entryType: 'ORDER_PROFIT_CREDIT',
        amountBdt: 2833,
        balanceAfterBdt: 34250,
        settlementStatus: 'PENDING',
        description: 'Pending settlement for Order #KXH-2026-1042 (awaiting delivery completion)',
      },
    ]);

    // 12. Seed Withdrawals
    await db.insert(withdrawals).values([
      {
        resellerUid: 'usr_reseller_dhaka',
        resellerName: 'Tariqul Islam (Dhaka Style Studio)',
        amountBdt: 15000,
        payoutMethod: 'BKASH',
        accountDetails: '01712889900 (Personal bKash)',
        status: 'PENDING',
        adminNote: null,
      },
      {
        resellerUid: 'usr_reseller_nusrat',
        resellerName: 'Nusrat Jahan (Nusrat Tech & Lifestyle)',
        amountBdt: 25000,
        payoutMethod: 'BANK_TRANSFER',
        accountDetails: 'City Bank PLC · A/C 1402938475001 · Banani Branch',
        status: 'APPROVED_PAID',
        adminNote: 'Transferred via BEFTN Ref #CB992817',
        processedAt: new Date(Date.now() - 86400000 * 2),
      },
    ]);

    // 13. Seed Notifications
    await db.insert(notifications).values([
      {
        recipientUid: 'usr_reseller_dhaka',
        titleEn: 'Reselling Permission Approved: Apex Heritage Leather Briefcase',
        titleBn: 'রিসেলিং পারমিশন অনুমোদিত: অ্যাপেক্স হেরিটেজ লেদার ব্রিফকেস',
        messageEn: 'Super Admin approved your request to resell APX-BAG-201 in Dhaka Style Studio.',
        messageBn: 'সুপার অ্যাডমিন আপনার ঢাকা স্টাইল স্টুডিওতে APX-BAG-201 পণ্যটি রিসেল করার অনুমতি দিয়েছেন।',
        category: 'PERMISSION',
        isRead: false,
      },
      {
        recipientUid: 'ALL_ADMINS',
        titleEn: 'New Reselling Permission Request Pending',
        titleBn: 'নতুন রিসেলিং পারমিশন রিকোয়েস্ট অপেক্ষমাণ',
        messageEn: 'Tariqul Islam requested permission to resell Bengal Artisan Matte Stoneware Ceramic Tea Set.',
        messageBn: 'তারিকুল ইসলাম বেঙ্গল আর্টিজান সিরামিক টি-সেট রিসেল করার অনুমতির আবেদন করেছেন।',
        category: 'ADMIN_ALERT',
        isRead: false,
      },
    ]);

    // 14. Seed Copyright / Duplicate Review Claims
    await db.insert(copyrightClaims).values([
      {
        productId: prodPanjabi.id,
        storeId: dhakaStoreId,
        reporterName: 'Automated Catalog Integrity Scanner',
        reason: 'Verified unique SKU (DSS-OWN-PNJ01) and original atelier imagery. Cleared of duplicate conflict.',
        evidenceUrl: 'https://dhakastylestudio.bd/lookbook-2026',
        status: 'APPEAL_GRANTED',
        adminResolutionNote: 'Verified original Type A reseller-owned design.',
      },
    ]);

    // 15. Seed Audit Logs
    await db.insert(auditLogs).values([
      {
        actorUid: 'usr_super_admin',
        actorEmail: 'sadikrtx3060@gmail.com',
        actorRole: 'SUPER_ADMIN',
        action: 'VERIFY_EXTERNAL_BRAND',
        targetEntity: 'external_brands',
        targetId: String(kenaxBrandId),
        details: 'Verified KenaX BD Official brand & activated REST Catalog API v2 sync.',
      },
      {
        actorUid: 'usr_super_admin',
        actorEmail: 'sadikrtx3060@gmail.com',
        actorRole: 'SUPER_ADMIN',
        action: 'APPROVE_RESELLING_PERMISSION',
        targetEntity: 'reselling_permissions',
        targetId: String(dhakaBagPermId),
        details: 'Approved reselling permission for Tariqul Islam on SKU APX-BAG-201.',
      },
    ]);

    await ensureStaffAccountsSeeded();
    await normalizeExistingRolesAndSecurity();
    await ensureServicesHubSeeded();
    await ensureBulkResellerOrdersSeeded();
    console.log('Zavora Express database seeding complete.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

export async function ensureStaffAccountsSeeded() {
  try {
    await db
      .insert(users)
      .values([
        {
          uid: 'usr_staff_admin',
          email: 'administrator@kenaxhub.bd',
          passwordHash: null,
          fullName: 'Farhan Ahmed (Platform Administrator)',
          phone: '01711000101',
          phoneVerified: true,
          emailVerified: true,
          role: 'ADMINISTRATOR',
          accountStatus: 'APPROVED',
          planId: 'plan_vip',
          businessName: 'KenaX Platform Governance',
          customPermissionsJson: JSON.stringify(['manage_orders', 'manage_users_permissions']),
          internalNotes: 'Senior Platform Administrator with integration and user management access.',
        },
        {
          uid: 'usr_staff_manager',
          email: 'manager@kenaxhub.bd',
          passwordHash: null,
          fullName: 'Samira Kabir (Catalog & Reseller Manager)',
          phone: '01711000102',
          phoneVerified: true,
          emailVerified: true,
          role: 'MANAGER',
          accountStatus: 'APPROVED',
          planId: 'plan_pro',
          businessName: 'KenaX Merchandising Ops',
          customPermissionsJson: JSON.stringify([]),
          internalNotes: 'Manages reseller onboarding and brand permission approvals.',
        },
        {
          uid: 'usr_staff_moderator',
          email: 'moderator@kenaxhub.bd',
          passwordHash: null,
          fullName: 'Tanvir Hossain (Catalog Moderator)',
          phone: '01711000103',
          phoneVerified: true,
          emailVerified: true,
          role: 'MODERATOR',
          accountStatus: 'APPROVED',
          planId: 'plan_starter',
          businessName: 'KenaX Trust & Safety',
          customPermissionsJson: JSON.stringify([]),
          internalNotes: 'Reviews duplicate product flags and brand policy compliance.',
        },
        {
          uid: 'usr_staff_support',
          email: 'support@kenaxhub.bd',
          passwordHash: null,
          fullName: 'Nadia Islam (Customer & Reseller Support)',
          phone: '01711000104',
          phoneVerified: true,
          emailVerified: true,
          role: 'CUSTOMER_SUPPORT',
          accountStatus: 'APPROVED',
          planId: 'plan_starter',
          businessName: 'KenaX Support Desk',
          customPermissionsJson: JSON.stringify([]),
          internalNotes: 'Read-only order observation and ticket assistance.',
        },
        {
          uid: 'usr_staff_finance',
          email: 'finance@kenaxhub.bd',
          passwordHash: null,
          fullName: 'Mahmudur Rahman (Finance & Ledger Analyst)',
          phone: '01711000105',
          phoneVerified: true,
          emailVerified: true,
          role: 'FINANCE_VIEWER',
          accountStatus: 'APPROVED',
          planId: 'plan_pro',
          businessName: 'KenaX Treasury & Settlements',
          customPermissionsJson: JSON.stringify([]),
          internalNotes: 'Audits BDT settlements, commissions, and withdrawal requests.',
        },
        {
          uid: 'usr_staff_auditor',
          email: 'auditor@kenaxhub.bd',
          passwordHash: null,
          fullName: 'Rezaul Karim (Read-Only Compliance Auditor)',
          phone: '01711000106',
          phoneVerified: true,
          emailVerified: true,
          role: 'READ_ONLY_AUDITOR',
          accountStatus: 'APPROVED',
          planId: 'plan_free',
          businessName: 'KenaX Security & Compliance',
          customPermissionsJson: JSON.stringify([]),
          internalNotes: 'Strictly read-only compliance and audit log observer.',
        },
      ])
      .onConflictDoNothing();
  } catch (err) {
    console.error('Staff accounts seed check failed:', err);
  }
}

export async function ensureServicesHubSeeded() {
  try {
    const existingCats = await db.select().from(serviceCategories).limit(1);
    if (existingCats.length > 0) {
      return;
    }

    console.log('Seeding XIG Services Hub categories, service catalog, orders, and support threads...');

    const insertedCats = await db
      .insert(serviceCategories)
      .values([
        {
          slug: 'meta-advertising',
          nameEn: 'Facebook & Meta Advertising',
          nameBn: 'ফেসবুক ও মেটা বিজ্ঞাপন',
          descriptionEn: 'Conversion campaigns, ROAS product boosting, Meta Pixel & CAPI tracking, and audience scaling.',
          descriptionBn: 'কনভার্সন অ্যাডস সেটআপ, প্রোডাক্ট বুস্টিং, মেটা পিক্সেল ও CAPI ট্র্যাকিং এবং টার্গেটেড অডিয়েন্স ক্যাম্পেইন।',
          iconName: 'Megaphone',
          badgeText: 'META ADS',
          displayOrder: 1,
          isActive: true,
        },
        {
          slug: 'social-media-management',
          nameEn: 'Social Media Management',
          nameBn: 'সোশ্যাল মিডিয়া ম্যানেজমেন্ট',
          descriptionEn: 'Facebook page branding, content calendar, short-form Reels/video ads, and organic page growth.',
          descriptionBn: 'ফেসবুক পেজ ম্যানেজমেন্ট, কনটেন্ট ক্যালেন্ডার, শর্ট-ফর্ম রিলস ভিডিও ক্রিয়েটিভ এবং পেজ অপ্টিমাইজেশন।',
          iconName: 'Share2',
          badgeText: 'SOCIAL GROWTH',
          displayOrder: 2,
          isActive: true,
        },
        {
          slug: 'product-marketing',
          nameEn: 'Product Marketing & Creatives',
          nameBn: 'প্রোডাক্ট মার্কেটিং ও ক্রিয়েটিভ',
          descriptionEn: 'Product photography retouching, promotional ad banners, direct-response Bengali ad copy, and landing page funnels.',
          descriptionBn: 'প্রোডাক্ট ফটোগ্রাফি এডিটিং, প্রমোশনাল ব্যানার, আকর্ষণীয় বাংলা অ্যাড কপিরাইটিং এবং ল্যান্ডিং পেজ ফানেল।',
          iconName: 'Sparkles',
          badgeText: 'CREATIVE STUDIO',
          displayOrder: 3,
          isActive: true,
        },
        {
          slug: 'store-growth-consulting',
          nameEn: 'Store Optimization & Strategy',
          nameBn: 'স্টোর অপ্টিমাইজেশন ও স্ট্র্যাটেজি',
          descriptionEn: '1-on-1 reseller growth consultation, catalog conversion audit, and COD return reduction strategy.',
          descriptionBn: '১-অন-১ রিসেলার মার্কেটিং কনসালটেশন, স্টোর কনভার্সন অডিট এবং COD রিটার্ন কমানোর স্ট্র্যাটেজি।',
          iconName: 'TrendingUp',
          badgeText: 'STRATEGY',
          displayOrder: 4,
          isActive: true,
        },
      ])
      .returning();

    const catMap = new Map(insertedCats.map((c) => [c.slug, c.id]));
    const metaCatId = catMap.get('meta-advertising') || 1;
    const smmCatId = catMap.get('social-media-management') || 2;
    const pmkCatId = catMap.get('product-marketing') || 3;
    const strCatId = catMap.get('store-growth-consulting') || 4;

    const insertedServices = await db
      .insert(serviceCatalog)
      .values([
        {
          code: 'SRV-META-01',
          categoryId: metaCatId,
          categorySlug: 'meta-advertising',
          titleEn: 'Facebook & Instagram Conversion Ads Campaign Setup',
          titleBn: 'ফেসবুক ও ইনস্টাগ্রাম কনভার্সন অ্যাডস ক্যাম্পেইন সেটআপ',
          shortSummaryEn: 'Complete Meta Ads Manager conversion setup with Dhaka + nationwide audience segmentation and A/B ad sets.',
          shortSummaryBn: 'মেটা অ্যাডস ম্যানেজারে হাই-কনভার্টিং সেলস ক্যাম্পেইন, অডিয়েন্স টার্গেটিং এবং A/B টেস্টিং সেটআপ।',
          descriptionEn:
            'Our certified Meta Media Buyers configure a high-converting Sales/Conversion campaign tailored for Bangladeshi COD & prepaid buyers. Includes audience research, placement optimization, ad copywriting in Bengali & English, and conversion event mapping to your KenaX storefront or landing page.',
          descriptionBn:
            'বাংলাদেশের ই-কমার্স ও ক্যাশ-অন-ডেলিভারি ক্রেতাদের আচরণ বিশ্লেষণ করে আমাদের মেটা অ্যাডস টিম আপনার স্টোর বা ল্যান্ডিং পেজের জন্য সম্পূর্ণ কনভার্সন ক্যাম্পেইন সেটআপ করে দেবে। এতে থাকছে কাস্টম অডিয়েন্স, রিটার্গেটিং এবং বাংলায় আকর্ষণীয় অ্যাড কপি।',
          startingPriceBdt: 1990,
          compareAtPriceBdt: 2800,
          deliveryDays: 2,
          revisionsAllowed: 2,
          badgeEn: 'BESTSELLER',
          badgeBn: 'সবচেয়ে জনপ্রিয়',
          isFeatured: true,
          isActive: true,
          totalOrdersCount: 48,
          ratingScore: '4.9',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: 'Starter Campaign Setup',
              nameBn: 'স্টার্টার ক্যাম্পেইন সেটআপ',
              priceBdt: 1990,
              deliveryDays: 2,
              revisions: 1,
              featuresEn: [
                '1 Conversion Campaign + 2 Targeted Ad Sets',
                'Bengali & English High-CTR Ad Copywriting',
                'Dhaka & Major City Buyer Audience Targeting',
              ],
              featuresBn: [
                '১টি কনভার্সন ক্যাম্পেইন ও ২টি টার্গেটেড অ্যাড সেট',
                'বাংলা ও ইংরেজি হাই-কনভার্টিং অ্যাড কপি',
                'ঢাকা ও প্রধান শহরের ভেরিফাইড শপার টার্গেটিং',
              ],
            },
            {
              tier: 'STANDARD',
              nameEn: 'Growth Split-Test Funnel',
              nameBn: 'গ্রোথ A/B স্প্লিট-টেস্ট ফানেল',
              priceBdt: 2990,
              deliveryDays: 3,
              revisions: 2,
              featuresEn: [
                '1 Campaign + 4 Ad Sets (Cold + Lookalike + Retargeting)',
                '3 Ad Creative Banner/Video Hook Variations',
                '7-Day Active Bid & ROAS Optimization Monitoring',
              ],
              featuresBn: [
                '৪টি অ্যাড সেট (কোল্ড, লুকঅ্যালাইক ও রিটার্গেটিং)',
                '৩টি অ্যাড ক্রিয়েটিভ ভ্যারিয়েশন ও স্ক্রল-স্টপিং হুক',
                '৭ দিন লাইভ বিড ও ROAS অপ্টিমাইজেশন মনিটরিং',
              ],
            },
            {
              tier: 'PREMIUM',
              nameEn: 'Full-Scale Brand Scaling Suite',
              nameBn: 'প্রিমিয়াম ফুল-স্কেল অ্যাডস স্যুট',
              priceBdt: 4990,
              deliveryDays: 4,
              revisions: 4,
              featuresEn: [
                'Multi-Product Catalog + Dynamic Retargeting Funnel',
                'Server-Side Pixel Event Verification & Custom Audiences',
                '14-Day Dedicated Media Buyer Management & ROAS Report',
              ],
              featuresBn: [
                'মাল্টি-প্রোডাক্ট ডাইনামিক রিটার্গেটিং ফানেল',
                'পিক্সেল ইভেন্ট ভেরিফিকেশন ও কাস্টম অডিয়েন্স তৈরি',
                '১৪ দিন ডেডিকেটেড মিডিয়া বায়ার ম্যানেজমেন্ট ও রিপোর্ট',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'Live Campaign Structure in Meta Ads Manager',
            'Audience Persona & Targeting Sheet (Dhaka / Nationwide)',
            '3 Persuasive Bengali & English Ad Copy Scripts',
            'ROAS & Cost-Per-Purchase (CPP) Performance Summary',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'fbPageUrl',
              labelEn: 'Facebook Page URL',
              labelBn: 'আপনার ফেসবুক পেজের লিংক',
              placeholderEn: 'https://facebook.com/yourstorepage',
              placeholderBn: 'https://facebook.com/yourstorepage',
              required: true,
              type: 'url',
            },
            {
              key: 'targetProductUrl',
              labelEn: 'Storefront or Landing Page Link',
              labelBn: 'প্রোডাক্ট বা ল্যান্ডিং পেজ লিংক',
              placeholderEn: 'https://kenaxhub.bd/store/dhaka-style-studio',
              placeholderBn: 'আপনার স্টোর বা ল্যান্ডিং পেজের লিংক দিন',
              required: true,
              type: 'url',
            },
            {
              key: 'targetAudienceNotes',
              labelEn: 'Target District, Age Group & Campaign Goal',
              labelBn: 'টার্গেট জেলা, বয়স ও ক্যাম্পেইনের লক্ষ্য',
              placeholderEn: 'e.g. Inside Dhaka + Chattogram, Age 22-45, Cash on Delivery orders',
              placeholderBn: 'যেমন: ঢাকা ও চট্টগ্রাম, বয়স ২২-৪৫, ডিরেক্ট অর্ডার বৃদ্ধি',
              required: true,
              type: 'textarea',
            },
          ]),
          faqsJson: JSON.stringify([
            {
              qEn: 'Is the Facebook ad spend included in the service package fee?',
              qBn: 'সার্ভিস ফি-এর মধ্যে কি ফেসবুক অ্যাড বাজেট অন্তর্ভুক্ত?',
              aEn: 'The package fee covers campaign engineering, copywriting, and optimization. You can optionally add your desired BDT Ad Budget during checkout so our team runs the boost directly from our verified agency ad account.',
              aBn: 'প্যাকেজ ফি শুধুমাত্র ক্যাম্পেইন সেটআপ ও ম্যানেজমেন্টের জন্য। তবে অর্ডারের সময় আপনি আপনার পছন্দের বিজ্ঞাপন বাজেট (৳) যুক্ত করতে পারবেন যা আমাদের ভেরিফাইড এজেন্সি অ্যাড অ্যাকাউন্ট থেকে ব্যয় করা হবে।',
            },
          ]),
        },
        {
          code: 'SRV-META-02',
          categoryId: metaCatId,
          categorySlug: 'meta-advertising',
          titleEn: 'Product Boosting & ROAS Scaling Campaign Management',
          titleBn: 'প্রোডাক্ট বুস্টিং ও ROAS স্কেলিং ক্যাম্পেইন ম্যানেজমেন্ট',
          shortSummaryEn: 'Managed product boosting through verified agency ad accounts with zero dollar-card hassle and daily cost-per-order optimization.',
          shortSummaryBn: 'ভেরিফাইড এজেন্সি অ্যাড অ্যাকাউন্টের মাধ্যমে ঝামেলামুক্ত প্রোডাক্ট বুস্টিং ও ডেইলি অর্ডার কস্ট অপ্টিমাইজেশন।',
          descriptionEn:
            'Promote your best-selling Type A or Type B approved products without worrying about ad account restrictions or dual-currency cards. We manage your boosting budget in BDT (৳), prune underperforming placements, and maximize message/website checkout volume.',
          descriptionBn:
            'ডলার কার্ড বা অ্যাড অ্যাকাউন্ট ডিজেবল হওয়ার চিন্তা ছাড়াই বাংলাদেশি টাকায় (৳) আপনার সেরা পণ্যগুলো বুস্ট করুন। আমাদের টিম প্রতিদিন ক্যাম্পেইন মনিটর করে কম খরচে সর্বোচ্চ অর্ডার ও মেসেজ নিশ্চিত করে।',
          startingPriceBdt: 2490,
          compareAtPriceBdt: 3500,
          deliveryDays: 7,
          revisionsAllowed: 3,
          badgeEn: 'HIGH ROAS',
          badgeBn: 'দ্রুত সেলস বুস্ট',
          isFeatured: true,
          isActive: true,
          totalOrdersCount: 63,
          ratingScore: '4.9',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: '7-Day Product Boost Management',
              nameBn: '৭ দিনের প্রোডাক্ট বুস্টিং ম্যানেজমেন্ট',
              priceBdt: 2490,
              deliveryDays: 7,
              revisions: 2,
              featuresEn: [
                'Up to 2 Products Boosted via Verified Agency Account',
                'Messenger + Website Conversion Optimization',
                'End-of-Week Reach, Message & Order Cost Report',
              ],
              featuresBn: [
                'ভেরিফাইড এজেন্সি অ্যাকাউন্টে সর্বোচ্চ ২টি পণ্যের বুস্ট',
                'মেসেঞ্জার ও ওয়েবসাইট কনভার্সন অপ্টিমাইজেশন',
                'সপ্তাহ শেষে রিচ, মেসেজ ও অর্ডার খরচের পূর্ণাঙ্গ রিপোর্ট',
              ],
            },
            {
              tier: 'STANDARD',
              nameEn: '15-Day Multi-Product Scaling',
              nameBn: '১৫ দিনের মাল্টি-প্রোডাক্ট স্কেলিং',
              priceBdt: 4290,
              deliveryDays: 15,
              revisions: 3,
              featuresEn: [
                'Up to 5 Products + Carousel Catalog Retargeting',
                'Daily Budget Re-allocation to Winning Ad Sets',
                'Bi-Weekly ROAS & Customer Acquisition Cost Breakdown',
              ],
              featuresBn: [
                '৫টি পণ্য ও ক্যারোসেল ক্যাটালগ রিটার্গেটিং ক্যাম্পেইন',
                'সর্বোচ্চ সেল পাওয়া অ্যাড সেটে ডেইলি বাজেট সমন্বয়',
                'প্রতি সপ্তাহে ROAS ও কাস্টমার অ্যাকুইজিশন রিপোর্ট',
              ],
            },
            {
              tier: 'PREMIUM',
              nameEn: '30-Day Dedicated Ad Manager',
              nameBn: '৩০ দিনের ডেডিকেটেড অ্যাডস ম্যানেজার',
              priceBdt: 7500,
              deliveryDays: 30,
              revisions: 5,
              featuresEn: [
                'Full Monthly Ad Account Management (Unlimited Products)',
                'Custom Festival / Flash Sale Campaign Bursts',
                'Dedicated Growth Manager on Direct Chat Support',
              ],
              featuresBn: [
                'পুরো মাসের সম্পূর্ণ অ্যাড অ্যাকাউন্ট ম্যানেজমেন্ট',
                'ঈদ ও ফ্ল্যাশ সেল স্পেশাল ক্যাম্পেইন প্ল্যানিং',
                'ডেডিকেটেড গ্রোথ ম্যানেজারের সরাসরি চ্যাট সাপোর্ট',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'Agency Ad Account Campaign Activation',
            'Daily Spend & Cost-Per-Result Tracker',
            'Exported Meta Ads Performance Report (PDF/Link)',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'fbPageUrl',
              labelEn: 'Facebook Page or Post Link to Boost',
              labelBn: 'ফেসবুক পেজ অথবা বুস্ট করার পোস্ট লিংক',
              placeholderEn: 'https://facebook.com/yourpage/posts/...',
              placeholderBn: 'পেজ বা পোস্টের লিংক দিন',
              required: true,
              type: 'url',
            },
            {
              key: 'campaignObjective',
              labelEn: 'Primary Goal (Website Orders vs Inbox Messages)',
              labelBn: 'ক্যাম্পেইনের মূল লক্ষ্য (ওয়েবসাইট অর্ডার নাকি ইনবক্স মেসেজ)',
              placeholderEn: 'Website Purchase Conversions + Messenger Inquiries',
              placeholderBn: 'যেমন: ল্যান্ডিং পেজে সরাসরি অর্ডার এবং পেজ ইনবক্স মেসেজ',
              required: true,
              type: 'text',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
        {
          code: 'SRV-META-03',
          categoryId: metaCatId,
          categorySlug: 'meta-advertising',
          titleEn: 'Meta Pixel, Server-Side CAPI & Purchase Event Setup',
          titleBn: 'মেটা পিক্সেল ও সার্ভার-সাইড CAPI ট্র্যাকিং সেটআপ',
          shortSummaryEn: 'Accurate browser + server-side event tracking (ViewContent, InitiateCheckout, Purchase) with Event Match Quality 8.5+.',
          shortSummaryBn: 'সঠিক অডিয়েন্স ট্র্যাকিংয়ের জন্য ব্রাউজার পিক্সেল ও সার্ভার-সাইড কনভার্সন এপিআই (CAPI) ইন্টিগ্রেশন।',
          descriptionEn:
            'Stop losing conversion data to iOS/browser ad-blockers. Our tracking engineers configure Meta Pixel + Server-Side Conversion API (CAPI) with deduplicated Purchase, InitiateCheckout, and AddToCart events for your store and landing pages.',
          descriptionBn:
            'অ্যাড ব্লকার ও ব্রাউজার সীমাবদ্ধতার কারণে ডেটা লস বন্ধ করুন। আপনার স্টোর ও ল্যান্ডিং পেজে Purchase, InitiateCheckout এবং AddToCart ইভেন্ট ডিডুপ্লিকেশনসহ সার্ভার-সাইড CAPI সেটআপ করে দেওয়া হবে।',
          startingPriceBdt: 2490,
          compareAtPriceBdt: 3500,
          deliveryDays: 2,
          revisionsAllowed: 2,
          badgeEn: 'TECHNICAL PRO',
          badgeBn: 'পিক্সেল ও CAPI',
          isFeatured: false,
          isActive: true,
          totalOrdersCount: 31,
          ratingScore: '5.0',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: 'Standard Browser Pixel Setup',
              nameBn: 'স্ট্যান্ডার্ড ব্রাউজার পিক্সেল সেটআপ',
              priceBdt: 2490,
              deliveryDays: 2,
              revisions: 1,
              featuresEn: [
                'Meta Pixel Installation & Domain Verification',
                'Standard E-Commerce Events (ViewContent, AddToCart, Purchase)',
              ],
              featuresBn: [
                'মেটা পিক্সেল ইনস্টলেশন ও ডোমেইন ভেরিফিকেশন',
                'স্ট্যান্ডার্ড ই-কমার্স ইভেন্ট (ViewContent, AddToCart, Purchase)',
              ],
            },
            {
              tier: 'STANDARD',
              nameEn: 'Pixel + Server-Side CAPI Bundle',
              nameBn: 'পিক্সেল + সার্ভার-সাইড CAPI বান্ডেল',
              priceBdt: 3490,
              deliveryDays: 3,
              revisions: 2,
              featuresEn: [
                'Browser + Server-Side CAPI with Event Deduplication',
                'High Event Match Quality (Customer Phone/Location Hashing)',
                'Custom Conversion Rules for Multi-LP Funnels',
              ],
              featuresBn: [
                'ইভেন্ট ডিডুপ্লিকেশনসহ ব্রাউজার ও সার্ভার-সাইড CAPI',
                'উন্নত ইভেন্ট ম্যাচ কোয়ালিটি (ফোন ও জেলা প্যারামিটার)',
                'ল্যান্ডিং পেজ ফানেলের জন্য কাস্টম কনভার্সন রুলস',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'Verified Meta Events Manager Test Screenshot & Diagnostics',
            'Event Deduplication & EMQ Score Verification Report',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'pixelId',
              labelEn: 'Meta Dataset / Pixel ID',
              labelBn: 'আপনার মেটা পিক্সেল আইডি (Pixel ID)',
              placeholderEn: 'e.g. 109283746519283',
              placeholderBn: 'যেমন: 109283746519283',
              required: true,
              type: 'text',
            },
            {
              key: 'storeUrl',
              labelEn: 'Storefront / Custom Domain URL',
              labelBn: 'স্টোরফ্রন্ট অথবা কাস্টম ডোমেইন লিংক',
              placeholderEn: 'https://kenaxhub.bd/store/your-store',
              placeholderBn: 'আপনার স্টোরের লিংক দিন',
              required: true,
              type: 'url',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
        {
          code: 'SRV-SMM-01',
          categoryId: smmCatId,
          categorySlug: 'social-media-management',
          titleEn: 'Facebook Page Branding, Automation & Monthly Management',
          titleBn: 'ফেসবুক পেজ ব্র্যান্ডিং, অটোমেশন ও মাসিক ম্যানেজমেন্ট',
          shortSummaryEn: 'Complete page makeover, automated Messenger FAQ responses, content calendar, and branded post designs.',
          shortSummaryBn: 'প্রফেশনাল কভার ও লোগো ডিজাইন, মেসেঞ্জার অটো-রিপ্লাই সেটআপ এবং মাসিক ব্র্যান্ডেড পোস্ট ডিজাইন।',
          descriptionEn:
            'Turn your Facebook page into a trusted Bangladeshi D2C brand. Includes premium profile & cover kit, Messenger automated instant replies, structured monthly content planning, and custom graphic posts highlighting your products.',
          descriptionBn:
            'আপনার ফেসবুক পেজকে একটি বিশ্বস্ত ব্র্যান্ডে রূপান্তর করুন। এতে থাকছে প্রিমিয়াম লোগো ও কভার ডিজাইন, মেসেঞ্জার অটো-রিপ্লাই সেটআপ, মাসিক কনটেন্ট ক্যালেন্ডার এবং আকর্ষণীয় প্রোডাক্ট গ্রাফিক পোস্ট।',
          startingPriceBdt: 3490,
          compareAtPriceBdt: 4800,
          deliveryDays: 5,
          revisionsAllowed: 3,
          badgeEn: 'PAGE GROWTH',
          badgeBn: 'পেজ ব্র্যান্ডিং',
          isFeatured: true,
          isActive: true,
          totalOrdersCount: 29,
          ratingScore: '4.9',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: 'Page Branding & Revamp Kit',
              nameBn: 'পেজ ব্র্যান্ডিং ও সেটআপ কিট',
              priceBdt: 3490,
              deliveryDays: 4,
              revisions: 2,
              featuresEn: [
                'Custom Brand Logo, Cover Banner & Bio Optimization',
                'Automated Messenger Greeting & Instant FAQ Flow',
                '6 Launch Product Graphic Posts with Captions',
              ],
              featuresBn: [
                'কাস্টম লোগো, কভার ব্যানার ও বায়ো অপ্টিমাইজেশন',
                'মেসেঞ্জার অটো-গ্রিটিং ও তাৎক্ষণিক প্রশ্নোত্তর সেটআপ',
                '৬টি প্রফেশনাল প্রোডাক্ট পোস্ট ডিজাইন ও ক্যাপশন',
              ],
            },
            {
              tier: 'STANDARD',
              nameEn: '15-Day Active Page Management',
              nameBn: '১৫ দিনের পেজ ও কনটেন্ট ম্যানেজমেন্ট',
              priceBdt: 5990,
              deliveryDays: 15,
              revisions: 3,
              featuresEn: [
                '12 Custom Product & Promotional Banner Designs',
                '2 Short Reels / Story Motion Graphics',
                'Full Content Calendar & Scheduled Publishing',
              ],
              featuresBn: [
                '১২টি কাস্টম প্রোডাক্ট ও অফার ব্যানার ডিজাইন',
                '২টি শর্ট রিলস / স্টোরি মোশন গ্রাফিক্স',
                'কনটেন্ট ক্যালেন্ডার ও নির্ধারিত সময়ে পোস্ট পাবলিশিং',
              ],
            },
            {
              tier: 'PREMIUM',
              nameEn: '30-Day Complete Brand Retainer',
              nameBn: '৩০ দিনের সম্পূর্ণ সোশ্যাল মিডিয়া রিটেইনার',
              priceBdt: 9990,
              deliveryDays: 30,
              revisions: 5,
              featuresEn: [
                '24 Custom Branded Posts + 4 Reels Video Creatives',
                'Festival Campaign Theme & Highlight Covers',
                'Monthly Organic Engagement & Growth Audit',
              ],
              featuresBn: [
                '২৪টি ব্র্যান্ডেড পোস্ট + ৪টি রিলস ভিডিও ক্রিয়েটিভ',
                'উৎসব ও ক্যাম্পেইন থিম ডিজাইন',
                'মাসিক অর্গানিক এনগেজমেন্ট ও গ্রোথ রিপোর্ট',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'High-Resolution Page Cover & Profile Brand Assets',
            'Monthly Content Calendar & Post Copy Deck',
            'Ready-to-Publish Product Creative Banners (1080x1080 & 1080x1350)',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'fbPageUrl',
              labelEn: 'Facebook Page Link',
              labelBn: 'আপনার ফেসবুক পেজের লিংক',
              placeholderEn: 'https://facebook.com/yourbrand',
              placeholderBn: 'পেজের লিংক দিন',
              required: true,
              type: 'url',
            },
            {
              key: 'brandStyleNotes',
              labelEn: 'Brand Colors, Category & Tone Preference',
              labelBn: 'ব্র্যান্ডের রঙ, পণ্যের ধরন ও ডিজাইনের পছন্দ',
              placeholderEn: 'e.g. Luxury ethnic wear, deep indigo & gold palette, polite Bengali copy',
              placeholderBn: 'যেমন: ফ্যাশন ও পাঞ্জাবি, নেভি ব্লু ও গোল্ড থিম, মার্জিত বাংলা ক্যাপশন',
              required: true,
              type: 'textarea',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
        {
          code: 'SRV-SMM-02',
          categoryId: smmCatId,
          categorySlug: 'social-media-management',
          titleEn: 'High-Converting Reels & Short-Form Video Ad Creatives',
          titleBn: 'হাই-কনভার্টিং রিলস ও শর্ট-ফর্ম ভিডিও অ্যাড ক্রিয়েটিভ',
          shortSummaryEn: 'Scroll-stopping 30–45s video ads with Bengali captions, hook overlays, and clear Cash-on-Delivery call-to-action.',
          shortSummaryBn: 'প্রথম ৩ সেকেন্ডে ক্রেতার মনোযোগ আকর্ষণকারী রিলস ও ভিডিও অ্যাড এডিটিং (বাংলা সাবটাইটেল ও ভয়েসওভারসহ)।',
          descriptionEn:
            'Video ads generate up to 3.2x lower Cost-Per-Order on Facebook & Instagram in Bangladesh. Send us your raw product clips or catalog images, and our motion editors craft high-converting 9:16 and 4:5 video ads.',
          descriptionBn:
            'ফেসবুক ও ইনস্টাগ্রামে সাধারণ ছবির তুলনায় ভিডিও অ্যাডে অর্ডার খরচ প্রায় ৩ গুণ কম হয়। আপনার পণ্যের ছবি বা ভিডিও ক্লিপ দিয়ে তৈরি করে নিন প্রফেশনাল রিলস ও ভিডিও অ্যাড।',
          startingPriceBdt: 1790,
          compareAtPriceBdt: 2500,
          deliveryDays: 3,
          revisionsAllowed: 2,
          badgeEn: 'VIDEO ADS',
          badgeBn: 'ভিডিও ক্রিয়েটিভ',
          isFeatured: true,
          isActive: true,
          totalOrdersCount: 39,
          ratingScore: '4.9',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: '1 Viral Video Ad Creative',
              nameBn: '১টি প্রফেশনাল ভিডিও অ্যাড',
              priceBdt: 1790,
              deliveryDays: 3,
              revisions: 2,
              featuresEn: [
                '30–40s Vertical (9:16) & Feed (4:5) Video Ad',
                'Dynamic Bengali Hook Text & Price Callout Badges',
                'Licensed Background Music & Sound Effects',
              ],
              featuresBn: [
                '৩০-৪০ সেকেন্ডের রিলস (9:16) ও ফিড (4:5) ভিডিও অ্যাড',
                'আকর্ষণীয় বাংলা হুক টেক্সট ও প্রাইস ব্যাজ অ্যানিমেশন',
                'কপিরাইট-ফ্রি ব্যাকগ্রাউন্ড মিউজিক ও সাউন্ড ইফেক্ট',
              ],
            },
            {
              tier: 'PREMIUM',
              nameEn: '3-Pack Split-Test Video Bundle',
              nameBn: '৩টি ভিডিও অ্যাড কম্বো প্যাক (ভয়েসওভারসহ)',
              priceBdt: 3490,
              deliveryDays: 4,
              revisions: 3,
              featuresEn: [
                '3 Distinct Video Ads with 3 Unique Opening Hooks',
                'Professional Native Bengali Voiceover Recording',
                'Optimized for Both Meta Reels & Landing Page Embeds',
              ],
              featuresBn: [
                '৩টি ভিন্ন ওপেনিং হুকসহ ৩টি সম্পূর্ণ ভিডিও অ্যাড',
                'প্রফেশনাল বাংলা ভয়েসওভার রেকর্ডিং ও সাবটাইটেল',
                'ফেসবুক রিলস ও ল্যান্ডিং পেজে ব্যবহারের জন্য অপ্টিমাইজড',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'MP4 1080p High-Bitrate Video Files (9:16 & 4:5 ratios)',
            'Custom Thumbnail Frame & Ad Script Copy',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'productLink',
              labelEn: 'Product Link or Footage Drive URL',
              labelBn: 'প্রোডাক্ট লিংক অথবা ভিডিও/ছবির ড্রাইভ লিংক',
              placeholderEn: 'https://kenaxhub.bd/store/...',
              placeholderBn: 'আপনার স্টোরের প্রোডাক্ট লিংক দিন',
              required: true,
              type: 'url',
            },
            {
              key: 'keySellingPoints',
              labelEn: 'Top 3 Product Benefits & Offer Price (৳)',
              labelBn: 'পণ্যের প্রধান ৩টি বৈশিষ্ট্য ও অফার মূল্য (৳)',
              placeholderEn: 'e.g. 100% Pure Cotton, Free Delivery in Dhaka, Offer ৳2,450',
              placeholderBn: 'যেমন: ১০০% সুতি কাপড়, ফ্রি ডেলিভারি, অফার মূল্য ৳২,৪৫০',
              required: true,
              type: 'textarea',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
        {
          code: 'SRV-PMK-01',
          categoryId: pmkCatId,
          categorySlug: 'product-marketing',
          titleEn: 'Studio Product Photography & Commercial Banner Retouching',
          titleBn: 'স্টুডিও প্রোডাক্ট ফটোগ্রাফি ও ই-কমার্স ব্যানার ডিজাইন',
          shortSummaryEn: 'Transform raw product photos into luxury studio catalog visuals and feature callout infographics.',
          shortSummaryBn: 'সাধারণ পণ্যের ছবিকে প্রিমিয়াম স্টুডিও লুক এবং ফিচার-ইনফোগ্রাফিক ব্যানারে রূপান্তর করুন।',
          descriptionEn:
            'High-trust visuals increase storefront conversion rates by up to 48%. Our commercial design team retouches your product photos, removes clutter, adds luxury studio shadows, and creates conversion-focused infographic banners.',
          descriptionBn:
            'আকর্ষণীয় প্রোডাক্ট ছবি ক্রেতার আস্থা ও অর্ডার হার বহুগুণ বাড়িয়ে দেয়। আপনার তোলা সাধারণ ছবিকে কালার কারেকশন, ব্যাকগ্রাউন্ড রিটাচ এবং ফিচার ব্যানারে সাজিয়ে দেওয়া হবে।',
          startingPriceBdt: 1490,
          compareAtPriceBdt: 2200,
          deliveryDays: 2,
          revisionsAllowed: 2,
          badgeEn: 'CATALOG PRO',
          badgeBn: 'প্রোডাক্ট ডিজাইন',
          isFeatured: false,
          isActive: true,
          totalOrdersCount: 24,
          ratingScore: '4.8',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: '5 Product Images Retouch + Infographics',
              nameBn: '৫টি প্রোডাক্ট ইমেজ রিটাচ ও ইনফোগ্রাফিক',
              priceBdt: 1490,
              deliveryDays: 2,
              revisions: 2,
              featuresEn: [
                '5 Studio-Grade Retouched Product Photos',
                'Feature Callout Badges & Size/Spec Overlays',
              ],
              featuresBn: [
                '৫টি প্রিমিয়াম রিটাচড প্রোডাক্ট ছবি',
                'ফিচার হাইলাইট ও সাইজ চার্ট ইনফোগ্রাফিক',
              ],
            },
            {
              tier: 'STANDARD',
              nameEn: '12 Product Visuals + Store Hero Banner',
              nameBn: '১২টি প্রোডাক্ট ভিজ্যুয়াল + স্টোর হিরো ব্যানার',
              priceBdt: 2990,
              deliveryDays: 3,
              revisions: 3,
              featuresEn: [
                '12 Commercial Product Creatives',
                '2 Storefront Hero Promotion Banners (Desktop & Mobile)',
              ],
              featuresBn: [
                '১২টি কমার্শিয়াল প্রোডাক্ট ক্রিয়েটিভ',
                '২টি স্টোরফ্রন্ট প্রমোশনাল হিরো ব্যানার',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'WebP & PNG High-Resolution Catalog Images',
            'Ad-Ready 1:1 Square Infographics',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'productSkuOrLink',
              labelEn: 'Target Store Product SKU or URL',
              labelBn: 'টার্গেট প্রোডাক্টের SKU বা লিংক',
              placeholderEn: 'e.g. DSS-OWN-PNJ01',
              placeholderBn: 'যেমন: DSS-OWN-PNJ01',
              required: true,
              type: 'text',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
        {
          code: 'SRV-PMK-02',
          categoryId: pmkCatId,
          categorySlug: 'product-marketing',
          titleEn: 'Direct-Response Bengali Sales Copy & Landing Page Optimization',
          titleBn: 'বাংলা সেলস কপিরাইটিং ও ল্যান্ডিং পেজ কনভার্সন অপ্টিমাইজেশন',
          shortSummaryEn: 'Persuasive Bengali & English product storytelling, urgency hooks, guarantee blocks, and landing page conversion audit.',
          shortSummaryBn: 'ক্রেতাকে দ্রুত অর্ডারে উৎসাহিত করার মতো শক্তিশালী বাংলা সেলস কপি এবং ল্যান্ডিং পেজ অপ্টিমাইজেশন।',
          descriptionEn:
            'Get custom-written headlines, benefit bullets, objection-handling FAQs, and Facebook ad scripts crafted specifically for your KenaX Multi-Template Landing Pages and product listings.',
          descriptionBn:
            'আপনার ল্যান্ডিং পেজ ও প্রোডাক্ট ডিটেইলসের জন্য মনোস্তাত্ত্বিক হেডলাইন, বুলেট পয়েন্ট, গ্যারান্টি টেক্সট এবং ফেসবুক অ্যাড কপি লেখার পূর্ণাঙ্গ সার্ভিস।',
          startingPriceBdt: 1290,
          compareAtPriceBdt: 1800,
          deliveryDays: 2,
          revisionsAllowed: 2,
          badgeEn: 'COPYWRITING',
          badgeBn: 'সেলস কপি',
          isFeatured: false,
          isActive: true,
          totalOrdersCount: 19,
          ratingScore: '4.9',
          packagesJson: JSON.stringify([
            {
              tier: 'BASIC',
              nameEn: 'Single Landing Page + 3 Ad Scripts',
              nameBn: '১টি ল্যান্ডিং পেজ কপি + ৩টি অ্যাড স্ক্রিপ্ট',
              priceBdt: 1290,
              deliveryDays: 2,
              revisions: 2,
              featuresEn: [
                'Full Landing Page Copy (Headline, Subheadline, 5 Bullets, Guarantee)',
                '3 Facebook Conversion Ad Primary Texts (Bengali & English)',
              ],
              featuresBn: [
                'সম্পূর্ণ ল্যান্ডিং পেজ কপি (হেডলাইন, বুলেট পয়েন্ট ও গ্যারান্টি)',
                '৩টি ফেসবুক কনভার্সন অ্যাড কপি (বাংলা ও ইংরেজি)',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            'Complete Bilingual Copy Deck Ready to Paste in Landing Page Builder',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'productName',
              labelEn: 'Product Name & Current Selling Price (৳)',
              labelBn: 'পণ্যের নাম ও বিক্রয়মূল্য (৳)',
              placeholderEn: 'Royal Jamdani Silk Saree - ৳6,850',
              placeholderBn: 'রয়্যাল জামদানি সিল্ক শাড়ি - ৳৬,৮৫০',
              required: true,
              type: 'text',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
        {
          code: 'SRV-STR-01',
          categoryId: strCatId,
          categorySlug: 'store-growth-consulting',
          titleEn: '1-on-1 Reseller Growth & Ad Scaling Strategy Consultation',
          titleBn: '১-অন-১ রিসেলার গ্রোথ ও মার্কেটিং স্ট্র্যাটেজি কনসালটেশন',
          shortSummaryEn: 'Private 60-minute strategy session with a senior e-commerce strategist covering Type A/B margin mix, winning SKUs, and COD delivery rate.',
          shortSummaryBn: 'সিনিয়র ই-কমার্স স্ট্র্যাটেজিস্টের সাথে ৬০ মিনিটের ওয়ান-টু-ওয়ান সেশন ও ৩০ দিনের গ্রোথ রোডম্যাপ।',
          descriptionEn:
            'Receive a personalized audit of your KenaX storefront, pricing margins, product catalog mix, and ad funnel. Walk away with a concrete 30-day action plan to double your monthly delivered order volume.',
          descriptionBn:
            'আপনার স্টোরফ্রন্ট, পণ্যের মার্জিন, ক্যাটালগ নির্বাচন এবং বিজ্ঞাপন বাজেটের পূর্ণাঙ্গ অডিট। আগামী ৩০ দিনে আপনার ডেলিভারিকৃত অর্ডার দ্বিগুণ করার বাস্তবসম্মত অ্যাকশন প্ল্যান।',
          startingPriceBdt: 1500,
          compareAtPriceBdt: 2500,
          deliveryDays: 2,
          revisionsAllowed: 1,
          badgeEn: '1-ON-1 STRATEGY',
          badgeBn: 'কনসালটেশন',
          isFeatured: false,
          isActive: true,
          totalOrdersCount: 16,
          ratingScore: '5.0',
          packagesJson: JSON.stringify([
            {
              tier: 'STANDARD',
              nameEn: '60-Min Strategy Audit + 30-Day Roadmap',
              nameBn: '৬০ মিনিট স্ট্র্যাটেজি সেশন + ৩০ দিনের রোডম্যাপ',
              priceBdt: 1500,
              deliveryDays: 2,
              revisions: 1,
              featuresEn: [
                'Complete Storefront & Pricing Margin Audit',
                'Winning Product Selection & Ad Budget Allocation Plan',
                'COD Return Reduction & Courier Confirmation Playbook',
              ],
              featuresBn: [
                'স্টোরফ্রন্ট ও প্রাইসিং মার্জিন অডিট',
                'উইনিং প্রোডাক্ট নির্বাচন ও বিজ্ঞাপন বাজেট পরিকল্পনা',
                'COD অর্ডার কনফার্মেশন ও রিটার্ন কমানোর গাইডলাইন',
              ],
            },
          ]),
          deliverablesJson: JSON.stringify([
            '30-Day Custom Store Growth Action Plan',
            'Product Margin & Ad Spend Calculator Sheet',
          ]),
          intakeFieldsJson: JSON.stringify([
            {
              key: 'currentMonthlyChallenge',
              labelEn: 'What is your #1 growth challenge right now?',
              labelBn: 'বর্তমানে আপনার স্টোরের প্রধান চ্যালেঞ্জ কী?',
              placeholderEn: 'e.g. Getting consistent daily orders under ৳180 ad cost per order',
              placeholderBn: 'যেমন: কম বিজ্ঞাপন খরচে প্রতিদিন নিয়মিত অর্ডার পাওয়া',
              required: true,
              type: 'textarea',
            },
          ]),
          faqsJson: JSON.stringify([]),
        },
      ])
      .returning();

    const srvMeta01 = insertedServices.find((s) => s.code === 'SRV-META-01') || insertedServices[0];
    const srvSmm02 = insertedServices.find((s) => s.code === 'SRV-SMM-02') || insertedServices[1];
    const srvMeta03 = insertedServices.find((s) => s.code === 'SRV-META-03') || insertedServices[2];

    // Seed 3 Reseller Service Orders
    const insertedServiceOrders = await db
      .insert(serviceOrders)
      .values([
        {
          orderNumber: 'XSRV-2026-801',
          resellerUid: 'usr_reseller_dhaka',
          resellerName: 'Tariqul Islam',
          resellerEmail: 'reseller@kenaxhub.bd',
          resellerPhone: '01712889900',
          storeId: 1,
          storeName: 'Dhaka Style Studio',
          serviceId: srvMeta01.id,
          serviceCode: srvMeta01.code,
          serviceTitleEn: srvMeta01.titleEn,
          serviceTitleBn: srvMeta01.titleBn,
          categorySlug: 'meta-advertising',
          selectedTier: 'STANDARD',
          packageNameEn: 'Growth Split-Test Funnel',
          packageNameBn: 'গ্রোথ A/B স্প্লিট-টেস্ট ফানেল',
          serviceFeeBdt: 2990,
          adBudgetBdt: 5000,
          totalPayableBdt: 7990,
          paymentMethod: 'BKASH',
          paymentStatus: 'VERIFIED_PAID',
          transactionId: 'BKS9048172A',
          senderPhone: '01712889900',
          orderStatus: 'IN_PROGRESS',
          intakeResponsesJson: JSON.stringify({
            fbPageUrl: 'https://facebook.com/dhakastylestudio.bd',
            targetProductUrl: 'https://kenaxhub.bd/store/dhaka-style-studio',
            targetAudienceNotes:
              'Target Inside Dhaka, Chattogram & Sylhet affluent shoppers aged 24-45 for Royal Indigo Handloom Panjabi & Jamdani Saree.',
          }),
          deliverablesReportJson: JSON.stringify([
            {
              title: 'Campaign Structure & 4 Ad Sets Activated',
              type: 'CAMPAIGN_LIVE',
              metricSummary: 'Reach: 28,450 • Link Clicks: 1,190 • CTR: 4.18% • Avg Cost/Order: ৳165',
              url: 'https://business.facebook.com/adsmanager/manage/campaigns?act=dhakastyle_2026',
              deliveredAt: '2026-10-20T14:30:00Z',
            },
          ]),
          assignedSpecialist: 'Tanvir Alam (Senior Meta Media Buyer)',
          adminNotes: 'Ad sets #2 (Dhaka Lookalike 2%) and #3 (Engaged Shoppers) are scaling at 4.6x ROAS.',
          timelineJson: JSON.stringify([
            {
              status: 'QUEUED',
              timestamp: '2026-10-19T09:15:00Z',
              note: 'Service order placed by Tariqul Islam with bKash payment TrxID BKS9048172A.',
            },
            {
              status: 'IN_PROGRESS',
              timestamp: '2026-10-19T11:40:00Z',
              note: 'Payment ৳7,990 verified by Super Admin. Assigned to Tanvir Alam (Senior Meta Media Buyer).',
            },
            {
              status: 'IN_PROGRESS',
              timestamp: '2026-10-20T14:30:00Z',
              note: 'Initial 4 split-test ad sets launched; live CTR at 4.18%.',
            },
          ]),
          estimatedDeliveryAt: new Date(Date.now() + 86400000 * 2),
        },
        {
          orderNumber: 'XSRV-2026-802',
          resellerUid: 'usr_reseller_dhaka',
          resellerName: 'Tariqul Islam',
          resellerEmail: 'reseller@kenaxhub.bd',
          resellerPhone: '01712889900',
          storeId: 1,
          storeName: 'Dhaka Style Studio',
          serviceId: srvSmm02.id,
          serviceCode: srvSmm02.code,
          serviceTitleEn: srvSmm02.titleEn,
          serviceTitleBn: srvSmm02.titleBn,
          categorySlug: 'social-media-management',
          selectedTier: 'PREMIUM',
          packageNameEn: '3-Pack Split-Test Video Bundle',
          packageNameBn: '৩টি ভিডিও অ্যাড কম্বো প্যাক (ভয়েসওভারসহ)',
          serviceFeeBdt: 3490,
          adBudgetBdt: 0,
          totalPayableBdt: 3490,
          paymentMethod: 'NAGAD',
          paymentStatus: 'VERIFIED_PAID',
          transactionId: 'NGD7731904X',
          senderPhone: '01712889900',
          orderStatus: 'DELIVERED',
          intakeResponsesJson: JSON.stringify({
            productLink: 'https://kenaxhub.bd/store/dhaka-style-studio',
            keySellingPoints:
              '100% Authentic Handloom Indigo Panjabi, Cash on Delivery nationwide, Festive offer ৳2,850.',
          }),
          deliverablesReportJson: JSON.stringify([
            {
              title: '3 Vertical (9:16) & Feed (4:5) Video Ad Creatives with Bengali Voiceover',
              type: 'CREATIVE_PACKAGE',
              metricSummary: '3 MP4 Masters (1080p 60fps) + 3 Hook Variations + Bengali SRT Captions',
              url: 'https://drive.kenaxhub.bd/creatives/XSRV-2026-802-video-bundle',
              deliveredAt: '2026-10-20T18:00:00Z',
            },
          ]),
          assignedSpecialist: 'Rashedul Hasan (Motion & Video Ad Producer)',
          adminNotes: 'All 3 hook variations delivered with studio voiceover and COD callout banner.',
          timelineJson: JSON.stringify([
            {
              status: 'QUEUED',
              timestamp: '2026-10-17T10:00:00Z',
              note: 'Service order placed via Nagad (TrxID NGD7731904X).',
            },
            {
              status: 'IN_PROGRESS',
              timestamp: '2026-10-17T13:20:00Z',
              note: 'Payment verified and voiceover script approved.',
            },
            {
              status: 'DELIVERED',
              timestamp: '2026-10-20T18:00:00Z',
              note: 'Delivered 3 completed video ad files ready for Meta Reels & Feed campaigns.',
            },
          ]),
          estimatedDeliveryAt: new Date(Date.now() - 86400000),
        },
        {
          orderNumber: 'XSRV-2026-803',
          resellerUid: 'usr_reseller_nusrat',
          resellerName: 'Nusrat Jahan',
          resellerEmail: 'nusrat@kenaxhub.bd',
          resellerPhone: '01819445566',
          storeId: 2,
          storeName: 'Nusrat Tech & Lifestyle',
          serviceId: srvMeta03.id,
          serviceCode: srvMeta03.code,
          serviceTitleEn: srvMeta03.titleEn,
          serviceTitleBn: srvMeta03.titleBn,
          categorySlug: 'meta-advertising',
          selectedTier: 'STANDARD',
          packageNameEn: 'Pixel + Server-Side CAPI Bundle',
          packageNameBn: 'পিক্সেল + সার্ভার-সাইড CAPI বান্ডেল',
          serviceFeeBdt: 3490,
          adBudgetBdt: 0,
          totalPayableBdt: 3490,
          paymentMethod: 'BKASH',
          paymentStatus: 'PENDING_VERIFICATION',
          transactionId: 'BKS8841209Q',
          senderPhone: '01819445566',
          orderStatus: 'QUEUED',
          intakeResponsesJson: JSON.stringify({
            pixelId: '884920193847512',
            storeUrl: 'https://kenaxhub.bd/store/nusrat-tech-lifestyle',
          }),
          deliverablesReportJson: JSON.stringify([]),
          assignedSpecialist: 'Xig Tracking & CAPI Engineering Team',
          adminNotes: 'Awaiting Super Admin payment verification for bKash TrxID BKS8841209Q.',
          timelineJson: JSON.stringify([
            {
              status: 'QUEUED',
              timestamp: '2026-10-21T08:30:00Z',
              note: 'Order submitted with bKash TrxID BKS8841209Q. Queued for payment verification.',
            },
          ]),
          estimatedDeliveryAt: new Date(Date.now() + 86400000 * 3),
        },
      ])
      .returning();

    const firstOrder = insertedServiceOrders[0];
    if (firstOrder) {
      await db.insert(serviceOrderMessages).values([
        {
          serviceOrderId: firstOrder.id,
          orderNumber: firstOrder.orderNumber,
          resellerUid: 'usr_reseller_dhaka',
          senderUid: 'usr_reseller_dhaka',
          senderName: 'Tariqul Islam (Dhaka Style Studio)',
          senderRole: 'RESELLER',
          message:
            'আসসালামু আলাইকুম, আমাদের রয়্যাল ইন্ডিগো পাঞ্জাবি এবং জামদানি শাড়ির ল্যান্ডিং পেজ লিংক দিয়েছি। ঢাকার ভেতরে ডেলিভারি চার্জ ফ্রি অফারটি অ্যাড কপিতে হাইলাইট করবেন প্লিজ।',
          attachmentUrl: 'https://kenaxhub.bd/store/dhaka-style-studio',
        },
        {
          serviceOrderId: firstOrder.id,
          orderNumber: firstOrder.orderNumber,
          resellerUid: 'usr_reseller_dhaka',
          senderUid: 'usr_super_admin',
          senderName: 'Tanvir Alam (Xig Meta Ads Specialist)',
          senderRole: 'ADMIN_SPECIALIST',
          message:
            'ওয়ালাইকুম আসসালাম! আপনার পেমেন্ট (৳৭,৯৯০) ভেরিফাই হয়েছে এবং ৪টি অ্যাড সেট লাইভ করা হয়েছে। প্রথম ২৪ ঘণ্টায় ৪.১৮% CTR এবং গড় অর্ডার খরচ ৳১৬৫ আসছে। ডেলিভারেবল সেকশনে লাইভ রিপোর্ট যুক্ত করা হয়েছে।',
          attachmentUrl: 'https://business.facebook.com/adsmanager/manage/campaigns?act=dhakastyle_2026',
        },
      ]);
    }

    await db.insert(notifications).values([
      {
        recipientUid: 'usr_reseller_dhaka',
        titleEn: 'Service Order XSRV-2026-801 Campaign Live (4.18% CTR)',
        titleBn: 'সার্ভিস অর্ডার XSRV-2026-801: মেটা কনভার্সন ক্যাম্পেইন লাইভ হয়েছে',
        messageEn:
          'Your Growth Split-Test Funnel campaign is now active with 4 ad sets. Check Services Hub for live ROAS metrics.',
        messageBn:
          'আপনার মেটা কনভার্সন ক্যাম্পেইনের ৪টি অ্যাড সেট চালু করা হয়েছে। সার্ভিস সেন্টারে লাইভ রিপোর্ট দেখুন।',
        category: 'SERVICE_HUB',
        isRead: false,
      },
      {
        recipientUid: 'usr_reseller_dhaka',
        titleEn: 'Service Deliverables Ready: XSRV-2026-802 Video Ad Bundle',
        titleBn: 'সার্ভিস ডেলিভারি সম্পন্ন: XSRV-2026-802 রিলস ও ভিডিও অ্যাড বান্ডেল',
        messageEn:
          '3 vertical & feed video ad creatives with Bengali voiceover have been delivered to your Services Hub.',
        messageBn:
          'বাংলা ভয়েসওভারসহ ৩টি প্রফেশনাল ভিডিও অ্যাড ডেলিভারি করা হয়েছে। সার্ভিস সেন্টার থেকে ডাউনলোড করুন।',
        category: 'SERVICE_HUB',
        isRead: false,
      },
    ]);

    await db.insert(cartActivities).values([
      {
        storeId: 1,
        resellerUid: 'usr_reseller_dhaka',
        productId: 1,
        productTitle: 'Royal Indigo Handloom Cotton Panjabi',
        productImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b',
        selectedVariant: 'Size L',
        quantity: 2,
        unitPriceBdt: 2850,
        sessionId: 'sess_dhaka_101',
        customerName: 'Sumi Akter',
        customerPhone: '01819223344',
        actionType: 'ADD_TO_CART',
      },
      {
        storeId: 1,
        resellerUid: 'usr_reseller_dhaka',
        productId: 2,
        productTitle: 'Handcrafted Jamdani Silk Saree',
        productImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c',
        selectedVariant: 'Standard',
        quantity: 1,
        unitPriceBdt: 6850,
        sessionId: 'sess_dhaka_102',
        customerName: 'Rafiqul Islam',
        customerPhone: '01711223344',
        actionType: 'ADD_TO_CART',
      },
    ]);

    await db.insert(wishlistActivities).values([
      {
        storeId: 1,
        resellerUid: 'usr_reseller_dhaka',
        productId: 2,
        productTitle: 'Handcrafted Jamdani Silk Saree',
        productImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c',
        selectedVariant: 'Standard',
        unitPriceBdt: 6850,
        sessionId: 'sess_dhaka_102',
        customerName: 'Rafiqul Islam',
        customerPhone: '01711223344',
        actionType: 'ADD_TO_WISHLIST',
      },
      {
        storeId: 1,
        resellerUid: 'usr_reseller_dhaka',
        productId: 3,
        productTitle: 'Genuine Leather Messenger Executive Bag',
        productImage: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa',
        selectedVariant: 'Brown Leather',
        unitPriceBdt: 4250,
        sessionId: 'sess_dhaka_103',
        customerName: 'Tanvir Hossain',
        customerPhone: '01912887766',
        actionType: 'FAVORITED',
      },
    ]);

    console.log('XIG Services Hub & Sales Activity seed completed.');
  } catch (err) {
    console.error('Error seeding XIG Services Hub:', err);
  }
}

export async function ensureCategoriesAndBrandsSeeded() {
  try {
    const existingCats = await db.select().from(productCategories).limit(1);
    if (existingCats.length > 0) {
      return;
    }

    console.log('Seeding Product Categories, Subcategories, Child Categories & Brands...');

    // 1. Root Categories (Level 1)
    const [apparelCat] = await db
      .insert(productCategories)
      .values({
        slug: 'apparel-fashion',
        nameEn: 'Apparel & Fashion',
        nameBn: 'পোশাক ও ফ্যাশন',
        level: 'CATEGORY',
        iconName: 'Shirt',
        descriptionEn: 'Premium traditional and contemporary clothing for men, women, and youth',
        descriptionBn: 'উৎসব ও প্রাত্যহিক জীবনের আধুনিক ও আভিজাত্যময় পোশাক সম্ভার',
        displayOrder: 1,
        isActive: true,
      })
      .returning();

    const [electronicsCat] = await db
      .insert(productCategories)
      .values({
        slug: 'electronics-gadgets',
        nameEn: 'Electronics & Gadgets',
        nameBn: 'ইলেকট্রনিক্স ও গ্যাজেট',
        level: 'CATEGORY',
        iconName: 'Smartphone',
        descriptionEn: 'Smart devices, audio peripherals, and everyday tech accessories',
        descriptionBn: 'সর্বাধুনিক স্মার্ট গ্যাজেট, ব্লুটুথ অডিও এবং টেকনোলজি অ্যাক্সেসরিজ',
        displayOrder: 2,
        isActive: true,
      })
      .returning();

    const [leatherCat] = await db
      .insert(productCategories)
      .values({
        slug: 'leather-lifestyle',
        nameEn: 'Leather & Lifestyle',
        nameBn: 'লেদার ও লাইফস্টাইল',
        level: 'CATEGORY',
        iconName: 'Briefcase',
        descriptionEn: 'Genuine artisan leather bags, wallets, footwear, and accessories',
        descriptionBn: '১০০% খাঁটি চামড়ার তৈরি এক্সিকিউটিভ ব্যাগ, ওয়ালেট ও ফ্যাশন গুডস',
        displayOrder: 3,
        isActive: true,
      })
      .returning();

    const [homeCat] = await db
      .insert(productCategories)
      .values({
        slug: 'home-living',
        nameEn: 'Home & Living',
        nameBn: 'হোম ও লিভিং',
        level: 'CATEGORY',
        iconName: 'Home',
        descriptionEn: 'Kitchen, dining, handcrafted home decor, and heritage ceramics',
        descriptionBn: 'গৃহসজ্জা, কিচেনওয়্যার এবং ঐতিহ্যবাহী হস্তশিল্পের সমাহার',
        displayOrder: 4,
        isActive: true,
      })
      .returning();

    // 2. Subcategories (Level 2)
    const [menswearSub] = await db
      .insert(productCategories)
      .values({
        slug: 'menswear',
        nameEn: 'Menswear & Ethnic',
        nameBn: 'ছেলেদের পোশাক ও ঐতিহ্য',
        level: 'SUBCATEGORY',
        parentId: apparelCat.id,
        iconName: 'Shirt',
        descriptionEn: 'Panjabi, kurtas, polo shirts, and formal wear for gentlemen',
        descriptionBn: 'উৎসবের পাঞ্জাবি, কাবলি, ক্যাজুয়াল পোলো এবং ফরমাল আউটফিট',
        displayOrder: 1,
        isActive: true,
      })
      .returning();

    const [womenswearSub] = await db
      .insert(productCategories)
      .values({
        slug: 'womenswear',
        nameEn: 'Womenswear & Sarees',
        nameBn: 'মেয়েদের পোশাক ও শাড়ি',
        level: 'SUBCATEGORY',
        parentId: apparelCat.id,
        iconName: 'Sparkles',
        descriptionEn: 'Jamdani, muslin sarees, salwar kameez, and party wear',
        descriptionBn: 'জামদানি শাড়ি, সিল্ক, পার্টি গাউন এবং আরামদায়ক কুর্তি',
        displayOrder: 2,
        isActive: true,
      })
      .returning();

    const [audioSub] = await db
      .insert(productCategories)
      .values({
        slug: 'audio-sound',
        nameEn: 'Audio & Acoustics',
        nameBn: 'অডিও ও সাউন্ড সিস্টেম',
        level: 'SUBCATEGORY',
        parentId: electronicsCat.id,
        iconName: 'Headphones',
        descriptionEn: 'TWS earbuds, ANC studio headphones, and portable speakers',
        descriptionBn: 'হাইডেলিভারি ইয়ারবাডস, ওয়্যারলেস হেডফোন এবং ব্লুটুথ স্পিকার',
        displayOrder: 1,
        isActive: true,
      })
      .returning();

    const [leatherBagsSub] = await db
      .insert(productCategories)
      .values({
        slug: 'leather-bags-accessories',
        nameEn: 'Bags & Accessories',
        nameBn: 'ব্যাগ ও পার্সোনাল অ্যাক্সেসরিজ',
        level: 'SUBCATEGORY',
        parentId: leatherCat.id,
        iconName: 'Briefcase',
        descriptionEn: 'Messenger bags, backpacks, travel duffels, and belts',
        descriptionBn: 'অফিসিয়াল ব্রিফকেস, ব্যাকপ্যাক ও প্রিমিয়াম লেদার বেল্ট',
        displayOrder: 1,
        isActive: true,
      })
      .returning();

    // 3. Child Categories (Level 3)
    await db.insert(productCategories).values([
      {
        slug: 'royal-panjabi',
        nameEn: 'Royal Zari & Cotton Panjabi',
        nameBn: 'রাজকীয় জারি ও সুতি পাঞ্জাবি',
        level: 'CHILD_CATEGORY',
        parentId: menswearSub.id,
        grandParentId: apparelCat.id,
        iconName: 'Tag',
        displayOrder: 1,
        isActive: true,
      },
      {
        slug: 'polo-tshirts',
        nameEn: 'Premium Pique Polo',
        nameBn: 'প্রিমিয়াম পিকে পোলো টি-শার্ট',
        level: 'CHILD_CATEGORY',
        parentId: menswearSub.id,
        grandParentId: apparelCat.id,
        iconName: 'Tag',
        displayOrder: 2,
        isActive: true,
      },
      {
        slug: 'dhakai-jamdani',
        nameEn: 'Dhakai Handloom Jamdani',
        nameBn: 'ঐতিহ্যবাহী ঢাকাই জামদানি',
        level: 'CHILD_CATEGORY',
        parentId: womenswearSub.id,
        grandParentId: apparelCat.id,
        iconName: 'Tag',
        displayOrder: 1,
        isActive: true,
      },
      {
        slug: 'tws-wireless-earbuds',
        nameEn: 'TWS Gaming & ANC Earbuds',
        nameBn: 'টিডব্লিউএস নয়েজ ক্যানসেলিং ইয়ারবাডস',
        level: 'CHILD_CATEGORY',
        parentId: audioSub.id,
        grandParentId: electronicsCat.id,
        iconName: 'Tag',
        displayOrder: 1,
        isActive: true,
      },
      {
        slug: 'executive-briefcases',
        nameEn: 'Executive Laptop Briefcases',
        nameBn: 'এক্সিকিউটিভ ল্যাপটপ ব্রিফকেস',
        level: 'CHILD_CATEGORY',
        parentId: leatherBagsSub.id,
        grandParentId: leatherCat.id,
        iconName: 'Tag',
        displayOrder: 1,
        isActive: true,
      },
    ]);

    // 4. Seed Verified Brands
    await db.insert(productBrands).values([
      {
        slug: 'dhaka-style-studio',
        name: 'Dhaka Style Studio',
        nameBn: 'ঢাকা স্টাইল স্টুডিও',
        logoUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=120&auto=format&fit=crop&q=80',
        origin: 'Bangladesh',
        description: 'Bespoke handloom panjabis, ethnic kurtas, and fine woven festive wear.',
        isActive: true,
      },
      {
        slug: 'aarong-artisans',
        name: 'Aarong Artisans',
        nameBn: 'আড়ং কারুশিল্পী',
        logoUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=120&auto=format&fit=crop&q=80',
        origin: 'Bangladesh',
        description: 'Authentic Bangladeshi heritage crafts, muslin jamdanis, and folk ceramics.',
        isActive: true,
      },
      {
        slug: 'apex-footwear',
        name: 'Apex Heritage',
        nameBn: 'এপেক্স হেরিটেজ',
        logoUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=120&auto=format&fit=crop&q=80',
        origin: 'Bangladesh',
        description: 'Handcrafted full-grain leather accessories, executive briefcases, and footwear.',
        isActive: true,
      },
      {
        slug: 'walton-tech',
        name: 'Walton DigiTech',
        nameBn: 'ওয়ালটন ডিজিটেক',
        logoUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=120&auto=format&fit=crop&q=80',
        origin: 'Bangladesh',
        description: 'Pioneering electronics, smart wearables, and acoustics engineered in Bangladesh.',
        isActive: true,
      },
      {
        slug: 'yellow-fashion',
        name: 'Yellow Craft',
        nameBn: 'ইয়েলো ক্রাফট',
        logoUrl: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=120&auto=format&fit=crop&q=80',
        origin: 'Bangladesh',
        description: 'Contemporary youth streetwear, premium pique polos, and casual denim.',
        isActive: true,
      },
    ]);

    // 5. Seed Initial Category Requests from Resellers
    await db.insert(categoryRequests).values([
      {
        resellerUid: 'usr_reseller_dhaka',
        resellerName: 'Karim Ahmed',
        resellerEmail: 'reseller@kenax.com.bd',
        storeId: 1,
        storeName: 'Dhaka Heritage Store',
        requestType: 'SUBCATEGORY',
        suggestedNameEn: 'Baby & Kids Festive Wear',
        suggestedNameBn: 'শিশুদের উৎসবের পোশাক',
        parentCategoryId: apparelCat.id,
        parentCategoryName: 'Apparel & Fashion',
        reason: 'বাচ্চাদের সুতি পাঞ্জাবি ও ফ্রক প্রচুর ডিমান্ডে আছে। স্টোরে আলাদা সাব-ক্যাটাগরি প্রয়োজন।',
        status: 'PENDING',
        adminNotes: 'In review by catalog merchandising team for upcoming Eid campaign.',
      },
      {
        resellerUid: 'usr_reseller_ctg',
        resellerName: 'Nusrat Jahan',
        resellerEmail: 'nusrat@ctgfashion.com',
        storeId: 2,
        storeName: 'Chittagong Style Port',
        requestType: 'CATEGORY',
        suggestedNameEn: 'Organic Foods & Honey',
        suggestedNameBn: 'অর্গানিক খাদ্য ও সুন্দরবনের মধু',
        reason: 'সুন্দরবনের প্রাকৃতিক মধু ও খাঁটি গাওয়া ঘি বিক্রি করার জন্য নতুন প্রধান ক্যাটাগরি তৈরি করতে অনুরোধ করছি।',
        status: 'PENDING',
      },
    ]);

    console.log('Product Categories, Brands & Reseller Requests seed completed successfully.');
  } catch (err) {
    console.error('Error seeding categories and brands:', err);
  }
}

export async function ensureDealerManagementSeeded() {
  try {
    const existingDealers = await db.select().from(dealers).where(eq(dealers.resellerUid, 'PLATFORM_ADMIN')).limit(1);
    if (existingDealers.length === 0) {
      console.log('Seeding Dealer Management System initial records...');

      // 1. Seed 4 Wholesale Suppliers / Dealers
    const seededDealers = await db
      .insert(dealers)
      .values([
        {
          resellerUid: 'PLATFORM_ADMIN',
          dealerCode: 'DLR-2026-001',
          name: 'Dhaka Textile & Muslin Mills Ltd',
          contactPerson: 'Alhaj Rafiqul Islam',
          phone: '01711223344',
          altPhone: '01911223344',
          whatsapp: '01711223344',
          email: 'sales@dhakamuslin.com',
          businessAddress: 'Shop 12-14, Islampur Wholesale Cloth Market',
          areaCity: 'Dhaka',
          territory: 'Old Dhaka Hub',
          businessType: 'MANUFACTURER',
          category: 'FASHION',
          tier: 'PLATINUM',
          commissionRatePercent: 12,
          paymentTerms: 'NET_30',
          defaultDueDays: 30,
          openingBalanceBdt: 15000,
          status: 'ACTIVE',
          isArchived: false,
          notes: 'Direct manufacturer of traditional Dhakai Muslin & Premium Jamdani Sarees.',
        },
        {
          resellerUid: 'PLATFORM_ADMIN',
          dealerCode: 'DLR-2026-002',
          name: 'Bengal Electronics & Gadget Hub',
          contactPerson: 'Mahmud Hasan',
          phone: '01819556677',
          altPhone: '01619556677',
          whatsapp: '01819556677',
          email: 'info@bengalelectronics.bd',
          businessAddress: 'Level 4, Multiplan Center, Elephant Road',
          areaCity: 'Dhaka',
          territory: 'New Market / Dhanmondi',
          businessType: 'DIRECT_IMPORTER',
          category: 'ELECTRONICS',
          tier: 'GOLD',
          commissionRatePercent: 15,
          paymentTerms: 'NET_15',
          defaultDueDays: 15,
          openingBalanceBdt: 25000,
          status: 'ACTIVE',
          isArchived: false,
          notes: 'Imports authentic smart watches, wireless earbuds, and accessories directly from Shenzhen.',
        },
        {
          resellerUid: 'PLATFORM_ADMIN',
          dealerCode: 'DLR-2026-003',
          name: 'Chittagong Port Gadget Agencies',
          contactPerson: 'Tariqul Anam',
          phone: '01788990011',
          whatsapp: '01788990011',
          email: 'tariq@ctggadgethub.com',
          businessAddress: 'Plot 4, Agrabad Commercial Area',
          areaCity: 'Chittagong',
          territory: 'Agrabad / Port Hub',
          businessType: 'DISTRIBUTOR',
          category: 'ELECTRONICS',
          tier: 'SILVER',
          commissionRatePercent: 10,
          paymentTerms: 'NET_30',
          defaultDueDays: 30,
          openingBalanceBdt: 10000,
          status: 'ACTIVE',
          isArchived: false,
          notes: 'Major regional distributor for fast chargers, cables, and power banks.',
        },
        {
          resellerUid: 'PLATFORM_ADMIN',
          dealerCode: 'DLR-2026-004',
          name: 'Apex Footwear & Leather Crafters',
          contactPerson: 'Kamrul Hasan',
          phone: '01922334455',
          whatsapp: '01922334455',
          email: 'orders@apexfootwear-hub.com',
          businessAddress: 'Plot 88, Hazaribagh Tannery Zone',
          areaCity: 'Dhaka',
          territory: 'Hazaribagh Hub',
          businessType: 'MANUFACTURER',
          category: 'FASHION',
          tier: 'GOLD',
          commissionRatePercent: 14,
          paymentTerms: 'NET_45',
          defaultDueDays: 45,
          openingBalanceBdt: 0,
          status: 'ACTIVE',
          isArchived: false,
          notes: 'Hand-stitched genuine leather executive shoes and sneakers.',
        },
      ])
      .returning();

    const d1 = seededDealers[0];
    const d2 = seededDealers[1];
    const d3 = seededDealers[2];

    // 2. Seed Initial Purchase Orders
    const seededPOs = await db
      .insert(purchaseOrders)
      .values([
        {
          poNumber: 'PO-2026-0001',
          dealerId: d1.id,
          orderDate: new Date('2026-10-10T10:00:00Z'),
          expectedDeliveryDate: new Date('2026-10-18T10:00:00Z'),
          status: 'PARTIALLY_RECEIVED',
          itemsJson: JSON.stringify([
            {
              productId: 1,
              productName: 'Dhakai Muslin Plum Jamdani Saree',
              sku: 'DSS-OWN-JMD01',
              quantity: 20,
              unitPurchaseCostBdt: 3200,
              subtotalBdt: 64000,
            },
          ]),
          subtotalBdt: 64000,
          discountBdt: 2000,
          additionalChargesBdt: 500,
          taxBdt: 0,
          grandTotalBdt: 62500,
          paidAmountBdt: 30000,
          dueAmountBdt: 32500,
          notes: 'Initial festival inventory batch for verified reseller storefronts.',
          createdBy: 'Super Admin',
        },
        {
          poNumber: 'PO-2026-0002',
          dealerId: d2.id,
          orderDate: new Date('2026-10-15T12:00:00Z'),
          expectedDeliveryDate: new Date('2026-10-20T12:00:00Z'),
          status: 'RECEIVED',
          itemsJson: JSON.stringify([
            {
              productId: 4,
              productName: 'HiFuture Ultra AMOLED Calling Smartwatch',
              sku: 'HFT-SW-001',
              quantity: 30,
              unitPurchaseCostBdt: 1850,
              subtotalBdt: 55500,
            },
          ]),
          subtotalBdt: 55500,
          discountBdt: 1500,
          additionalChargesBdt: 0,
          taxBdt: 0,
          grandTotalBdt: 54000,
          paidAmountBdt: 54000,
          dueAmountBdt: 0,
          notes: 'Official warranty distributor batch. Fully paid.',
          createdBy: 'Super Admin',
        },
        {
          poNumber: 'PO-2026-0003',
          dealerId: d3.id,
          orderDate: new Date('2026-10-22T14:00:00Z'),
          expectedDeliveryDate: new Date('2026-10-28T14:00:00Z'),
          status: 'ORDERED',
          itemsJson: JSON.stringify([
            {
              productId: 5,
              productName: 'Fast Charging Power Bank 20000mAh',
              sku: 'PWR-BNK-20K',
              quantity: 40,
              unitPurchaseCostBdt: 1100,
              subtotalBdt: 44000,
            },
          ]),
          subtotalBdt: 44000,
          discountBdt: 0,
          additionalChargesBdt: 800,
          taxBdt: 0,
          grandTotalBdt: 44800,
          paidAmountBdt: 0,
          dueAmountBdt: 44800,
          notes: 'Pre-ordered for upcoming Winter Campaign.',
          createdBy: 'Super Admin',
        },
      ])
      .returning();

    const po1 = seededPOs[0];
    const po2 = seededPOs[1];

    // 3. Seed Product Receiving records (Inventory integration)
    await db.insert(purchaseReceivings).values([
      {
        receivingNumber: 'RCV-2026-0001',
        purchaseOrderId: po1.id,
        dealerId: d1.id,
        productId: 1,
        productName: 'Dhakai Muslin Plum Jamdani Saree',
        sku: 'DSS-OWN-JMD01',
        orderedQuantity: 20,
        previouslyReceivedQuantity: 0,
        newlyReceivedQuantity: 12,
        damagedQuantity: 1,
        acceptedQuantity: 11, // 11 added to stock, 1 rejected
        receivingDate: new Date('2026-10-18T11:00:00Z'),
        receivedBy: 'Warehouse Inspector (Super Admin)',
        notes: '1 unit rejected due to border tear. 11 accepted units added to inventory.',
      },
      {
        receivingNumber: 'RCV-2026-0002',
        purchaseOrderId: po2.id,
        dealerId: d2.id,
        productId: 4,
        productName: 'HiFuture Ultra AMOLED Calling Smartwatch',
        sku: 'HFT-SW-001',
        orderedQuantity: 30,
        previouslyReceivedQuantity: 0,
        newlyReceivedQuantity: 30,
        damagedQuantity: 0,
        acceptedQuantity: 30,
        receivingDate: new Date('2026-10-20T14:30:00Z'),
        receivedBy: 'Central Hub Receiving Staff',
        notes: 'Full shipment verified with serial barcode scan. 30 units added to warehouse.',
      },
    ]);

    // 4. Seed Dealer Payments
    await db.insert(dealerPayments).values([
      {
        paymentNumber: 'PAY-2026-0001',
        dealerId: d1.id,
        purchaseOrderId: po1.id,
        paymentDate: new Date('2026-10-18T16:00:00Z'),
        paymentAmountBdt: 30000,
        paymentMethod: 'BANK_TRANSFER',
        transactionReference: 'EBL-TRX-8849120',
        paymentNotes: 'Partial payment against invoice #PO-2026-0001.',
        recordedBy: 'Super Admin',
        paymentStatus: 'COMPLETED',
      },
      {
        paymentNumber: 'PAY-2026-0002',
        dealerId: d2.id,
        purchaseOrderId: po2.id,
        paymentDate: new Date('2026-10-21T10:00:00Z'),
        paymentAmountBdt: 54000,
        paymentMethod: 'BKASH',
        transactionReference: 'BKSH-MER-994812',
        paymentNotes: 'Full payment settlement for PO-2026-0002.',
        recordedBy: 'Super Admin',
        paymentStatus: 'COMPLETED',
      },
      {
        paymentNumber: 'PAY-2026-0003',
        dealerId: d3.id,
        purchaseOrderId: null,
        paymentDate: new Date('2026-10-24T12:00:00Z'),
        paymentAmountBdt: 15000,
        paymentMethod: 'BANK_TRANSFER',
        transactionReference: 'CITY-CHQ-100482',
        paymentNotes: 'Advance payment cheque in clearance process.',
        recordedBy: 'Super Admin',
        paymentStatus: 'PENDING',
      },
    ]);

    // 5. Seed Dealer Due Ledger
    await db.insert(dealerLedger).values([
      {
        entryNumber: 'LED-2026-0001',
        dealerId: d1.id,
        transactionDate: new Date('2026-10-01T09:00:00Z'),
        transactionType: 'OPENING_BALANCE',
        description: 'Opening Balance for FY2026',
        debitBdt: 15000,
        creditBdt: 0,
        runningBalanceBdt: 15000,
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'LED-2026-0002',
        dealerId: d1.id,
        transactionDate: new Date('2026-10-10T10:00:00Z'),
        transactionType: 'PURCHASE',
        description: 'Purchase Order #PO-2026-0001',
        debitBdt: 62500,
        creditBdt: 0,
        runningBalanceBdt: 77500,
        referenceId: 'PO-2026-0001',
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'LED-2026-0003',
        dealerId: d1.id,
        transactionDate: new Date('2026-10-18T16:00:00Z'),
        transactionType: 'PAYMENT',
        description: 'Payment settlement via Bank #PAY-2026-0001',
        debitBdt: 0,
        creditBdt: 30000,
        runningBalanceBdt: 47500,
        referenceId: 'PAY-2026-0001',
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'LED-2026-0004',
        dealerId: d2.id,
        transactionDate: new Date('2026-10-01T09:00:00Z'),
        transactionType: 'OPENING_BALANCE',
        description: 'Opening Balance for FY2026',
        debitBdt: 25000,
        creditBdt: 0,
        runningBalanceBdt: 25000,
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'LED-2026-0005',
        dealerId: d2.id,
        transactionDate: new Date('2026-10-15T12:00:00Z'),
        transactionType: 'PURCHASE',
        description: 'Purchase Order #PO-2026-0002',
        debitBdt: 54000,
        creditBdt: 0,
        runningBalanceBdt: 79000,
        referenceId: 'PO-2026-0002',
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'LED-2026-0006',
        dealerId: d2.id,
        transactionDate: new Date('2026-10-21T10:00:00Z'),
        transactionType: 'PAYMENT',
        description: 'Payment settlement via bKash #PAY-2026-0002',
        debitBdt: 0,
        creditBdt: 54000,
        runningBalanceBdt: 25000,
        referenceId: 'PAY-2026-0002',
        recordedBy: 'Super Admin',
      },
    ]);

    // 6. Seed Dealer Invoices & Documents
    await db.insert(dealerDocuments).values([
      {
        documentNumber: 'DOC-2026-0001',
        dealerId: d1.id,
        purchaseOrderId: po1.id,
        documentType: 'INVOICE',
        originalFileName: 'DhakaMuslin_Invoice_PO1.pdf',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600',
        fileSize: 245000,
        uploadedBy: 'Super Admin',
        notes: 'Original supplier bill and VAT challan Mushak-6.3',
      },
      {
        documentNumber: 'DOC-2026-0002',
        dealerId: d2.id,
        purchaseOrderId: po2.id,
        documentType: 'PAYMENT_RECEIPT',
        originalFileName: 'BengalElec_PaymentProof_EBL.png',
        fileUrl: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=600',
        fileSize: 128000,
        uploadedBy: 'Super Admin',
        notes: 'Bank transfer acknowledgment slip',
      },
    ]);

    // 7. Seed Dealer Returns & Claims
    await db.insert(dealerReturns).values([
      {
        returnNumber: 'RET-2026-0001',
        dealerId: d1.id,
        purchaseOrderId: po1.id,
        productId: 1,
        productName: 'Dhakai Muslin Plum Jamdani Saree',
        sku: 'DSS-OWN-JMD01',
        quantity: 1,
        returnReason: 'Weaving defect & torn fabric border',
        defectDescription: 'Border yarn torn upon arrival inspection. Unfit for retail dispatch.',
        requestedRefundBdt: 3200,
        returnStatus: 'APPROVED',
        approvedAdjustmentBdt: 3200,
        resolutionNotes: 'Credited against invoice payable in next billing cycle.',
        approvedBy: 'Super Admin',
      },
    ]);

    // 8. Seed Audit Logs
    await db.insert(dealerAuditLogs).values([
      {
        dealerId: d1.id,
        action: 'DEALER_CREATED',
        performedBy: 'Super Admin',
        details: 'Initial wholesale dealer registered in KenaX Admin Platform.',
      },
      {
        dealerId: d1.id,
        action: 'PURCHASE_ORDER_CREATED',
        performedBy: 'Super Admin',
        details: 'Created Purchase Order #PO-2026-0001 for 20 units.',
      },
      {
        dealerId: d1.id,
        action: 'PRODUCTS_RECEIVED',
        performedBy: 'Super Admin',
        details: 'Received 12 units (11 accepted, 1 damaged rejected). Stock updated.',
      },
    ]);

      console.log('Dealer Management System seed completed successfully.');
    }

    // Seed demo dealers for usr_reseller_dhaka if none exist
    const dhakaDealers = await db.select().from(dealers).where(eq(dealers.resellerUid, 'usr_reseller_dhaka')).limit(1);
    if (dhakaDealers.length === 0) {
      console.log('Seeding demo dealers for reseller usr_reseller_dhaka...');
      const [dd1, dd2] = await db
        .insert(dealers)
        .values([
          {
            resellerUid: 'usr_reseller_dhaka',
            dealerCode: 'DLR-DHK-001',
            name: 'Dhaka Textile & Muslin Mills Ltd',
            contactPerson: 'Alhaj Rafiqul Islam',
            phone: '01711223344',
            altPhone: '01911223344',
            whatsapp: '01711223344',
            email: 'sales@dhakamuslin.com',
            businessAddress: 'Shop 12-14, Islampur Wholesale Cloth Market',
            areaCity: 'Dhaka',
            territory: 'Old Dhaka Hub',
            businessType: 'MANUFACTURER',
            category: 'FASHION',
            tier: 'PLATINUM',
            commissionRatePercent: 12,
            paymentTerms: 'NET_30',
            defaultDueDays: 30,
            openingBalanceBdt: 15000,
            status: 'ACTIVE',
            isArchived: false,
            notes: 'Direct manufacturer of traditional Dhakai Muslin & Premium Jamdani Sarees.',
          },
          {
            resellerUid: 'usr_reseller_dhaka',
            dealerCode: 'DLR-DHK-002',
            name: 'Bengal Electronics & Gadget Hub',
            contactPerson: 'Mahmud Hasan',
            phone: '01819556677',
            altPhone: '01619556677',
            whatsapp: '01819556677',
            email: 'info@bengalelectronics.bd',
            businessAddress: 'Level 4, Multiplan Center, Elephant Road',
            areaCity: 'Dhaka',
            territory: 'New Market / Dhanmondi',
            businessType: 'DIRECT_IMPORTER',
            category: 'ELECTRONICS',
            tier: 'GOLD',
            commissionRatePercent: 15,
            paymentTerms: 'NET_15',
            defaultDueDays: 15,
            openingBalanceBdt: 25000,
            status: 'ACTIVE',
            isArchived: false,
            notes: 'Imports authentic smart watches, wireless earbuds, and accessories directly.',
          },
        ])
        .returning();

      const [dpo1] = await db
        .insert(purchaseOrders)
        .values([
          {
            poNumber: 'PO-DHK-0001',
            dealerId: dd1.id,
            orderDate: new Date('2026-10-10T10:00:00Z'),
            expectedDeliveryDate: new Date('2026-10-18T10:00:00Z'),
            status: 'PARTIALLY_RECEIVED',
            itemsJson: JSON.stringify([
              {
                productId: 1,
                productName: 'Dhakai Muslin Plum Jamdani Saree',
                sku: 'DSS-OWN-JMD01',
                quantity: 20,
                unitPurchaseCostBdt: 3200,
                subtotalBdt: 64000,
              },
            ]),
            subtotalBdt: 64000,
            discountBdt: 2000,
            additionalChargesBdt: 500,
            taxBdt: 0,
            grandTotalBdt: 62500,
            paidAmountBdt: 30000,
            dueAmountBdt: 32500,
            notes: 'Festival inventory batch for Dhaka Style Studio.',
            createdBy: 'Tariqul Islam',
          },
        ])
        .returning();

      await db.insert(dealerPayments).values([
        {
          paymentNumber: 'PAY-DHK-0001',
          dealerId: dd1.id,
          purchaseOrderId: dpo1.id,
          paymentDate: new Date('2026-10-18T16:00:00Z'),
          paymentAmountBdt: 30000,
          paymentMethod: 'BANK_TRANSFER',
          transactionReference: 'EBL-TRX-8849120',
          paymentNotes: 'Partial payment against invoice #PO-DHK-0001.',
          recordedBy: 'Tariqul Islam',
          paymentStatus: 'COMPLETED',
        },
      ]);

      await db.insert(dealerLedger).values([
        {
          entryNumber: 'LED-DHK-0001',
          dealerId: dd1.id,
          transactionDate: new Date('2026-10-01T09:00:00Z'),
          transactionType: 'OPENING_BALANCE',
          description: 'Opening Balance for FY2026',
          debitBdt: 15000,
          creditBdt: 0,
          runningBalanceBdt: 15000,
          recordedBy: 'Tariqul Islam',
        },
        {
          entryNumber: 'LED-DHK-0002',
          dealerId: dd1.id,
          transactionDate: new Date('2026-10-10T10:00:00Z'),
          transactionType: 'PURCHASE',
          description: 'Purchase Order #PO-DHK-0001',
          debitBdt: 62500,
          creditBdt: 0,
          runningBalanceBdt: 77500,
          referenceId: 'PO-DHK-0001',
          recordedBy: 'Tariqul Islam',
        },
        {
          entryNumber: 'LED-DHK-0003',
          dealerId: dd1.id,
          transactionDate: new Date('2026-10-18T16:00:00Z'),
          transactionType: 'PAYMENT',
          description: 'Payment settlement via Bank #PAY-DHK-0001',
          debitBdt: 0,
          creditBdt: 30000,
          runningBalanceBdt: 47500,
          referenceId: 'PAY-DHK-0001',
          recordedBy: 'Tariqul Islam',
        },
        {
          entryNumber: 'LED-DHK-0004',
          dealerId: dd2.id,
          transactionDate: new Date('2026-10-01T09:00:00Z'),
          transactionType: 'OPENING_BALANCE',
          description: 'Opening Balance for FY2026',
          debitBdt: 25000,
          creditBdt: 0,
          runningBalanceBdt: 25000,
          recordedBy: 'Tariqul Islam',
        },
      ]);
    }
  } catch (err) {
    console.error('Error seeding dealer management system:', err);
  }
}

export async function ensureSupplierManagementSeeded() {
  try {
    const existingSuppliers = await db.select().from(suppliers).where(eq(suppliers.resellerUid, 'PLATFORM_ADMIN')).limit(1);
    if (existingSuppliers.length === 0) {
      console.log('Seeding Supplier Management Module initial data...');

    // 1. Seed Suppliers
    const [s1, s2, s3] = await db
      .insert(suppliers)
      .values([
        {
          resellerUid: 'PLATFORM_ADMIN',
          supplierCode: 'SUP-2026-0001',
          name: 'Apex Leather & Footwear Sourcing',
          contactPerson: 'Mr. Anisur Rahman',
          phone: '+8801711223344',
          altPhone: '+8801811223344',
          whatsapp: '+8801711223344',
          email: 'sourcing@apexleather.com.bd',
          websiteUrl: 'https://apexfootwear.com',
          address: 'Plot 12, Sector 1, Uttara Industrial Area',
          cityHub: 'Dhaka',
          supplierType: 'MANUFACTURER',
          category: 'FOOTWEAR_LEATHER',
          paymentTerms: 'NET_30',
          minOrderQuantity: 10,
          expectedDeliveryDays: 5,
          openingBalanceBdt: 35000,
          rating: '4.9',
          notes: 'Primary manufacturer for genuine leather footwear and accessories.',
          status: 'ACTIVE',
        },
        {
          resellerUid: 'PLATFORM_ADMIN',
          supplierCode: 'SUP-2026-0002',
          name: 'Square Textile Fabrics Sourcing Ltd',
          contactPerson: 'Kazi Mahbubul Alam',
          phone: '+8801911334455',
          altPhone: '+8801611334455',
          whatsapp: '+8801911334455',
          email: 'fabrics@squaregroup.com',
          websiteUrl: 'https://squaretextile.com.bd',
          address: 'Square Centre, 48 Mohakhali C/A',
          cityHub: 'Gazipur',
          supplierType: 'DIRECT_IMPORTER',
          category: 'FABRICS_FASHION',
          paymentTerms: 'NET_15',
          minOrderQuantity: 50,
          expectedDeliveryDays: 3,
          openingBalanceBdt: 0,
          rating: '5.0',
          notes: 'Premium cotton fabric and organic linen supplier.',
          status: 'ACTIVE',
        },
        {
          resellerUid: 'PLATFORM_ADMIN',
          supplierCode: 'SUP-2026-0003',
          name: 'Walton Industrial Tech Importers',
          contactPerson: 'Tanvir Hossain',
          phone: '+8801811445566',
          whatsapp: '+8801811445566',
          email: 'b2b@waltonbd.com',
          websiteUrl: 'https://waltonbd.com',
          address: 'Walton Corporate Office, Plot 1088, Block I, Bashundhara',
          cityHub: 'Chittagong',
          supplierType: 'DISTRIBUTOR',
          category: 'ELECTRONICS',
          paymentTerms: 'ADVANCE',
          minOrderQuantity: 5,
          expectedDeliveryDays: 7,
          openingBalanceBdt: 12000,
          rating: '4.8',
          notes: 'Direct factory distributor for smart home appliances.',
          status: 'ACTIVE',
        },
      ])
      .returning();

    // 2. Seed Supplier Purchase Orders
    const [spo1, spo2] = await db
      .insert(supplierPurchaseOrders)
      .values([
        {
          poNumber: 'SPO-2026-0001',
          supplierId: s1.id,
          orderDate: new Date('2026-10-10T10:00:00Z'),
          expectedDeliveryDate: new Date('2026-10-16T10:00:00Z'),
          status: 'PARTIALLY_RECEIVED',
          itemsJson: JSON.stringify([
            {
              productId: 1,
              productName: 'Apex Genuine Executive Leather Belt',
              sku: 'APX-LBR-BLT01',
              quantity: 50,
              unitCost: 1200,
              total: 60000,
              receivedQuantity: 30,
            },
          ]),
          subtotalBdt: 60000,
          discountBdt: 2000,
          additionalChargesBdt: 1000,
          taxBdt: 0,
          grandTotalBdt: 59000,
          paidAmountBdt: 30000,
          dueAmountBdt: 29000,
          notes: 'Sourcing purchase for upcoming festive campaign stock.',
          createdBy: 'Super Admin',
        },
        {
          poNumber: 'SPO-2026-0002',
          supplierId: s2.id,
          orderDate: new Date('2026-10-14T11:00:00Z'),
          expectedDeliveryDate: new Date('2026-10-18T11:00:00Z'),
          status: 'RECEIVED',
          itemsJson: JSON.stringify([
            {
              productId: 2,
              productName: 'Square Premium Organic Cotton Yarn (100m Roll)',
              sku: 'SQR-YRN-ORG02',
              quantity: 20,
              unitCost: 2500,
              total: 50000,
              receivedQuantity: 20,
            },
          ]),
          subtotalBdt: 50000,
          discountBdt: 0,
          additionalChargesBdt: 500,
          taxBdt: 0,
          grandTotalBdt: 50500,
          paidAmountBdt: 50500,
          dueAmountBdt: 0,
          notes: 'Complete delivery fulfilled on time.',
          createdBy: 'Super Admin',
        },
      ])
      .returning();

    // 3. Seed Supplier Goods Receivings
    await db.insert(supplierPurchaseReceivings).values([
      {
        receivingNumber: 'SRCV-2026-0001',
        supplierPurchaseOrderId: spo1.id,
        supplierId: s1.id,
        productId: 1,
        productName: 'Apex Genuine Executive Leather Belt',
        sku: 'APX-LBR-BLT01',
        orderedQuantity: 50,
        previouslyReceivedQuantity: 0,
        newlyReceivedQuantity: 30,
        damagedQuantity: 2,
        acceptedQuantity: 28,
        receivingDate: new Date('2026-10-15T14:00:00Z'),
        receivedBy: 'Super Admin',
        notes: 'First batch received. 2 belts had buckle scratches (damaged rejected). 28 added to stock.',
      },
      {
        receivingNumber: 'SRCV-2026-0002',
        supplierPurchaseOrderId: spo2.id,
        supplierId: s2.id,
        productId: 2,
        productName: 'Square Premium Organic Cotton Yarn (100m Roll)',
        sku: 'SQR-YRN-ORG02',
        orderedQuantity: 20,
        previouslyReceivedQuantity: 0,
        newlyReceivedQuantity: 20,
        damagedQuantity: 0,
        acceptedQuantity: 20,
        receivingDate: new Date('2026-10-17T11:00:00Z'),
        receivedBy: 'Super Admin',
        notes: '100% accepted without defects.',
      },
    ]);

    // 4. Seed Supplier Payments
    const [spay1] = await db
      .insert(supplierPayments)
      .values([
        {
          paymentNumber: 'SPAY-2026-0001',
          supplierId: s1.id,
          supplierPurchaseOrderId: spo1.id,
          paymentDate: new Date('2026-10-16T15:00:00Z'),
          paymentAmountBdt: 30000,
          paymentMethod: 'BANK_TRANSFER',
          transactionReference: 'EBL-TRX-88273910',
          paymentNotes: 'Partial payment against SPO-2026-0001.',
          recordedBy: 'Super Admin',
          paymentStatus: 'COMPLETED',
        },
        {
          paymentNumber: 'SPAY-2026-0002',
          supplierId: s2.id,
          supplierPurchaseOrderId: spo2.id,
          paymentDate: new Date('2026-10-18T09:00:00Z'),
          paymentAmountBdt: 50500,
          paymentMethod: 'BANK_TRANSFER',
          transactionReference: 'CITY-TRX-19283746',
          paymentNotes: 'Full settlement for SPO-2026-0002.',
          recordedBy: 'Super Admin',
          paymentStatus: 'COMPLETED',
        },
      ])
      .returning();

    // 5. Seed Supplier Ledger
    await db.insert(supplierLedger).values([
      {
        entryNumber: 'SLED-2026-0001',
        supplierId: s1.id,
        transactionDate: new Date('2026-10-01T09:00:00Z'),
        transactionType: 'OPENING_BALANCE',
        description: 'Opening Balance for FY2026 Sourcing Account',
        debitBdt: 35000,
        creditBdt: 0,
        runningBalanceBdt: 35000,
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'SLED-2026-0002',
        supplierId: s1.id,
        transactionDate: new Date('2026-10-10T10:00:00Z'),
        transactionType: 'PURCHASE',
        description: 'Supplier Purchase Order #SPO-2026-0001',
        debitBdt: 59000,
        creditBdt: 0,
        runningBalanceBdt: 94000,
        referenceId: 'SPO-2026-0001',
        recordedBy: 'Super Admin',
      },
      {
        entryNumber: 'SLED-2026-0003',
        supplierId: s1.id,
        transactionDate: new Date('2026-10-16T15:00:00Z'),
        transactionType: 'PAYMENT',
        description: 'Bank Transfer Payment #SPAY-2026-0001',
        debitBdt: 0,
        creditBdt: 30000,
        runningBalanceBdt: 64000,
        referenceId: 'SPAY-2026-0001',
        recordedBy: 'Super Admin',
      },
    ]);

    // 6. Seed Supplier Documents
    await db.insert(supplierDocuments).values([
      {
        documentNumber: 'SDOC-2026-0001',
        supplierId: s1.id,
        supplierPurchaseOrderId: spo1.id,
        documentType: 'INVOICE',
        originalFileName: 'ApexLeather_SupplierInvoice_SPO1.pdf',
        fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600',
        fileSize: 310000,
        uploadedBy: 'Super Admin',
        notes: 'Official tax invoice and delivery challan from Apex Leather.',
      },
    ]);

    // 7. Seed Supplier Audit Logs
    await db.insert(supplierAuditLogs).values([
      {
        supplierId: s1.id,
        action: 'SUPPLIER_CREATED',
        performedBy: 'Super Admin',
        details: 'Initial sourcing supplier registered in KenaX Admin Platform.',
      },
      {
        supplierId: s1.id,
        action: 'PURCHASE_ORDER_CREATED',
        performedBy: 'Super Admin',
        details: 'Created Supplier Purchase Order #SPO-2026-0001.',
      },
    ]);

      console.log('Supplier Management System seed completed successfully.');
    }

    // Seed demo suppliers for usr_reseller_dhaka if none exist
    const dhakaSuppliers = await db.select().from(suppliers).where(eq(suppliers.resellerUid, 'usr_reseller_dhaka')).limit(1);
    if (dhakaSuppliers.length === 0) {
      console.log('Seeding demo suppliers for reseller usr_reseller_dhaka...');
      const [s1, s2, s3] = await db
        .insert(suppliers)
        .values([
          {
            resellerUid: 'usr_reseller_dhaka',
            supplierCode: 'SUP-DHK-001',
            name: 'Apex Leather & Footwear Sourcing',
            contactPerson: 'Anisur Rahman',
            phone: '+8801711223344',
            altPhone: '+8801811223344',
            whatsapp: '+8801711223344',
            email: 'sourcing@apexleather.com.bd',
            websiteUrl: 'https://apexfootwear.com',
            address: 'Plot 12, Sector 1, Uttara Industrial Area',
            cityHub: 'Dhaka',
            supplierType: 'MANUFACTURER',
            category: 'FOOTWEAR_LEATHER',
            paymentTerms: 'NET_30',
            minOrderQuantity: 10,
            expectedDeliveryDays: 5,
            openingBalanceBdt: 35000,
            rating: '4.9',
            notes: 'Primary manufacturer for genuine leather footwear and accessories.',
            status: 'ACTIVE',
          },
          {
            resellerUid: 'usr_reseller_dhaka',
            supplierCode: 'SUP-DHK-002',
            name: 'Square Textile Fabrics Sourcing Ltd',
            contactPerson: 'Kazi Mahbubul Alam',
            phone: '+8801911334455',
            altPhone: '+8801611334455',
            whatsapp: '+8801911334455',
            email: 'fabrics@squaregroup.com',
            websiteUrl: 'https://squaretextile.com.bd',
            address: 'Square Centre, 48 Mohakhali C/A',
            cityHub: 'Gazipur',
            supplierType: 'DIRECT_IMPORTER',
            category: 'FABRICS_FASHION',
            paymentTerms: 'NET_15',
            minOrderQuantity: 50,
            expectedDeliveryDays: 3,
            openingBalanceBdt: 0,
            rating: '5.0',
            notes: 'Premium cotton fabric and organic linen supplier.',
            status: 'ACTIVE',
          },
          {
            resellerUid: 'usr_reseller_dhaka',
            supplierCode: 'SUP-DHK-003',
            name: 'Walton Industrial Tech Importers',
            contactPerson: 'Tanvir Hossain',
            phone: '+8801811445566',
            whatsapp: '+8801811445566',
            email: 'b2b@waltonbd.com',
            websiteUrl: 'https://waltonbd.com',
            address: 'Walton Corporate Office, Plot 1088, Block I, Bashundhara',
            cityHub: 'Chittagong',
            supplierType: 'DISTRIBUTOR',
            category: 'ELECTRONICS',
            paymentTerms: 'ADVANCE',
            minOrderQuantity: 5,
            expectedDeliveryDays: 7,
            openingBalanceBdt: 12000,
            rating: '4.8',
            notes: 'Direct factory distributor for smart home appliances.',
            status: 'ACTIVE',
          },
        ])
        .returning();

      const [spo1, spo2] = await db
        .insert(supplierPurchaseOrders)
        .values([
          {
            poNumber: 'SPO-DHK-001',
            supplierId: s1.id,
            orderDate: new Date('2026-10-10T10:00:00Z'),
            expectedDeliveryDate: new Date('2026-10-16T10:00:00Z'),
            status: 'PARTIALLY_RECEIVED',
            itemsJson: JSON.stringify([
              {
                productId: 1,
                productName: 'Apex Genuine Executive Leather Belt',
                sku: 'APX-LBR-BLT01',
                quantity: 50,
                unitCost: 1200,
                total: 60000,
                receivedQuantity: 30,
              },
            ]),
            subtotalBdt: 60000,
            discountBdt: 2000,
            additionalChargesBdt: 1000,
            taxBdt: 0,
            grandTotalBdt: 59000,
            paidAmountBdt: 30000,
            dueAmountBdt: 29000,
            notes: 'Sourcing purchase for upcoming festive campaign stock.',
            createdBy: 'Tariqul Islam',
          },
          {
            poNumber: 'SPO-DHK-002',
            supplierId: s2.id,
            orderDate: new Date('2026-10-14T11:00:00Z'),
            expectedDeliveryDate: new Date('2026-10-18T11:00:00Z'),
            status: 'RECEIVED',
            itemsJson: JSON.stringify([
              {
                productId: 2,
                productName: 'Square Premium Organic Cotton Yarn (100m Roll)',
                sku: 'SQR-YRN-ORG02',
                quantity: 20,
                unitCost: 2500,
                total: 50000,
                receivedQuantity: 20,
              },
            ]),
            subtotalBdt: 50000,
            discountBdt: 0,
            additionalChargesBdt: 500,
            taxBdt: 0,
            grandTotalBdt: 50500,
            paidAmountBdt: 50500,
            dueAmountBdt: 0,
            notes: 'Complete delivery fulfilled on time.',
            createdBy: 'Tariqul Islam',
          },
        ])
        .returning();

      await db.insert(supplierPurchaseReceivings).values([
        {
          receivingNumber: 'SRCV-DHK-001',
          supplierPurchaseOrderId: spo1.id,
          supplierId: s1.id,
          productId: 1,
          productName: 'Apex Genuine Executive Leather Belt',
          sku: 'APX-LBR-BLT01',
          orderedQuantity: 50,
          previouslyReceivedQuantity: 0,
          newlyReceivedQuantity: 30,
          damagedQuantity: 2,
          acceptedQuantity: 28,
          receivingDate: new Date('2026-10-15T14:00:00Z'),
          receivedBy: 'Tariqul Islam',
          notes: 'First batch received. 2 belts had buckle scratches (damaged rejected). 28 added to stock.',
        },
        {
          receivingNumber: 'SRCV-DHK-002',
          supplierPurchaseOrderId: spo2.id,
          supplierId: s2.id,
          productId: 2,
          productName: 'Square Premium Organic Cotton Yarn (100m Roll)',
          sku: 'SQR-YRN-ORG02',
          orderedQuantity: 20,
          previouslyReceivedQuantity: 0,
          newlyReceivedQuantity: 20,
          damagedQuantity: 0,
          acceptedQuantity: 20,
          receivingDate: new Date('2026-10-17T11:00:00Z'),
          receivedBy: 'Tariqul Islam',
          notes: '100% accepted without defects.',
        },
      ]);

      await db.insert(supplierPayments).values([
        {
          paymentNumber: 'SPAY-DHK-001',
          supplierId: s1.id,
          supplierPurchaseOrderId: spo1.id,
          paymentDate: new Date('2026-10-16T15:00:00Z'),
          paymentAmountBdt: 30000,
          paymentMethod: 'BANK_TRANSFER',
          transactionReference: 'EBL-TRX-88273910',
          paymentNotes: 'Partial payment against SPO-DHK-001.',
          recordedBy: 'Tariqul Islam',
          paymentStatus: 'COMPLETED',
        },
        {
          paymentNumber: 'SPAY-DHK-002',
          supplierId: s2.id,
          supplierPurchaseOrderId: spo2.id,
          paymentDate: new Date('2026-10-18T09:00:00Z'),
          paymentAmountBdt: 50500,
          paymentMethod: 'BANK_TRANSFER',
          transactionReference: 'CITY-TRX-19283746',
          paymentNotes: 'Full settlement for SPO-DHK-002.',
          recordedBy: 'Tariqul Islam',
          paymentStatus: 'COMPLETED',
        },
      ]);

      await db.insert(supplierLedger).values([
        {
          entryNumber: 'SLED-DHK-001',
          supplierId: s1.id,
          transactionDate: new Date('2026-10-01T09:00:00Z'),
          transactionType: 'OPENING_BALANCE',
          description: 'Opening Balance for FY2026 Sourcing Account',
          debitBdt: 35000,
          creditBdt: 0,
          runningBalanceBdt: 35000,
          recordedBy: 'Tariqul Islam',
        },
        {
          entryNumber: 'SLED-DHK-002',
          supplierId: s1.id,
          transactionDate: new Date('2026-10-10T10:00:00Z'),
          transactionType: 'PURCHASE',
          description: 'Supplier Purchase Order #SPO-DHK-001',
          debitBdt: 59000,
          creditBdt: 0,
          runningBalanceBdt: 94000,
          referenceId: 'SPO-DHK-001',
          recordedBy: 'Tariqul Islam',
        },
        {
          entryNumber: 'SLED-DHK-003',
          supplierId: s1.id,
          transactionDate: new Date('2026-10-16T15:00:00Z'),
          transactionType: 'PAYMENT',
          description: 'Bank Transfer Payment #SPAY-DHK-001',
          debitBdt: 0,
          creditBdt: 30000,
          runningBalanceBdt: 64000,
          referenceId: 'SPAY-DHK-001',
          recordedBy: 'Tariqul Islam',
        },
      ]);

      await db.insert(supplierDocuments).values([
        {
          documentNumber: 'SDOC-DHK-001',
          supplierId: s1.id,
          supplierPurchaseOrderId: spo1.id,
          documentType: 'INVOICE',
          originalFileName: 'ApexLeather_SupplierInvoice_SPO1.pdf',
          fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600',
          fileSize: 310000,
          uploadedBy: 'Tariqul Islam',
          notes: 'Official tax invoice and delivery challan from Apex Leather.',
        },
      ]);

      await db.insert(supplierReturns).values([
        {
          returnNumber: 'SRET-DHK-001',
          supplierId: s1.id,
          supplierPurchaseOrderId: spo1.id,
          productId: 1,
          productName: 'Apex Genuine Executive Leather Belt',
          sku: 'APX-LBR-BLT01',
          quantity: 2,
          returnReason: 'Buckle scratch & leather surface scuffing',
          defectDescription: '2 belts arrived with visible scratches on brass buckles during quality check.',
          requestedRefundBdt: 2400,
          returnStatus: 'PENDING',
          approvedAdjustmentBdt: 0,
          resolutionNotes: 'Awaiting supplier RMA approval.',
          approvedBy: null,
        },
      ]);

      await db.insert(supplierAuditLogs).values([
        {
          supplierId: s1.id,
          action: 'SUPPLIER_CREATED',
          performedBy: 'Tariqul Islam',
          details: 'Initial sourcing supplier registered in Reseller Hub.',
        },
      ]);
    }
  } catch (err) {
    console.error('Error seeding supplier management system:', err);
  }
}

async function ensureCustomDomainsSeeded() {
  try {
    const existing = await db.select().from(tenantDomains).limit(1);
    if (existing.length > 0) return;

    console.log('Seeding initial reseller custom domain records...');
    const allStores = await db.select().from(stores);
    const store1 = allStores.find((s) => s.ownerUid === 'usr_reseller_dhaka') || allStores[0];
    const store2 = allStores.find((s) => s.ownerUid === 'usr_reseller_ctg') || allStores[1];

    if (store1) {
      const history1 = [
        {
          id: 'evt_init_01',
          action: 'DOMAIN_ADDED',
          performedBy: 'Tariqul Islam (Reseller Admin)',
          details: 'Connected custom domain urbanattire.com (root)',
          timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
        },
        {
          id: 'evt_init_02',
          action: 'VERIFICATION_PASSED',
          performedBy: 'Automated DNS Engine',
          details: 'TXT record verified successfully (_kenax-challenge.urbanattire.com)',
          timestamp: new Date(Date.now() - 3 * 86400000 + 300000).toISOString(),
        },
        {
          id: 'evt_init_03',
          action: 'PRIMARY_SET',
          performedBy: 'Tariqul Islam',
          details: 'Designated as Primary Storefront Domain',
          timestamp: new Date(Date.now() - 3 * 86400000 + 600000).toISOString(),
        },
        {
          id: 'evt_init_04',
          action: 'SSL_PROVISIONED',
          performedBy: 'Let\'s Encrypt Edge CA',
          details: 'TLS 1.3 certificate issued with auto-renewal',
          timestamp: new Date(Date.now() - 3 * 86400000 + 900000).toISOString(),
        },
      ];

      await db.insert(tenantDomains).values([
        {
          storeId: store1.id,
          ownerUid: store1.ownerUid,
          domain: 'urbanattire.com',
          normalizedDomain: 'urbanattire.com',
          domainType: 'root',
          isPrimary: true,
          verificationStatus: 'verified',
          verificationToken: 'kx_verif_9f8e7d6c5b4a3120ef987654',
          verificationMethod: 'txt',
          dnsStatus: 'configured',
          sslStatus: 'active',
          routingStatus: 'active',
          errorMessage: null,
          verifiedAt: new Date(Date.now() - 3 * 86400000),
          sslIssuedAt: new Date(Date.now() - 3 * 86400000),
          lastCheckedAt: new Date(),
          historyJson: JSON.stringify(history1),
        },
        {
          storeId: store1.id,
          ownerUid: store1.ownerUid,
          domain: 'shop.urbanattire.com',
          normalizedDomain: 'shop.urbanattire.com',
          domainType: 'subdomain',
          isPrimary: false,
          verificationStatus: 'verified',
          verificationToken: 'kx_verif_3b2a1c0d9e8f7a6b5c4d3e2f',
          verificationMethod: 'txt',
          dnsStatus: 'configured',
          sslStatus: 'active',
          routingStatus: 'active',
          errorMessage: null,
          verifiedAt: new Date(Date.now() - 2 * 86400000),
          sslIssuedAt: new Date(Date.now() - 2 * 86400000),
          lastCheckedAt: new Date(),
          historyJson: JSON.stringify([
            {
              id: 'evt_init_sub_01',
              action: 'DOMAIN_ADDED',
              performedBy: 'Tariqul Islam',
              details: 'Connected custom subdomain shop.urbanattire.com',
              timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
            },
            {
              id: 'evt_init_sub_02',
              action: 'VERIFICATION_PASSED',
              performedBy: 'Automated DNS Engine',
              details: 'CNAME points to cname.kenaxhub.bd',
              timestamp: new Date(Date.now() - 2 * 86400000 + 600000).toISOString(),
            },
          ]),
        },
      ]);

      await db
        .update(stores)
        .set({
          customDomain: 'urbanattire.com',
          domainVerified: true,
        })
        .where(eq(stores.id, store1.id));
    }

    if (store2) {
      await db.insert(tenantDomains).values([
        {
          storeId: store2.id,
          ownerUid: store2.ownerUid,
          domain: 'nusratlifestyle.store',
          normalizedDomain: 'nusratlifestyle.store',
          domainType: 'root',
          isPrimary: true,
          verificationStatus: 'pending',
          verificationToken: 'kx_verif_7e6d5c4b3a210987fe6d5c4b',
          verificationMethod: 'txt',
          dnsStatus: 'pending',
          sslStatus: 'pending',
          routingStatus: 'inactive',
          errorMessage: 'Verification TXT record not detected yet on _kenax-challenge.nusratlifestyle.store. DNS changes may take a few minutes to propagate.',
          verifiedAt: null,
          sslIssuedAt: null,
          lastCheckedAt: new Date(Date.now() - 15 * 60000),
          historyJson: JSON.stringify([
            {
              id: 'evt_init_pending_01',
              action: 'DOMAIN_ADDED',
              performedBy: 'Nusrat Jahan',
              details: 'Connected custom domain nusratlifestyle.store (root)',
              timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
            },
            {
              id: 'evt_init_pending_02',
              action: 'VERIFICATION_ATTEMPTED',
              performedBy: 'Nusrat Jahan',
              details: 'Verification attempt: TXT record not detected yet. Awaiting DNS propagation.',
              timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
            },
          ]),
        },
      ]);
    }
  } catch (err) {
    console.error('Error seeding custom domains:', err);
  }
}

async function ensureBulkResellerOrdersSeeded() {
  try {
    const existingCouriers = await db
      .select({ id: courierIntegrations.id })
      .from(courierIntegrations)
      .where(eq(courierIntegrations.resellerUid, 'usr_reseller_dhaka'));

    if (existingCouriers.length === 0) {
      await db.insert(courierIntegrations).values({
        resellerUid: 'usr_reseller_dhaka',
        courierCode: 'steadfast',
        apiKey: 'sf_live_982104a8c3f1d09b',
        apiSecret: 'sec_sf_774102b9e4d288a1',
        merchantId: 'SF-M-48201',
        storeId: 'DSS-DHAKA-01',
        pickupAddress: 'House 14, Road 7, Dhanmondi, Dhaka-1209',
        isActive: true,
        lastTestStatus: 'CONNECTED',
      });
    }

    const dhakaOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.resellerUid, 'usr_reseller_dhaka'));

    if (dhakaOrders.length >= 150) {
      return;
    }

    const dhakaStores = await db
      .select()
      .from(stores)
      .where(eq(stores.ownerUid, 'usr_reseller_dhaka'))
      .limit(1);
    if (dhakaStores.length === 0) return;
    const storeId = dhakaStores[0].id;

    const dhakaProducts = await db
      .select()
      .from(resellerProducts)
      .where(eq(resellerProducts.ownerUid, 'usr_reseller_dhaka'));
    if (dhakaProducts.length === 0) return;

    const customerNames = [
      'Tanvir Hossain',
      'Nusrat Jahan Mim',
      'Mahmudul Hasan',
      'Sadia Afrin',
      'Rashedul Islam',
      'Farzana Yasmin',
      'Mehedi Hasan Shuvo',
      'Arifur Rahman',
      'Tasnim Zara',
      'Shakib Al Mamun',
      'Sabrina Sultana',
      'Kamrul Islam',
      'Nabila Tabassum',
      'Ashraful Alam',
      'Sumaiya Akter',
      'Imran Hossain',
      'fariha Tasnim',
      'Zahidul Islam',
      'Rubaiya Zaman',
      'Mizanur Rahman',
    ];

    const districts = [
      { name: 'Dhaka', zone: 'INSIDE_DHAKA', shipping: 70, addr: 'Road 7, Dhanmondi, Dhaka' },
      { name: 'Dhaka', zone: 'INSIDE_DHAKA', shipping: 70, addr: 'Sector 11, Uttara, Dhaka' },
      { name: 'Dhaka', zone: 'INSIDE_DHAKA', shipping: 70, addr: 'Block C, Banani, Dhaka' },
      { name: 'Chattogram', zone: 'OUTSIDE_DHAKA', shipping: 130, addr: 'Nasirabad Housing, Chattogram' },
      { name: 'Sylhet', zone: 'OUTSIDE_DHAKA', shipping: 130, addr: 'Zindabazar, Sylhet' },
      { name: 'Rajshahi', zone: 'OUTSIDE_DHAKA', shipping: 130, addr: 'Shaheb Bazar, Rajshahi' },
      { name: 'Khulna', zone: 'OUTSIDE_DHAKA', shipping: 130, addr: 'Sonadanga R/A, Khulna' },
      { name: 'Gazipur', zone: 'OUTSIDE_DHAKA', shipping: 130, addr: 'Joydebpur Chowrasta, Gazipur' },
    ];

    const statuses = [
      'DELIVERED',
      'CONFIRMED',
      'PLACED',
      'PROCESSING',
      'SHIPPED',
      'DELIVERED',
      'CONFIRMED',
      'CANCELLED',
      'RETURN_REQUESTED',
      'PLACED',
    ];

    const paymentMethods = ['COD', 'BKASH', 'NAGAD', 'COD', 'COD'];

    const targetCount = 156;
    const neededCount = Math.max(0, targetCount - dhakaOrders.length);
    if (neededCount <= 0) return;

    const batchToInsert: any[] = [];
    for (let i = 0; i < neededCount; i++) {
      const seqNum = 1050 + dhakaOrders.length + i;
      const orderNumber = `KXH-2026-${seqNum}`;
      const prod = dhakaProducts[i % dhakaProducts.length];
      const custName = customerNames[i % customerNames.length];
      const dist = districts[i % districts.length];
      const status = statuses[i % statuses.length];
      const payMethod = paymentMethods[i % paymentMethods.length];
      const qty = (i % 3) + 1;
      const unitSell = Number(prod.sellingPriceBdt || 3450);
      const unitCost = Number(prod.privatePurchaseCostBdt || 2100);
      const subtotal = unitSell * qty;
      const grossProfit = (unitSell - unitCost) * qty;
      const commission = Math.round(grossProfit * 0.03);
      const netProfit = Math.max(0, grossProfit - commission);
      const totalAmount = subtotal + dist.shipping;
      const phoneSuffix = String(200000 + ((i * 37) % 799999)).padStart(6, '0');
      const phone = `0171${phoneSuffix}`;
      const createdAtDate = new Date(Date.now() - (neededCount - i) * 3600000 * 3);

      batchToInsert.push({
        orderNumber,
        storeId,
        resellerUid: 'usr_reseller_dhaka',
        customerName: custName,
        customerPhone: phone,
        customerEmail: `customer${seqNum}@example.com`,
        shippingAddress: `House ${(i % 45) + 1}, ${dist.addr}`,
        cityZone: dist.zone,
        district: dist.name,
        postalCode: dist.zone === 'INSIDE_DHAKA' ? '1209' : '4000',
        itemsSnapshotJson: JSON.stringify([
          {
            productId: prod.id,
            title: prod.title,
            sku: prod.sku,
            variant: 'Standard',
            ownershipType: prod.ownershipType,
            sourceBrand: prod.brandName,
            quantity: qty,
            unitSellingPriceBdt: unitSell,
            unitCostBdt: unitCost,
            lineProfitBdt: grossProfit,
            fulfillmentSource: 'RESELLER_SELF_FULFILLMENT',
          },
        ]),
        subtotalBdt: subtotal,
        shippingChargeBdt: dist.shipping,
        discountBdt: 0,
        totalAmountBdt: totalAmount,
        totalResellerProfitBdt: netProfit,
        platformCommissionBdt: commission,
        paymentMethod: payMethod,
        paymentStatus: status === 'DELIVERED' || payMethod !== 'COD' ? 'PAID' : 'PENDING',
        orderStatus: status,
        fulfillmentRecordsJson: JSON.stringify([
          {
            source: 'RESELLER_SELF_FULFILLMENT',
            status,
            itemSkus: [prod.sku],
            courierPartner: 'Steadfast Courier',
            courierTrackingId: `SF-${890000 + seqNum}`,
          },
        ]),
        timelineJson: JSON.stringify([
          {
            status: 'PLACED',
            timestamp: createdAtDate.toISOString(),
            note: 'Order placed via Dhaka Style Studio storefront',
          },
        ]),
        createdAt: createdAtDate,
      });
    }

    if (batchToInsert.length > 0) {
      await db.insert(orders).values(batchToInsert).onConflictDoNothing();
      console.log(`Seeded ${batchToInsert.length} additional orders for usr_reseller_dhaka (total ~156 orders).`);
    }
  } catch (err) {
    console.error('Error seeding bulk reseller orders:', err);
  }
}


