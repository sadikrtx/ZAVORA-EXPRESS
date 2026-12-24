import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq, sql } from 'drizzle-orm';
import { db, createPool } from './index.ts';
import {
  plans,
  featureRegistry,
  productCategories,
  brandSettings,
  policyPages,
  users,
} from './schema.ts';
import { hashPassword, isBannedDemoPassword, isPasswordHashed } from '../utils/password.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_DELIVERY_CHARGES = {
  insideDhakaBdt: 70,
  outsideDhakaBdt: 130,
};

const PRODUCTION_PLANS = [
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
    gracePeriodDays: 3,
    durationDays: 30,
    featuresJson: JSON.stringify([
      '১০টি নিজস্ব প্রোডাক্ট',
      '৩টি ইমপোর্ট / রিসেল লিংক',
      '৮% কমিশন',
      'স্লাগ স্টোরফ্রন্ট',
    ]),
    sortOrder: 1,
    targetRole: 'ALL',
    isArchived: false,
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
    gracePeriodDays: 3,
    durationDays: 30,
    featuresJson: JSON.stringify([
      '৫০টি নিজস্ব প্রোডাক্ট',
      '২০টি ইমপোর্ট / রিসেল লিংক',
      '৫% কমিশন',
      'অ্যানালিটিক্স ও বাল্ক অ্যাকশন',
    ]),
    sortOrder: 2,
    targetRole: 'ALL',
    isArchived: false,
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
    gracePeriodDays: 3,
    durationDays: 30,
    featuresJson: JSON.stringify([
      '২৫০টি নিজস্ব প্রোডাক্ট',
      '১০০টি ইমপোর্ট / রিসেল লিংক',
      '৩% কমিশন',
      'কাস্টম ডোমেইন সাপোর্ট',
      'এক্সপোর্ট ও প্রায়োরিটি সাপোর্ট',
    ]),
    sortOrder: 3,
    targetRole: 'ALL',
    isArchived: false,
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
    gracePeriodDays: 3,
    durationDays: 30,
    featuresJson: JSON.stringify([
      '২০০০টি নিজস্ব প্রোডাক্ট',
      '৫০০টি ইমপোর্ট / রিসেল লিংক',
      '২% কমিশন',
      'কাস্টম ডোমেইন ও API অ্যাক্সেস',
      'ডেডিকেটেড সাপোর্ট',
    ]),
    sortOrder: 4,
    targetRole: 'ALL',
    isArchived: false,
    isActive: true,
  },
];

const CORE_FEATURE_REGISTRY_DEFAULTS = [
  {
    key: 'own_product_creation',
    nameEn: 'Reseller-Owned Product Creation (Type A)',
    nameBn: 'নিজস্ব পণ্য তৈরি ও ব্র্যান্ডিং (টাইপ A)',
    descriptionEn: 'Allow resellers to create private products with custom brand, SKU, and cost.',
    descriptionBn: 'রিসেলারদের নিজস্ব ব্র্যান্ড ও এসকেইউসহ পণ্য তৈরির অনুমতি।',
    globalEnabled: true,
    allowedPlans: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
    allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
    userOverrides: '{}',
    storeOverrides: '{}',
  },
  {
    key: 'private_marketplace_access',
    nameEn: 'Private Reseller Marketplace Access (Type B)',
    nameBn: 'প্রাইভেট রিসেলার মার্কেটপ্লেস অ্যাক্সেস (টাইপ B)',
    descriptionEn: 'Access to discover external brand products and request reselling permissions.',
    descriptionBn: 'অনুমোদিত এক্সটার্নাল ব্র্যান্ডের পণ্য দেখা ও পারমিশন রিকোয়েস্ট করার সুবিধা।',
    globalEnabled: true,
    allowedPlans: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
    allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
    userOverrides: '{}',
    storeOverrides: '{}',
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
    userOverrides: '{}',
    storeOverrides: '{}',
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
    userOverrides: '{}',
    storeOverrides: '{}',
  },
  {
    key: 'financial_withdrawals',
    nameEn: 'Wallet Payout & Withdrawal Requests',
    nameBn: 'ওয়ালেট উত্তোলন (Withdrawal) সুবিধা',
    descriptionEn: 'Enable resellers to request payouts via bKash, Nagad, or Bank transfer.',
    descriptionBn: 'বিকাশ, নগদ বা ব্যাংকের মাধ্যমে মুনাফা উত্তোলনের আবেদন।',
    globalEnabled: true,
    allowedPlans: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
    allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
    userOverrides: '{}',
    storeOverrides: '{}',
  },
  {
    key: 'ai_strategic_advisor',
    nameEn: 'High-Thinking Strategic Merchandising Advisor',
    nameBn: 'এআই মার্চেন্ডাইজিং ও প্রাইসিং উপদেষ্টা',
    descriptionEn: 'Complex portfolio margin and catalog optimization insights.',
    descriptionBn: 'স্টোরের মূল্য নির্ধারণ ও পণ্য নির্বাচন বিশ্লেষণ।',
    globalEnabled: true,
    allowedPlans: JSON.stringify(['plan_starter', 'plan_pro', 'plan_vip']),
    allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER']),
    userOverrides: '{}',
    storeOverrides: '{}',
  },
  {
    key: 'marketplace_enabled',
    nameEn: 'Customer Marketplace Master Switch',
    nameBn: 'মার্কেটপ্লেস চালু/বন্ধ',
    descriptionEn: 'Master switch controlling whether the main domain shows the customer marketplace.',
    descriptionBn: 'মূল ডোমেইনে কাস্টমার মার্কেটপ্লেস চালু বা বন্ধ করার মাস্টার সুইচ।',
    globalEnabled: true,
    allowedPlans: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
    allowedRoles: JSON.stringify(['SUPER_ADMIN']),
    userOverrides: '{}',
    storeOverrides: '{}',
  },
  {
    key: 'platform_delivery_charges_v1',
    nameEn: 'Platform Delivery Charges',
    nameBn: 'প্ল্যাটফর্ম ডেলিভারি চার্জ',
    descriptionEn: 'Admin-editable Inside Dhaka and Outside Dhaka delivery charges.',
    descriptionBn: 'ঢাকার ভিতরে ও ঢাকার বাইরে ডেলিভারি চার্জ।',
    globalEnabled: true,
    allowedPlans: JSON.stringify(['plan_free', 'plan_starter', 'plan_pro', 'plan_vip']),
    allowedRoles: JSON.stringify(['SUPER_ADMIN', 'RESELLER', 'SELLER']),
    userOverrides: '{}',
    storeOverrides: JSON.stringify(DEFAULT_DELIVERY_CHARGES),
  },
];

const PRODUCTION_POLICY_PAGES = [
  {
    slug: 'privacy',
    titleBn: 'গোপনীয়তা নীতি',
    titleEn: 'Privacy Policy',
    contentBn:
      'জাভোরা এক্সপ্রেস (ZAVORA Express) আপনার ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তা রক্ষায় প্রতিশ্রুতিবদ্ধ।\n\n১. আমরা যে তথ্য সংগ্রহ করি: অর্ডার সম্পন্ন করার জন্য আপনার নাম, মোবাইল নম্বর, ডেলিভারি ঠিকানা এবং জেলা/থানা তথ্য সংগ্রহ করা হয়।\n২. তথ্যের ব্যবহার: অর্ডার প্রক্রিয়াকরণ, কুরিয়ার ডেলিভারি, অর্ডার ট্র্যাকিং এবং কাস্টমার সাপোর্ট প্রদানের জন্য এই তথ্য ব্যবহৃত হয়।\n৩. সেলার ও রিসেলার সুরক্ষা: রিসেল অর্ডারে মূল সেলারের ব্যক্তিগত তথ্য বা রিসেলারের ব্যক্তিগত মোবাইল নম্বর কখনোই প্রকাশ করা হয় না। প্ল্যাটফর্ম মধ্যস্থতাকারী হিসেবে উভয় পক্ষের নিরাপত্তা নিশ্চিত করে।\n৪. তথ্য সুরক্ষা: আপনার পেমেন্ট API কী ও সংবেদনশীল তথ্য সার্ভারে এনক্রিপ্টেড অবস্থায় সংরক্ষিত থাকে।',
  },
  {
    slug: 'terms',
    titleBn: 'ব্যবহারের শর্তাবলি',
    titleEn: 'Terms & Conditions',
    contentBn:
      'ZAVORA Express ব্যবহারের মাধ্যমে আপনি নিচের শর্তাবলিতে সম্মত হচ্ছেন:\n\n১. সঠিক তথ্য প্রদান: অ্যাকাউন্ট খোলা ও অর্ডার করার সময় সঠিক নাম, মোবাইল নম্বর ও ঠিকানা প্রদান করা বাধ্যতামূলক।\n২. সেলার ও রিসেলার নীতি: কোনো ভুয়া অর্ডার, স্প্যাম বা প্রতারণামূলক কার্যক্রম শনাক্ত হলে অ্যাকাউন্ট স্থগিত বা বন্ধ করার অধিকার কর্তৃপক্ষ সংরক্ষণ করে।\n৩. প্রোডাক্ট ও মূল্য: সেলারদের নির্ধারিত রিসেলার প্রাইস এবং সর্বোচ্চ বিক্রয় মূল্যের সীমা মেনেই রিসেলাররা পণ্য বিক্রি করতে পারবেন।\n৪. প্যাকেজ ও পেমেন্ট: পেইড প্যাকেজ শুধুমাত্র যাচাইকৃত PayVerify পেমেন্ট ওয়েবহুকের মাধ্যমেই সক্রিয় হয়। শুধুমাত্র TrxID সাবমিট করে কোনো প্যাকেজ সক্রিয় করা যায় না।',
  },
  {
    slug: 'return-refund',
    titleBn: 'রিটার্ন ও রিফান্ড নীতি',
    titleEn: 'Return & Refund Policy',
    contentBn:
      'ZAVORA Express-এ রিটার্ন ও রিফান্ড প্রক্রিয়া সম্পূর্ণ স্বচ্ছ ও নির্দিষ্ট নিয়মে পরিচালিত হয়।\n\n১. কখন রিটার্ন করা যাবে: শুধুমাত্র ডেলিভারির সময় পণ্যটি ক্ষতিগ্রস্ত (damaged), ভাঙা বা ভুল পণ্য (wrong product) পাওয়া গেলেই রিটার্ন বা এক্সচেঞ্জের আবেদন করা যাবে।\n২. সময়সীমা: পণ্য গ্রহণের ২৪ ঘণ্টার মধ্যে আনবক্সিং ভিডিও/ছবিসহ সাপোর্ট টিকেটের মাধ্যমে আবেদন করতে হবে।\n৩. অগ্রিম ডেলিভারি চার্জ: কাস্টমার যুক্তিযুক্ত কারণ ছাড়া অর্ডার গ্রহণ না করলে অগ্রিম ডেলিভারি চার্জ ফেরতযোগ্য নয়। তবে আমাদের বা সেলারের ভুলে ভুল/ক্ষতিগ্রস্ত পণ্য পাঠানো হলে পূর্ণ সমাধান প্রদান করা হবে।\n৪. রিফান্ড সময়: রিটার্ন রিসিভ ও যাচাইয়ের পর ৩-৫ কার্যদিবসের মধ্যে ওয়ালেট বা নির্ধারিত মাধ্যমে রিফান্ড সম্পন্ন হয়।',
  },
  {
    slug: 'delivery',
    titleBn: 'ডেলিভারি নীতি',
    titleEn: 'Delivery Policy',
    contentBn:
      'সারাদেশে দ্রুত ও নিরাপদ ডেলিভারির জন্য ZAVORA Express-এর ডেলিভারি নীতিমালা:\n\n১. ডেলিভারি চার্জ: ঢাকার ভেতরে ৳৭০ এবং ঢাকার বাইরে ৳১৩০ (অ্যাডমিন প্যানেল থেকে পরিবর্তনযোগ্য)। ম্যানুয়াল রিসেল অর্ডার কনফার্ম করার সময় নির্ধারিত ডেলিভারি চার্জ অগ্রিম হিসেবে ওয়ালেট থেকে কাটা হয়। এর ফলে ভুয়া অর্ডার কমে এবং প্রকৃত ডেলিভারির সাফল্য বাড়ে।\n২. ডেলিভারি সময়: ঢাকার ভেতরে সাধারণত ১-২ কার্যদিবস এবং ঢাকার বাইরে ২-৪ কার্যদিবসের মধ্যে পণ্য পৌঁছে দেওয়া হয়।\n৩. লাভ যুক্ত হওয়ার নিয়ম: অর্ডার সফলভাবে "ডেলিভারি হয়েছে" স্ট্যাটাসে যাওয়ার পরই রিসেলারের লাভ তার ওয়ালেটে যুক্ত হয়।\n৪. ট্র্যাকিং: প্রতিটি অর্ডারের লাইভ অবস্থান "অর্ডার ট্র্যাকিং" পেজ থেকে দেখা যায়।',
  },
  {
    slug: 'faq',
    titleBn: 'সাধারণ জিজ্ঞাসা (FAQ)',
    titleEn: 'Frequently Asked Questions',
    contentBn:
      'প্রশ্ন: রিসেল অর্ডারে আমার লাভ কখন পাবো?\nউত্তর: কাস্টমারের কাছে অর্ডার সফলভাবে ডেলিভারি সম্পন্ন হলে আপনার নির্ধারিত লাভ স্বয়ংক্রিয়ভাবে ওয়ালেটে যুক্ত হবে।\n\nপ্রশ্ন: কাস্টমার কি মূল সেলারের নাম বা ফোন নম্বর দেখতে পাবে?\nউত্তর: না। ZAVORA Express মূল সেলারের পরিচয় সম্পূর্ণ গোপন রাখে, ফলে আপনার কাস্টমার সবসময় আপনার স্টোরের সাথেই যুক্ত থাকবে।\n\nপ্রশ্ন: পণ্য নষ্ট বা ভুল এলে কী করবো?\nউত্তর: পণ্য পাওয়ার ২৪ ঘণ্টার মধ্যে ছবি/ভিডিওসহ সাপোর্ট টিকেট খুলুন। যাচাই করে দ্রুত রিটার্ন বা রিপ্লেসমেন্ট ব্যবস্থা করা হবে।\n\nপ্রশ্ন: প্যাকেজের মেয়াদ শেষ হলে কি আমার প্রোডাক্ট মুছে যাবে?\nউত্তর: না। ৩ দিনের গ্রেস পিরিয়ডের পর Free প্যাকেজে ডাউনগ্রেড হলে অতিরিক্ত প্রোডাক্ট শুধু লুকানো হয়—কখনোই মুছে ফেলা হয় না।',
  },
];

function splitSqlStatements(sqlText: string): string[] {
  const statements: string[] = [];
  let current = '';
  for (const line of sqlText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('--')) continue;
    current += (current ? '\n' : '') + line;
    if (trimmed.endsWith(';')) {
      statements.push(current.trim());
      current = '';
    }
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}

function extractMissingColumnAlters(
  bootstrapSql: string,
  existingColsByTable: Map<string, Set<string>>
): string[] {
  const alters: string[] = [];
  const tableRegex = /CREATE TABLE IF NOT EXISTS "([^"]+)" \(([\s\S]*?)\);/g;
  let match: RegExpExecArray | null;
  while ((match = tableRegex.exec(bootstrapSql)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const existingCols = existingColsByTable.get(tableName);
    if (!existingCols) continue; // Newly created table already has all columns

    for (const rawLine of body.split('\n')) {
      const line = rawLine.trim().replace(/,$/, '').trim();
      if (!line || !line.startsWith('"')) continue;
      if (/^CONSTRAINT\s/i.test(line)) continue;
      const colMatch = line.match(/^"([^"]+)"\s+(.+)$/);
      if (!colMatch) continue;
      const colName = colMatch[1];
      let colDef = colMatch[2].trim();
      if (existingCols.has(colName)) continue;

      // Avoid adding PRIMARY KEY / serial failure when altering existing populated tables
      if (/\bPRIMARY KEY\b/i.test(colDef)) continue;
      colDef = colDef.replace(/\bserial\b/i, 'integer');
      // If NOT NULL without DEFAULT is added to an existing table, make it nullable for safety
      if (/\bNOT NULL\b/i.test(colDef) && !/\bDEFAULT\b/i.test(colDef)) {
        colDef = colDef.replace(/\s*\bNOT NULL\b/i, '');
      }
      alters.push(`ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${colName}" ${colDef};`);
    }
  }
  return alters;
}

async function ensureIdempotentSchema() {
  const pool = createPool();
  const sqlPath = path.resolve(__dirname, 'bootstrap.sql');
  const bootstrapSql = fs.readFileSync(sqlPath, 'utf8');

  // Inspect existing columns first so we only ALTER truly missing columns
  const existingColsRes = await pool.query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'`
  );
  const existingColsByTable = new Map<string, Set<string>>();
  for (const row of existingColsRes.rows) {
    let set = existingColsByTable.get(row.table_name);
    if (!set) {
      set = new Set<string>();
      existingColsByTable.set(row.table_name, set);
    }
    set.add(row.column_name);
  }

  // 1. Run CREATE TABLE IF NOT EXISTS & CREATE UNIQUE INDEX IF NOT EXISTS
  const statements = splitSqlStatements(bootstrapSql);
  let createdCount = 0;
  for (const stmt of statements) {
    const tblMatch = stmt.match(/^CREATE TABLE IF NOT EXISTS "([^"]+)"/);
    if (tblMatch && !existingColsByTable.has(tblMatch[1])) {
      createdCount += 1;
    }
    await pool.query(stmt);
  }

  // 2. Safely add any missing columns on pre-existing tables (never drops or modifies existing data)
  const alterStmts = extractMissingColumnAlters(bootstrapSql, existingColsByTable);
  for (const alter of alterStmts) {
    await pool.query(alter);
  }

  if (createdCount > 0 || alterStmts.length > 0) {
    console.log(
      `[DB Bootstrap] Schema ensured: ${createdCount} new tables created, ${alterStmts.length} columns added.`
    );
  }
}

async function seedProductionCategoriesIfEmpty() {
  const existing = await db.select({ id: productCategories.id }).from(productCategories).limit(1);
  if (existing.length > 0) return;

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
    .onConflictDoNothing()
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
    .onConflictDoNothing()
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
      descriptionBn: 'খাঁটি চামড়ার তৈরি এক্সিকিউটিভ ব্যাগ, ওয়ালেট ও ফ্যাশন গুডস',
      displayOrder: 3,
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  await db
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
    .onConflictDoNothing();

  if (!apparelCat || !electronicsCat || !leatherCat) return;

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
      descriptionBn: 'উৎসবের পাঞ্জাবি, কাবলি, ক্যাজুয়াল পোলো এবং ফরমাল আউটফিট',
      displayOrder: 1,
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const [womenswearSub] = await db
    .insert(productCategories)
    .values({
      slug: 'womenswear',
      nameEn: 'Womenswear & Sarees',
      nameBn: 'মেয়েদের পোশাক ও শাড়ি',
      level: 'SUBCATEGORY',
      parentId: apparelCat.id,
      iconName: 'Sparkles',
      descriptionEn: 'Jamdani, muslin sarees, salwar kameez, and party wear',
      descriptionBn: 'জামদানি শাড়ি, সিল্ক, পার্টি গাউন এবং আরামদায়ক কুর্তি',
      displayOrder: 2,
      isActive: true,
    })
    .onConflictDoNothing()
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
      descriptionBn: 'ওয়্যারলেস ইয়ারবাডস, হেডফোন এবং ব্লুটুথ স্পিকার',
      displayOrder: 1,
      isActive: true,
    })
    .onConflictDoNothing()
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
      descriptionBn: 'অফিসিয়াল ব্রিফকেস, ব্যাকপ্যাক ও প্রিমিয়াম লেদার বেল্ট',
      displayOrder: 1,
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const childRows = [];
  if (menswearSub) {
    childRows.push(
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
        nameBn: 'প্রিমিয়াম পিকে পোলো টি-শার্ট',
        level: 'CHILD_CATEGORY',
        parentId: menswearSub.id,
        grandParentId: apparelCat.id,
        iconName: 'Tag',
        displayOrder: 2,
        isActive: true,
      }
    );
  }
  if (womenswearSub) {
    childRows.push({
      slug: 'dhakai-jamdani',
      nameEn: 'Dhakai Handloom Jamdani',
      nameBn: 'ঐতিহ্যবাহী ঢাকাই জামদানি',
      level: 'CHILD_CATEGORY',
      parentId: womenswearSub.id,
      grandParentId: apparelCat.id,
      iconName: 'Tag',
      displayOrder: 1,
      isActive: true,
    });
  }
  if (audioSub) {
    childRows.push({
      slug: 'tws-wireless-earbuds',
      nameEn: 'TWS Gaming & ANC Earbuds',
      nameBn: 'টিডব্লিউএস নয়েজ ক্যানসেলিং ইয়ারবাডস',
      level: 'CHILD_CATEGORY',
      parentId: audioSub.id,
      grandParentId: electronicsCat.id,
      iconName: 'Tag',
      displayOrder: 1,
      isActive: true,
    });
  }
  if (leatherBagsSub) {
    childRows.push({
      slug: 'executive-briefcases',
      nameEn: 'Executive Laptop Briefcases',
      nameBn: 'এক্সিকিউটিভ ল্যাপটপ ব্রিফকেস',
      level: 'CHILD_CATEGORY',
      parentId: leatherBagsSub.id,
      grandParentId: leatherCat.id,
      iconName: 'Tag',
      displayOrder: 1,
      isActive: true,
    });
  }
  if (childRows.length > 0) {
    await db.insert(productCategories).values(childRows).onConflictDoNothing();
  }
  console.log('[DB Bootstrap] Seeded default product categories (empty table only).');
}

async function ensureEnvSuperAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword || isBannedDemoPassword(adminPassword)) {
    return;
  }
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
    console.log('[DB Bootstrap] Synced env-configured Super Admin account.');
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
    console.log('[DB Bootstrap] Created env-configured Super Admin account.');
  }
}

export async function ensureProductionBootstrap() {
  // 1. Idempotent schema creation / missing column addition (never drops or overwrites)
  await ensureIdempotentSchema();

  // 2. Seed packages (Free/Starter/Pro/VIP) ONLY when plans table is empty
  const existingPlans = await db.select({ id: plans.id }).from(plans).limit(1);
  if (existingPlans.length === 0) {
    await db.insert(plans).values(PRODUCTION_PLANS).onConflictDoNothing();
    console.log('[DB Bootstrap] Seeded default packages (Free, Starter, Pro, VIP).');
  }

  // 3. Seed core feature flags & default delivery charges (৳70 inside / ৳130 outside Dhaka) if missing
  for (const row of CORE_FEATURE_REGISTRY_DEFAULTS) {
    await db.insert(featureRegistry).values(row).onConflictDoNothing();
  }

  // 4. Seed brand_settings defaults ONLY when table is empty (no placeholder contacts)
  const existingBrand = await db.select({ id: brandSettings.id }).from(brandSettings).limit(1);
  if (existingBrand.length === 0) {
    await db
      .insert(brandSettings)
      .values({
        id: 'default',
        brandName: 'Zavora Express',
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
      })
      .onConflictDoNothing();
    console.log('[DB Bootstrap] Seeded default brand settings (Zavora Express).');
  }

  // 5. Seed real Bangla policy pages ONLY when table is empty
  const existingPolicies = await db.select({ slug: policyPages.slug }).from(policyPages).limit(1);
  if (existingPolicies.length === 0) {
    await db.insert(policyPages).values(PRODUCTION_POLICY_PAGES).onConflictDoNothing();
    console.log('[DB Bootstrap] Seeded default Bangla policy pages.');
  }

  // 6. Seed default categories ONLY when table is empty (no demo brands or category requests)
  await seedProductionCategoriesIfEmpty();

  // 7. Create/sync Super Admin ONLY when both ADMIN_EMAIL and ADMIN_PASSWORD env vars are set
  await ensureEnvSuperAdmin();
}

export async function getDatabaseHealth(): Promise<{ connected: boolean; productCount: number }> {
  try {
    const pool = createPool();
    await pool.query('SELECT 1');
    const countRes = await pool.query<{ cnt: number }>(
      `SELECT count(*)::int AS cnt FROM reseller_products`
    );
    return {
      connected: true,
      productCount: Number(countRes.rows[0]?.cnt ?? 0),
    };
  } catch {
    return {
      connected: false,
      productCount: 0,
    };
  }
}

export { sql };
