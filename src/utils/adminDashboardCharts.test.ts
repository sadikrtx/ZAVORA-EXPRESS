import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminTabCharts, prepareSmartPieData } from './adminDashboardCharts';

test('prepareSmartPieData filters zeros/NaN, sorts descending, computes percentages, and merges tail into Other', () => {
  const result = prepareSmartPieData(
    [
      { id: 'a', labelEn: 'Tiny 1', labelBn: 'ক্ষুদ্র ১', value: 1 },
      { id: 'b', labelEn: 'Zero', labelBn: 'শূন্য', value: 0 },
      { id: 'c', labelEn: 'Negative', labelBn: 'নেগেটিভ', value: -5 },
      { id: 'd', labelEn: 'Invalid', labelBn: 'অবৈধ', value: Number.NaN },
      { id: 'e', labelEn: 'Alpha', labelBn: 'আলফা', value: 60 },
      { id: 'f', labelEn: 'Beta', labelBn: 'বিটা', value: 25 },
      { id: 'g', labelEn: 'Gamma', labelBn: 'গামা', value: 10 },
      { id: 'h', labelEn: 'Delta', labelBn: 'ডেল্টা', value: 3 },
      { id: 'i', labelEn: 'Epsilon', labelBn: 'এপসাইলন', value: 1 },
    ],
    'bn',
    { maxSlices: 3, minSlicePercent: 3 }
  );

  assert.equal(result.isEmpty, false);
  assert.equal(result.total, 100);
  assert.equal(result.slices[0].name, 'আলফা');
  assert.equal(result.slices[0].percentLabel, '60.0%');
  assert.equal(result.dominantSlice?.id, 'e');
  const lastSlice = result.slices[result.slices.length - 1];
  assert.equal(lastSlice.id, 'other');
  assert.equal(lastSlice.name, 'অন্যান্য');
  assert.equal(lastSlice.value, 5);
});

test('prepareSmartPieData returns clean empty state when all values are zero', () => {
  const empty = prepareSmartPieData(
    [
      { labelEn: 'None', labelBn: 'নেই', value: 0 },
      { labelEn: 'Null', labelBn: 'শূন্য', value: 0 },
    ],
    'en'
  );
  assert.equal(empty.isEmpty, true);
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.slices, []);
  assert.equal(empty.dominantSlice, null);
});

const SAMPLE_ADMIN_DATA = {
  stats: {
    deliveredOrders: 12,
    shippedOrders: 4,
    processingOrders: 3,
    pendingOrders: 2,
    cancelledOrders: 1,
    completedSalesBdt: 48000,
    realizedPlatformCommissionBdt: 2400,
    totalRefundsBdt: 600,
  },
  users: [
    { uid: 'u1', role: 'CUSTOMER', accountStatus: 'APPROVED', createdAt: '2026-11-10T10:00:00Z' },
    { uid: 'u2', role: 'RESELLER', accountStatus: 'APPROVED', planId: 'plan_pro', createdAt: '2026-11-11T10:00:00Z' },
    { uid: 'u3', role: 'MODERATOR', accountStatus: 'APPROVED', createdAt: '2026-11-12T10:00:00Z' },
    { uid: 'u4', role: 'RESELLER', accountStatus: 'PENDING_APPROVAL', planId: 'plan_free', createdAt: '2026-11-13T10:00:00Z' },
  ],
  orders: [
    {
      id: 1,
      storeId: 1,
      orderStatus: 'DELIVERED',
      paymentMethod: 'COD',
      cityZone: 'INSIDE_DHAKA',
      totalAmountBdt: 2400,
      refundAmountBdt: 0,
      itemsSnapshotJson: JSON.stringify([{ category: 'Apparel', quantity: 2, unitPriceBdt: 1200 }]),
      createdAt: '2026-11-14T10:00:00Z',
    },
    {
      id: 2,
      storeId: 1,
      orderStatus: 'CANCELLED',
      paymentMethod: 'BKASH',
      cityZone: 'OUTSIDE_DHAKA',
      totalAmountBdt: 1500,
      refundAmountBdt: 500,
      itemsSnapshotJson: JSON.stringify([{ category: 'Gadgets', quantity: 1, unitPriceBdt: 1500 }]),
      createdAt: '2026-11-15T10:00:00Z',
    },
  ],
  stores: [
    { id: 1, name: 'Dhaka Style', slug: 'dhaka-style', status: 'PUBLISHED', customDomain: 'shop.dhaka.bd', domainVerified: true, codEnabled: true, publicDiscoveryEnabled: true, templateId: 'fashion_minimal', homepageLayout: 'split_hero_grid' },
    { id: 2, name: 'Chattogram Mart', slug: 'ctg-mart', status: 'DRAFT', customDomain: '', domainVerified: false, codEnabled: false, publicDiscoveryEnabled: false, templateId: 'tech_modern', homepageLayout: 'editorial_minimal' },
  ],
  leaderboard: [
    { uid: 'u2', fullName: 'Tariqul Islam', storeName: 'Dhaka Style', completedSalesBdt: 48000, totalOrders: 15, fulfillmentCompletionRate: 92 },
    { uid: 'u4', fullName: 'Karim Traders', storeName: 'Chattogram Mart', completedSalesBdt: 12000, totalOrders: 5, fulfillmentCompletionRate: 64 },
  ],
  resellerProducts: [
    { id: 1, storeId: 1, category: 'Apparel', publicationStatus: 'PUBLISHED', ownershipType: 'RESELLER_OWNED', stockQuantity: 20, duplicateFlagged: false },
    { id: 2, storeId: 2, category: 'Electronics', publicationStatus: 'DRAFT', ownershipType: 'MARKETPLACE_IMPORTED', stockQuantity: 8, duplicateFlagged: true },
  ],
  marketplaceProducts: [
    { id: 10, title: 'Silk Panjabi', category: 'Apparel', wholesaleCostBdt: 1200, suggestedRetailPriceBdt: 1950 },
  ],
  brands: [{ id: 1, name: 'Zavora Wear', verificationStatus: 'VERIFIED', minMarginPercent: 20 }],
  sources: [{ id: 1, displayName: 'API Sync', lastSyncStatus: 'SUCCESS' }],
  permissions: [{ id: 1, resellerUid: 'u2', resellerName: 'Tariqul', status: 'APPROVED' }],
  plans: [
    { id: 'plan_free', nameEn: 'Free', nameBn: 'ফ্রি', monthlyPriceBdt: 0, commissionRatePercent: 5, maxOwnProducts: 20 },
    { id: 'plan_pro', nameEn: 'Pro', nameBn: 'প্রো', monthlyPriceBdt: 1490, commissionRatePercent: 3, maxOwnProducts: 250 },
  ],
  features: [{ key: 'f1', isEnabled: true }, { key: 'f2', isEnabled: false }],
  ledger: [{ id: 1, transactionCode: 'TXN-1001', amountBdt: 2400 }],
  withdrawals: [{ id: 1, status: 'PENDING', amountBdt: 1500 }],
  notifications: [{ id: 1, titleEn: 'Alert' }],
  auditLogs: [{ id: 1, actorEmail: 'admin@zavora.bd', actorRole: 'SUPER_ADMIN', targetEntity: 'orders' }],
  copyrightClaims: [{ id: 1, status: 'OPEN_REVIEW' }],
  serviceOrders: [{ id: 1, status: 'COMPLETED' }],
  serviceCatalog: [{ id: 1, titleEn: 'Pixel Setup', titleBn: 'পিক্সেল সেটআপ', startingPriceBdt: 1500, categorySlug: 'marketing' }],
  productCategories: [{ id: 1, level: 'CATEGORY' }],
  productBrands: [{ id: 1, name: 'Local' }],
  categoryRequests: [{ id: 1, status: 'PENDING' }],
};

test('buildAdminTabCharts generates at least 1 pie and 1 graph chart for all 26 Super Admin functions', () => {
  const all26Tabs = [
    'OVERVIEW',
    'USER_MANAGEMENT',
    'REPORTS',
    'ORDERS',
    'RESELLERS',
    'RESELLER_PERFORMANCE',
    'STORES',
    'PRODUCTS',
    'MARKETPLACE_CATALOG',
    'SOURCES',
    'PERMISSIONS',
    'WITHDRAWALS',
    'PLANS',
    'PRODUCT_LOSS_DAMAGE',
    'SERVICES_HUB',
    'LANDING_PAGE_TEMPLATES',
    'THEME_DESIGN',
    'THEME_PERMISSIONS',
    'TRACK_YOUR_ORDER_PERMISSIONS',
    'CUSTOM_DOMAINS',
    'STAFF',
    'AUDIT_LOGS',
    'FEATURES',
    'TUTORIALS',
    'FOOTER_CMS',
    'SETTINGS',
  ];

  for (const tab of all26Tabs) {
    const specs = buildAdminTabCharts(tab, SAMPLE_ADMIN_DATA, 'bn');
    assert.ok(specs.length >= 2, `${tab} must have >= 2 charts, got ${specs.length}`);
    const hasPie = specs.some((s) => s.kind === 'pie');
    const hasGraph = specs.some((s) => s.kind !== 'pie');
    assert.equal(hasPie, true, `${tab} must include at least one Pie chart`);
    assert.equal(hasGraph, true, `${tab} must include at least one Graph chart`);
  }

  // High-priority analytical tabs should get 3-4 rich charts
  assert.equal(buildAdminTabCharts('OVERVIEW', SAMPLE_ADMIN_DATA, 'bn').length, 4);
  assert.equal(buildAdminTabCharts('REPORTS', SAMPLE_ADMIN_DATA, 'bn').length, 4);
  assert.equal(buildAdminTabCharts('USER_MANAGEMENT', SAMPLE_ADMIN_DATA, 'bn').length, 3);
  assert.equal(buildAdminTabCharts('ORDERS', SAMPLE_ADMIN_DATA, 'bn').length, 3);
  assert.equal(buildAdminTabCharts('WITHDRAWALS', SAMPLE_ADMIN_DATA, 'bn').length, 3);
  assert.equal(buildAdminTabCharts('PRODUCTS', SAMPLE_ADMIN_DATA, 'bn').length, 3);
});
