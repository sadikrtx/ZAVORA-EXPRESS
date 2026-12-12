import { eq, desc, and } from 'drizzle-orm';
import { db } from './index';
import {
  themeMasters,
  themeVersions,
  themePermissions,
  themeAuditLogs,
  tenantThemeAssignments,
  stores,
} from './schema';

export interface ThemeDesignTokens {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  successColor: string;
  warningColor: string;
  errorColor: string;
  fontFamily: string;
  headingFontSize: string;
  bodyFontSize: string;
  fontWeight: string;
  lineHeight: string;
  spacingScale: string;
  contentMaxWidth: string;
  borderRadius: string;
  boxShadow: string;
  buttonStyle: string;
  linkStyle: string;
  iconStyle: string;
}

export interface ThemeHeaderConfig {
  layout: 'STANDARD' | 'CENTERED' | 'MINIMAL' | 'SEARCH_EXPANDED' | 'SPLIT_LOGO';
  headerHeightPx: number;
  logoAlignment: 'LEFT' | 'CENTER' | 'RIGHT';
  showStoreName: boolean;
  showTagline: boolean;
  showAnnouncementBar: boolean;
  announcementTextEn: string;
  announcementTextBn: string;
  stickyHeader: boolean;
  showSearchBar: boolean;
  showAccountIcon: boolean;
  showWishlistIcon: boolean;
  showCartIcon: boolean;
}

export interface ThemeSectionConfig {
  id: string;
  type:
    | 'HERO_BANNER'
    | 'IMAGE_SLIDER'
    | 'FEATURED_CATEGORIES'
    | 'FEATURED_PRODUCTS'
    | 'NEW_ARRIVALS'
    | 'BEST_SELLERS'
    | 'PROMO_BANNERS'
    | 'PRODUCT_COLLECTIONS'
    | 'BRAND_SHOWCASE'
    | 'TRUST_BADGES'
    | 'SERVICE_HIGHLIGHTS'
    | 'TESTIMONIALS'
    | 'NEWSLETTER'
    | 'CUSTOM_CONTENT'
    | 'FOOTER';
  titleEn: string;
  titleBn: string;
  subtitleEn?: string;
  subtitleBn?: string;
  enabled: boolean;
  displayOrder: number;
  backgroundColor?: string;
  paddingTopPx?: number;
  paddingBottomPx?: number;
  desktopColumns?: number;
  mobileColumns?: number;
  settingsJson?: string;
}

export interface ThemeProductCardConfig {
  imageAspectRatio: '1:1' | '4:3' | '3:4' | '16:9';
  imageFit: 'cover' | 'contain';
  showDiscountBadge: boolean;
  showStockBadge: boolean;
  showWishlistButton: boolean;
  showQuickView: boolean;
  cardBorderRadiusPx: number;
  cardShadow: 'none' | 'subtle' | 'medium' | 'strong';
  desktopGridColumns: number;
  mobileGridColumns: number;
}

export interface ThemeFooterConfig {
  layout: 'STANDARD_4_COL' | 'MINIMAL_SIMPLE' | 'MODERN_DARK' | 'COMPACT_CENTERED' | 'BOLD_CORPORATE';
  showBrandSection: boolean;
  showQuickLinks: boolean;
  showCustomerService: boolean;
  showContactInfo: boolean;
  showSocialIcons: boolean;
  showPaymentMethods: boolean;
  copyrightTextEn: string;
  copyrightTextBn: string;
}

// Default Design Tokens
export const DEFAULT_DESIGN_TOKENS: ThemeDesignTokens = {
  primaryColor: '#1E1B4B',
  secondaryColor: '#312E81',
  accentColor: '#4F46E5',
  surfaceColor: '#FFFFFF',
  textColor: '#0F172A',
  mutedTextColor: '#64748B',
  borderColor: '#E2E8F0',
  successColor: '#059669',
  warningColor: '#D97706',
  errorColor: '#DC2626',
  fontFamily: 'Inter, sans-serif',
  headingFontSize: '1.75rem',
  bodyFontSize: '0.875rem',
  fontWeight: '600',
  lineHeight: '1.5',
  spacingScale: '16px',
  contentMaxWidth: '1280px',
  borderRadius: '12px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  buttonStyle: 'rounded-solid',
  linkStyle: 'underline-hover',
  iconStyle: 'stroke-medium',
};

// Default Master Themes Seeding
export const INITIAL_MASTER_THEMES = [
  {
    themeId: 'fashion_minimal',
    name: 'KenaX Fashion Minimal',
    nameBn: 'কেনাক্স ফ্যাশন মিনিমাল',
    description: 'Clean, elegant, high-conversion minimalist storefront optimized for Bangladeshi fashion apparel.',
    descriptionBn: 'পরিচ্ছন্ন, মার্জিত ও আধুনিক মিনিমালিস্ট ফ্যাশন শপ স্টোরফ্রন্ট।',
    coverImageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
    category: 'FASHION',
    layoutType: 'MINIMAL',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlansJson: '["plan_free","plan_starter","plan_pro","plan_vip"]',
    currentVersion: '1.2.0',
    designTokensJson: JSON.stringify({
      ...DEFAULT_DESIGN_TOKENS,
      primaryColor: '#1E1B4B',
      accentColor: '#E11D48',
    }),
    headerConfigJson: JSON.stringify({
      layout: 'STANDARD',
      headerHeightPx: 64,
      logoAlignment: 'LEFT',
      showStoreName: true,
      showTagline: true,
      showAnnouncementBar: true,
      announcementTextEn: '✨ Free Cash On Delivery inside Dhaka on orders over ৳2,500!',
      announcementTextBn: '✨ ২৫০০ টাকার বেশি অর্ডারে ফ্রী ডেলিভারি চার্জ সুবিধা!',
      stickyHeader: true,
      showSearchBar: true,
      showAccountIcon: true,
      showWishlistIcon: true,
      showCartIcon: true,
    }),
    homepageSectionsJson: JSON.stringify([
      { id: 'sec-1', type: 'HERO_BANNER', titleEn: 'Hero Showcase', titleBn: 'হিরো ব্যানার', enabled: true, displayOrder: 1 },
      { id: 'sec-2', type: 'FEATURED_CATEGORIES', titleEn: 'Shop by Category', titleBn: 'ক্যাটাগরি সমূহ', enabled: true, displayOrder: 2 },
      { id: 'sec-3', type: 'FEATURED_PRODUCTS', titleEn: 'Trending Arrivals', titleBn: 'নতুন প্রিমিয়াম স্টক', enabled: true, displayOrder: 3 },
      { id: 'sec-4', type: 'TRUST_BADGES', titleEn: 'Trust Badges', titleBn: 'আমাদের প্রতিশ্রুতি', enabled: true, displayOrder: 4 },
      { id: 'sec-5', type: 'FOOTER', titleEn: 'Store Footer', titleBn: 'ফুটার সেকশন', enabled: true, displayOrder: 5 },
    ]),
    productCardConfigJson: JSON.stringify({
      imageAspectRatio: '3:4',
      imageFit: 'cover',
      showDiscountBadge: true,
      showStockBadge: true,
      showWishlistButton: true,
      showQuickView: true,
      cardBorderRadiusPx: 12,
      cardShadow: 'subtle',
      desktopGridColumns: 4,
      mobileGridColumns: 2,
    }),
    pageTemplatesJson: JSON.stringify({
      categoryPage: 'GRID_WITH_SIDEBAR_FILTERS',
      productDetailPage: 'LARGE_GALLERY_PLUS_STICKY_BUY',
      cartPage: 'DRAWER_OR_FULL_PAGE',
      checkoutPage: 'EXPRESS_ONE_PAGE_BD',
    }),
    footerConfigJson: JSON.stringify({
      layout: 'STANDARD_4_COL',
      showBrandSection: true,
      showQuickLinks: true,
      showCustomerService: true,
      showContactInfo: true,
      showSocialIcons: true,
      showPaymentMethods: true,
      copyrightTextEn: '© 2026 Powered by KenaX BD Marketplace Engine.',
      copyrightTextBn: '© ২০২৬ সর্বস্বত্ব সংরক্ষিত KenaX BD Marketplace।',
    }),
    customCss: '/* Fashion Minimal Custom Styling */\n.product-card:hover { transform: translateY(-2px); transition: all 0.2s ease; }',
    createdBy: 'KenaX Design System',
  },
  {
    themeId: 'gadget_pro',
    name: 'Tech & Gadget Pro',
    nameBn: 'টেক ও গ্যাজেট প্রো',
    description: 'Dark-tinted, modern tech-focused layout with spec tables and fast quick-buy checkout.',
    descriptionBn: 'ইলেকট্রনিক্স ও গ্যাজেট শপের জন্য স্পেসিফিকেশন হাইলাইট সহ ডার্ক থিম।',
    coverImageUrl: 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80',
    category: 'ELECTRONICS',
    layoutType: 'GRID',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlansJson: '["plan_free","plan_starter","plan_pro","plan_vip"]',
    currentVersion: '1.1.0',
    designTokensJson: JSON.stringify({
      ...DEFAULT_DESIGN_TOKENS,
      primaryColor: '#0F172A',
      secondaryColor: '#1E293B',
      accentColor: '#2563EB',
    }),
    headerConfigJson: JSON.stringify({
      layout: 'SEARCH_EXPANDED',
      headerHeightPx: 70,
      logoAlignment: 'LEFT',
      showStoreName: true,
      showTagline: true,
      showAnnouncementBar: true,
      announcementTextEn: '🔥 Genuine Gadgets & 7-Day Replacement Guarantee!',
      announcementTextBn: '🔥 ১০০% অরিজিনাল গ্যাজেট ও ৭ দিনের রিপ্লেসমেন্ট সুবিধা!',
      stickyHeader: true,
      showSearchBar: true,
      showAccountIcon: true,
      showWishlistIcon: true,
      showCartIcon: true,
    }),
    homepageSectionsJson: JSON.stringify([
      { id: 'sec-1', type: 'HERO_BANNER', titleEn: 'Tech Gadget Launch', titleBn: 'গ্যাজেট ফেস্ট', enabled: true, displayOrder: 1 },
      { id: 'sec-2', type: 'FEATURED_PRODUCTS', titleEn: 'Top Tech Choices', titleBn: 'সেরা টেক গ্যাজেটস', enabled: true, displayOrder: 2 },
      { id: 'sec-3', type: 'SERVICE_HIGHLIGHTS', titleEn: 'Fast Express Delivery', titleBn: 'দ্রুত ডেলিভারি', enabled: true, displayOrder: 3 },
      { id: 'sec-4', type: 'FOOTER', titleEn: 'Footer', titleBn: 'ফুটার', enabled: true, displayOrder: 4 },
    ]),
    productCardConfigJson: JSON.stringify({
      imageAspectRatio: '1:1',
      imageFit: 'contain',
      showDiscountBadge: true,
      showStockBadge: true,
      showWishlistButton: true,
      showQuickView: true,
      cardBorderRadiusPx: 10,
      cardShadow: 'medium',
      desktopGridColumns: 4,
      mobileGridColumns: 2,
    }),
    pageTemplatesJson: JSON.stringify({
      categoryPage: 'GRID_TECH_FILTERS',
      productDetailPage: 'SPEC_TABLE_DETAILS',
      cartPage: 'EXPRESS_CART',
      checkoutPage: 'EXPRESS_ONE_PAGE_BD',
    }),
    footerConfigJson: JSON.stringify({
      layout: 'MODERN_DARK',
      showBrandSection: true,
      showQuickLinks: true,
      showCustomerService: true,
      showContactInfo: true,
      showSocialIcons: true,
      showPaymentMethods: true,
      copyrightTextEn: '© 2026 Tech & Gadgets Marketplace.',
      copyrightTextBn: '© ২০২৬ টেক ও গ্যাজেটস মার্কেটপ্লেস।',
    }),
    customCss: '/* Gadget Pro High Contrast Styling */',
    createdBy: 'KenaX Design System',
  },
  {
    themeId: 'luxury_boutique',
    name: 'Royal Heritage & Luxury',
    nameBn: 'রয়্যাল হেরিটেজ ও লাক্সারি',
    description: 'Gold-accented luxury theme for Jamdani sarees, Panjabis, and premium traditional crafts.',
    descriptionBn: 'ঐতিহ্যবাহী শাড়ি, পাঞ্জাবি ও প্রিমিয়াম লাক্সারি শপের জন্য গোল্ডেন একসেন্ট থিম।',
    coverImageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    category: 'LUXURY',
    layoutType: 'SPLIT',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlansJson: '["plan_starter","plan_pro","plan_vip"]',
    currentVersion: '1.0.0',
    designTokensJson: JSON.stringify({
      ...DEFAULT_DESIGN_TOKENS,
      primaryColor: '#2D0B0B',
      secondaryColor: '#4A1212',
      accentColor: '#D97706',
    }),
    headerConfigJson: JSON.stringify({
      layout: 'CENTERED',
      headerHeightPx: 80,
      logoAlignment: 'CENTER',
      showStoreName: true,
      showTagline: true,
      showAnnouncementBar: true,
      announcementTextEn: '👑 Handcrafted Elegance — COD Available Nationwide',
      announcementTextBn: '👑 প্রিমিয়াম হাতের কাজ — সারাদেশে ক্যাশ অন ডেলিভারি',
      stickyHeader: true,
      showSearchBar: true,
      showAccountIcon: true,
      showWishlistIcon: true,
      showCartIcon: true,
    }),
    homepageSectionsJson: JSON.stringify([
      { id: 'sec-1', type: 'HERO_BANNER', titleEn: 'Luxury Editorial', titleBn: 'হেরিটেজ কালেকশন', enabled: true, displayOrder: 1 },
      { id: 'sec-2', type: 'PRODUCT_COLLECTIONS', titleEn: 'Signature Collection', titleBn: 'সিগনেচার শাড়ি ও পাঞ্জাবি', enabled: true, displayOrder: 2 },
      { id: 'sec-3', type: 'TESTIMONIALS', titleEn: 'Client Reviews', titleBn: 'কাস্টমার রিভিউ', enabled: true, displayOrder: 3 },
      { id: 'sec-4', type: 'FOOTER', titleEn: 'Footer', titleBn: 'ফুটার', enabled: true, displayOrder: 4 },
    ]),
    productCardConfigJson: JSON.stringify({
      imageAspectRatio: '3:4',
      imageFit: 'cover',
      showDiscountBadge: true,
      showStockBadge: true,
      showWishlistButton: true,
      showQuickView: true,
      cardBorderRadiusPx: 16,
      cardShadow: 'subtle',
      desktopGridColumns: 3,
      mobileGridColumns: 2,
    }),
    pageTemplatesJson: JSON.stringify({
      categoryPage: 'EDITORIAL_GRID',
      productDetailPage: 'HERITAGE_LOOKBOOK',
      cartPage: 'FULL_PAGE',
      checkoutPage: 'EXPRESS_ONE_PAGE_BD',
    }),
    footerConfigJson: JSON.stringify({
      layout: 'BOLD_CORPORATE',
      showBrandSection: true,
      showQuickLinks: true,
      showCustomerService: true,
      showContactInfo: true,
      showSocialIcons: true,
      showPaymentMethods: true,
      copyrightTextEn: '© 2026 Heritage Luxury Store.',
      copyrightTextBn: '© ২০২৬ রয়্যাল হেরিটেজ ক্যাটালগ।',
    }),
    customCss: '/* Royal Heritage Golden Accent Styling */',
    createdBy: 'KenaX Design System',
  },
];

// Helper: Seed master themes if DB table is empty
export async function ensureMasterThemesSeeded() {
  try {
    const existing = await db.select().from(themeMasters).limit(1);
    if (existing.length === 0) {
      for (const t of INITIAL_MASTER_THEMES) {
        await db.insert(themeMasters).values(t as any).onConflictDoNothing();
        // Seed default permission
        await db.insert(themePermissions).values({
          themeId: t.themeId,
          planId: null,
          allowLogoEdit: true,
          allowStoreNameEdit: true,
          allowBrandColorsEdit: true,
          allowTypographyEdit: true,
          allowHomepageSectionsEdit: true,
          allowSectionReorder: true,
          allowProductCardStyleEdit: true,
          allowHeaderLayoutEdit: true,
          allowFooterLayoutEdit: true,
          allowCustomCss: false,
          allowAdvancedCode: false,
          presetTier: 'STANDARD',
        } as any);
      }
    }
  } catch (err) {
    console.error('Master themes auto-seed skipped/failed:', err);
  }
}

// 1. Get All Master Themes
export async function getThemeMasters(
  filterStatus: string = 'ALL',
  filterCategory: string = 'ALL'
) {
  await ensureMasterThemesSeeded();
  let records = await db.select().from(themeMasters).orderBy(desc(themeMasters.updatedAt));
  if (filterStatus !== 'ALL') {
    records = records.filter((r) => r.status === filterStatus);
  }
  if (filterCategory !== 'ALL') {
    records = records.filter((r) => r.category === filterCategory);
  }
  return records;
}

// 2. Get Single Master Theme by themeId
export async function getThemeMasterByThemeId(themeId: string) {
  await ensureMasterThemesSeeded();
  const found = await db.select().from(themeMasters).where(eq(themeMasters.themeId, themeId)).limit(1);
  return found[0] || null;
}

// 3. Create New Theme Master
export async function createThemeMaster(data: {
  themeId: string;
  name: string;
  nameBn?: string;
  description: string;
  descriptionBn?: string;
  category: string;
  layoutType: string;
  status?: string;
  availability?: string;
  allowedPlansJson?: string;
  allowedResellersJson?: string;
  designTokensJson?: string;
  headerConfigJson?: string;
  homepageSectionsJson?: string;
  productCardConfigJson?: string;
  pageTemplatesJson?: string;
  footerConfigJson?: string;
  customCss?: string;
  createdBy?: string;
  actorUid: string;
  actorEmail: string;
}) {
  await ensureMasterThemesSeeded();

  // Validate duplicate slug/themeId
  const existing = await getThemeMasterByThemeId(data.themeId);
  if (existing) {
    throw new Error(`A theme with ID/slug "${data.themeId}" already exists. Please choose a unique slug.`);
  }

  const newRecord = {
    themeId: data.themeId,
    name: data.name,
    nameBn: data.nameBn || data.name,
    description: data.description,
    descriptionBn: data.descriptionBn || data.description,
    coverImageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
    category: data.category || 'FASHION',
    layoutType: data.layoutType || 'MODERN',
    status: data.status || 'DRAFT',
    availability: data.availability || 'ALL_RESELLERS',
    allowedPlansJson: data.allowedPlansJson || '["plan_free","plan_starter","plan_pro","plan_vip"]',
    allowedResellersJson: data.allowedResellersJson || '[]',
    currentVersion: '1.0.0',
    designTokensJson: data.designTokensJson || JSON.stringify(DEFAULT_DESIGN_TOKENS),
    headerConfigJson: data.headerConfigJson || JSON.stringify({ layout: 'STANDARD', stickyHeader: true, showSearchBar: true }),
    homepageSectionsJson: data.homepageSectionsJson || JSON.stringify([
      { id: 'sec-1', type: 'HERO_BANNER', titleEn: 'Hero Showcase', titleBn: 'হিরো সেকশন', enabled: true, displayOrder: 1 },
      { id: 'sec-2', type: 'FEATURED_PRODUCTS', titleEn: 'Featured Items', titleBn: 'পণ্য তালিকা', enabled: true, displayOrder: 2 },
      { id: 'sec-3', type: 'FOOTER', titleEn: 'Footer', titleBn: 'ফুটার', enabled: true, displayOrder: 3 },
    ]),
    productCardConfigJson: data.productCardConfigJson || JSON.stringify({ imageAspectRatio: '1:1', desktopGridColumns: 4, mobileGridColumns: 2 }),
    pageTemplatesJson: data.pageTemplatesJson || JSON.stringify({ checkoutPage: 'EXPRESS_ONE_PAGE_BD' }),
    footerConfigJson: data.footerConfigJson || JSON.stringify({ layout: 'STANDARD_4_COL', showSocialIcons: true }),
    customCss: data.customCss || '',
    createdBy: data.createdBy || 'Super Admin',
  };

  const inserted = await db.insert(themeMasters).values(newRecord as any).returning();
  const createdTheme = inserted[0];

  // Create initial version snapshot
  await db.insert(themeVersions).values({
    themeMasterId: createdTheme.id,
    themeId: createdTheme.themeId,
    versionNumber: '1.0.0',
    changeSummary: 'Initial theme creation',
    configSnapshotJson: JSON.stringify(createdTheme),
    customCssSnapshot: createdTheme.customCss || '',
    editedByUid: data.actorUid,
    editedByEmail: data.actorEmail,
    isPublished: createdTheme.status === 'PUBLISHED',
  });

  // Seed default permission tier
  await db.insert(themePermissions).values({
    themeId: createdTheme.themeId,
    planId: null,
    allowLogoEdit: true,
    allowStoreNameEdit: true,
    allowBrandColorsEdit: true,
    allowTypographyEdit: true,
    allowHomepageSectionsEdit: true,
    allowSectionReorder: false,
    allowProductCardStyleEdit: false,
    allowHeaderLayoutEdit: false,
    allowFooterLayoutEdit: false,
    allowCustomCss: false,
    allowAdvancedCode: false,
    presetTier: 'STANDARD',
  });

  // Audit Log
  await db.insert(themeAuditLogs).values({
    themeId: createdTheme.themeId,
    themeName: createdTheme.name,
    action: 'CREATED',
    actorUid: data.actorUid,
    actorEmail: data.actorEmail,
    actorRole: 'SUPER_ADMIN',
    details: `Theme created with status ${createdTheme.status} and category ${createdTheme.category}.`,
    snapshotAfterJson: JSON.stringify(createdTheme),
  });

  return createdTheme;
}

// 4. Update Existing Master Theme
export async function updateThemeMaster(
  themeId: string,
  updates: Partial<typeof themeMasters.$inferInsert>,
  actorUid: string,
  actorEmail: string,
  changeSummary: string = 'Updated theme configuration'
) {
  const current = await getThemeMasterByThemeId(themeId);
  if (!current) throw new Error(`Theme "${themeId}" not found.`);

  const snapshotBefore = JSON.stringify(current);

  const newVersionParts = current.currentVersion.split('.').map(Number);
  newVersionParts[2] = (newVersionParts[2] || 0) + 1;
  const nextVersion = newVersionParts.join('.');

  const updatePayload = {
    ...updates,
    currentVersion: nextVersion,
    updatedAt: new Date(),
  };

  const updatedRows = await db
    .update(themeMasters)
    .set(updatePayload as any)
    .where(eq(themeMasters.themeId, themeId))
    .returning();

  const updatedTheme = updatedRows[0];

  // Save Version Snapshot
  await db.insert(themeVersions).values({
    themeMasterId: updatedTheme.id,
    themeId: updatedTheme.themeId,
    versionNumber: nextVersion,
    changeSummary,
    configSnapshotJson: JSON.stringify(updatedTheme),
    customCssSnapshot: updatedTheme.customCss || '',
    editedByUid: actorUid,
    editedByEmail: actorEmail,
    isPublished: updatedTheme.status === 'PUBLISHED',
  });

  // Audit Log
  await db.insert(themeAuditLogs).values({
    themeId,
    themeName: updatedTheme.name,
    action: 'EDITED',
    actorUid,
    actorEmail,
    actorRole: 'SUPER_ADMIN',
    details: changeSummary,
    snapshotBeforeJson: snapshotBefore,
    snapshotAfterJson: JSON.stringify(updatedTheme),
  });

  return updatedTheme;
}

// 5. Duplicate Theme Master
export async function duplicateThemeMaster(
  sourceThemeId: string,
  newThemeId: string,
  newName: string,
  actorUid: string,
  actorEmail: string
) {
  const source = await getThemeMasterByThemeId(sourceThemeId);
  if (!source) throw new Error(`Source theme "${sourceThemeId}" not found.`);

  const duplicateData = {
    themeId: newThemeId,
    name: newName,
    nameBn: `${source.nameBn || source.name} (কপি)`,
    description: `Duplicated from ${source.name}. ${source.description}`,
    descriptionBn: source.descriptionBn || undefined,
    category: source.category,
    layoutType: source.layoutType,
    status: 'DRAFT',
    availability: source.availability,
    allowedPlansJson: source.allowedPlansJson,
    allowedResellersJson: source.allowedResellersJson,
    designTokensJson: source.designTokensJson,
    headerConfigJson: source.headerConfigJson,
    homepageSectionsJson: source.homepageSectionsJson,
    productCardConfigJson: source.productCardConfigJson,
    pageTemplatesJson: source.pageTemplatesJson,
    footerConfigJson: source.footerConfigJson,
    customCss: source.customCss || undefined,
    createdBy: `Super Admin (Copy of ${source.name})`,
    actorUid,
    actorEmail,
  };

  const created = await createThemeMaster(duplicateData);

  await db.insert(themeAuditLogs).values({
    themeId: newThemeId,
    themeName: newName,
    action: 'DUPLICATED',
    actorUid,
    actorEmail,
    actorRole: 'SUPER_ADMIN',
    details: `Duplicated from master theme "${sourceThemeId}".`,
  });

  return created;
}

// 6. Get Theme Versions
export async function getThemeVersions(themeId: string) {
  return await db
    .select()
    .from(themeVersions)
    .where(eq(themeVersions.themeId, themeId))
    .orderBy(desc(themeVersions.createdAt));
}

// 7. Restore Version
export async function restoreThemeVersion(
  themeId: string,
  versionId: number,
  actorUid: string,
  actorEmail: string
) {
  const foundVersion = await db.select().from(themeVersions).where(eq(themeVersions.id, versionId)).limit(1);
  if (foundVersion.length === 0) throw new Error(`Version ID ${versionId} not found.`);

  const versionRecord = foundVersion[0];
  const snapshotData = JSON.parse(versionRecord.configSnapshotJson);

  const restored = await updateThemeMaster(
    themeId,
    {
      designTokensJson: snapshotData.designTokensJson,
      headerConfigJson: snapshotData.headerConfigJson,
      homepageSectionsJson: snapshotData.homepageSectionsJson,
      productCardConfigJson: snapshotData.productCardConfigJson,
      pageTemplatesJson: snapshotData.pageTemplatesJson,
      footerConfigJson: snapshotData.footerConfigJson,
      customCss: snapshotData.customCss,
    },
    actorUid,
    actorEmail,
    `Restored from version ${versionRecord.versionNumber}`
  );

  await db.insert(themeAuditLogs).values({
    themeId,
    themeName: restored.name,
    action: 'VERSION_RESTORED',
    actorUid,
    actorEmail,
    actorRole: 'SUPER_ADMIN',
    details: `Restored theme configuration to version ${versionRecord.versionNumber}.`,
  });

  return restored;
}

// 8. Get / Update Theme Permissions
export async function getThemePermissions(themeId: string) {
  const perms = await db.select().from(themePermissions).where(eq(themePermissions.themeId, themeId));
  if (perms.length === 0) {
    // Return default permissions object
    return {
      themeId,
      planId: null,
      allowLogoEdit: true,
      allowStoreNameEdit: true,
      allowBrandColorsEdit: true,
      allowTypographyEdit: true,
      allowHomepageSectionsEdit: true,
      allowSectionReorder: false,
      allowProductCardStyleEdit: false,
      allowHeaderLayoutEdit: false,
      allowFooterLayoutEdit: false,
      allowCustomCss: false,
      allowAdvancedCode: false,
      presetTier: 'STANDARD',
    };
  }
  return perms[0];
}

export async function updateThemePermissions(
  themeId: string,
  updates: Partial<typeof themePermissions.$inferInsert>,
  actorUid: string,
  actorEmail: string
) {
  const existing = await db.select().from(themePermissions).where(eq(themePermissions.themeId, themeId)).limit(1);
  let savedPerm;
  if (existing.length === 0) {
    const inserted = await db.insert(themePermissions).values({ ...updates, themeId } as any).returning();
    savedPerm = inserted[0];
  } else {
    const updated = await db
      .update(themePermissions)
      .set({ ...updates, updatedAt: new Date() } as any)
      .where(eq(themePermissions.themeId, themeId))
      .returning();
    savedPerm = updated[0];
  }

  await db.insert(themeAuditLogs).values({
    themeId,
    themeName: themeId,
    action: 'PERMISSIONS_UPDATED',
    actorUid,
    actorEmail,
    actorRole: 'SUPER_ADMIN',
    details: `Updated reseller customization permissions for theme ${themeId}. Preset: ${savedPerm.presetTier}.`,
  });

  return savedPerm;
}

// 9. Get Audit Logs
export async function getThemeAuditLogs(themeId?: string) {
  let query = db.select().from(themeAuditLogs);
  if (themeId) {
    return await query.where(eq(themeAuditLogs.themeId, themeId)).orderBy(desc(themeAuditLogs.createdAt)).limit(50);
  }
  return await query.orderBy(desc(themeAuditLogs.createdAt)).limit(100);
}

// 10. Tenant Theme Assignment Helpers
export async function getTenantThemeAssignment(storeId: number) {
  const found = await db.select().from(tenantThemeAssignments).where(eq(tenantThemeAssignments.storeId, storeId)).limit(1);
  return found[0] || null;
}

export async function setTenantThemeAssignment(
  storeId: number,
  resellerUid: string,
  themeId: string,
  customizations: Record<string, any> = {},
  customCss?: string
) {
  const existing = await getTenantThemeAssignment(storeId);
  let assignment;
  if (existing) {
    const updated = await db
      .update(tenantThemeAssignments)
      .set({
        activeThemeId: themeId,
        customizationsJson: JSON.stringify(customizations),
        customCss: customCss || existing.customCss,
        updatedAt: new Date(),
      })
      .where(eq(tenantThemeAssignments.storeId, storeId))
      .returning();
    assignment = updated[0];
  } else {
    const inserted = await db.insert(tenantThemeAssignments).values({
      storeId,
      resellerUid,
      activeThemeId: themeId,
      activeVersion: '1.0.0',
      customizationsJson: JSON.stringify(customizations),
      customCss: customCss || '',
    }).returning();
    assignment = inserted[0];
  }

  // Also update store templateId in stores table
  await db.update(stores).set({ templateId: themeId }).where(eq(stores.id, storeId));

  return assignment;
}
