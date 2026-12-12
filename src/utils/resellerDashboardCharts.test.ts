import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_THEME_DESIGN_MODULES,
  DEFAULT_RESELLER_THEME_DESIGN_SETTINGS,
} from './businessRules';
import { buildResellerTabCharts, ResellerChartsWorkspaceInput } from './resellerDashboardCharts';

const ALL_RESELLER_TABS = [
  'overview',
  'themeDesign',
  'customDomain',
  'myStore',
  'storeSettings',
  'storePolicies',
  'landingPages',
  'orders',
  'landingPageOrders',
  'payments',
  'orderSettings',
  'coupons',
  'incompleteOrders',
  'cartActivities',
  'wishlistActivities',
  'allProducts',
  'myProducts',
  'addProduct',
  'inventory',
  'productVariants',
  'privateMarketplace',
  'importedProducts',
  'myPermissions',
  'dropSuppliers',
  'dropOnStock',
  'dropDealers',
  'partnersOverview',
  'categoriesBrands',
  'categories',
  'brands',
  'customers',
  'customerReviews',
  'ipAddress',
  'blockList',
  'hrStaff',
  'hrRoles',
  'profitAnalytics',
  'sales',
  'confirmedOrders',
  'courierIntegration',
  'deliveryZones',
  'shipmentAudit',
  'fraudChecker',
  'smsAlert',
  'whatsappAutomation',
  'telegramBot',
  'gmailAlert',
  'messages',
  'accountingOverview',
  'accountingSpends',
  'accountingIncomes',
  'accountingPartners',
  'accountingInvestments',
  'servicesHub',
  'tutorials',
  'lossDamageOverview',
  'wallet',
  'subscription',
  'profileSecurity',
  'notifications',
];

const SAMPLE_WORKSPACE: ResellerChartsWorkspaceInput = {
  user: { uid: 'res_1', role: 'RESELLER', isActive: true, walletBalanceBdt: 12500 },
  plan: { code: 'PRO', monthlyPriceBdt: 1490 },
  allPlans: [
    { code: 'FREE', nameEn: 'Starter', monthlyPriceBdt: 0 },
    { code: 'PRO', nameEn: 'Pro Growth', monthlyPriceBdt: 1490 },
  ],
  store: { id: 1, name: 'Dhaka Style Studio', slug: 'dhaka-style-studio', logoUrl: 'https://x.com/l.png' },
  products: [
    { id: 1, title: 'Muslin Jamdani', category: 'Saree', brand: 'Zavora', ownershipType: 'RESELLER_OWNED', stockQuantity: 18 },
    { id: 2, title: 'Leather Wallet', category: 'Accessories', brand: 'Apex', ownershipType: 'MARKETPLACE', stockQuantity: 4 },
    { id: 3, title: 'Cotton Panjabi', category: 'Mens', brand: 'Zavora', ownershipType: 'RESELLER_OWNED', stockQuantity: 0 },
  ],
  orders: [
    {
      id: 101,
      orderStatus: 'DELIVERED',
      paymentMethod: 'COD',
      orderSource: 'WHATSAPP',
      cityZone: 'INSIDE_DHAKA',
      courierPartner: 'Steadfast',
      totalAmountBdt: 3200,
      wholesaleTotalBdt: 2100,
      profitBdt: 1100,
      createdAt: '2026-11-01T10:00:00Z',
      items: [{ productId: 1, title: 'Muslin Jamdani', quantity: 1, unitPriceBdt: 3200, lineTotalBdt: 3200 }],
    },
    {
      id: 102,
      orderStatus: 'PLACED',
      paymentMethod: 'BKASH',
      orderSource: 'STOREFRONT',
      cityZone: 'OUTSIDE_DHAKA',
      courierPartner: 'Pathao',
      totalAmountBdt: 1500,
      wholesaleTotalBdt: 1000,
      createdAt: '2026-11-02T12:00:00Z',
      items: [{ productId: 2, title: 'Leather Wallet', quantity: 1, unitPriceBdt: 1500, lineTotalBdt: 1500 }],
    },
  ],
  domains: [
    {
      id: 1,
      storeId: 1,
      ownerUid: 'res_1',
      domain: 'dhakastyle.com',
      normalizedDomain: 'dhakastyle.com',
      domainType: 'root',
      isPrimary: true,
      verificationStatus: 'verified',
      verificationToken: 'tok1',
      verificationMethod: 'txt',
      dnsStatus: 'configured',
      sslStatus: 'active',
      routingStatus: 'active',
    },
    {
      id: 2,
      storeId: 1,
      ownerUid: 'res_1',
      domain: 'shop.dhakastyle.com',
      normalizedDomain: 'shop.dhakastyle.com',
      domainType: 'subdomain',
      isPrimary: false,
      verificationStatus: 'pending',
      verificationToken: 'tok2',
      verificationMethod: 'cname',
      dnsStatus: 'pending',
      sslStatus: 'pending',
      routingStatus: 'inactive',
    },
  ],
  themeDesignSettings: {
    ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS,
    colors: { ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.colors, primaryColor: '#990000' },
  },
  themeDesignPermissions: {
    theme: true,
    colors: true,
    branding: false,
  },
  landingPages: [{ id: 1, title: 'Flash Jamdani', slug: 'flash-jamdani', status: 'PUBLISHED' }],
  customerDirectory: [
    { name: 'Ayesha', phone: '01711111111', totalOrders: 3, completedSpendBdt: 5400, grossSpendBdt: 5400 },
  ],
  storeReviews: [{ id: 1, rating: 5, status: 'APPROVED' }],
  suppliersList: [{ id: 1, name: 'Jamuna Textiles', status: 'ACTIVE', totalPurchasedBdt: 50000 }],
  dealersList: [{ id: 1, name: 'Mirpur Hub', status: 'ACTIVE', totalPurchaseBdt: 25000 }],
  withdrawals: [{ id: 1, amountBdt: 4000, status: 'PENDING' }],
  ledger: [{ id: 1, orderNumber: 'ORD-101', amountBdt: 1100 }],
  permissions: [{ id: 1, status: 'APPROVED' }],
  marketplaceCatalog: [{ id: 10, title: 'Silk Scarf', category: 'Apparel', wholesalePriceBdt: 400, suggestedRetailBdt: 750 }],
  hrStaffData: { staff: [{ id: 1, storeRole: 'MANAGER' }] },
};

test('Reseller Dashboard Charts: Store Builder (themeDesign) computes module customization and readiness accurately', () => {
  const specs = buildResellerTabCharts('themeDesign', SAMPLE_WORKSPACE, 'bn');
  assert.equal(specs.length, 3);
  const modulePie = specs.find((s) => s.id === 'reseller-store-builder-modules-pie');
  assert.ok(modulePie && modulePie.kind === 'pie');
  assert.equal(modulePie.pie.total, ALL_THEME_DESIGN_MODULES.length);

  const readinessBar = specs.find((s) => s.id === 'reseller-store-builder-readiness-bar');
  assert.ok(readinessBar && readinessBar.kind === 'bar');
  assert.equal(readinessBar.data.length, ALL_THEME_DESIGN_MODULES.length);
  const colorsBar = readinessBar.data.find((d) => d.readiness === 100);
  const lockedBar = readinessBar.data.find((d) => d.readiness === 25);
  assert.ok(colorsBar, 'Customized colors module should score 100% readiness');
  assert.ok(lockedBar, 'Admin restricted branding module should score 25% readiness');
});

test('Reseller Dashboard Charts: Custom Domain computes verification, root/subdomain and handles empty domains cleanly', () => {
  const specs = buildResellerTabCharts('customDomain', SAMPLE_WORKSPACE, 'en');
  assert.equal(specs.length, 3);
  const verifyPie = specs.find((s) => s.id === 'reseller-domain-verification-pie');
  assert.ok(verifyPie && verifyPie.kind === 'pie');
  assert.equal(verifyPie.pie.total, 2);

  const emptySpecs = buildResellerTabCharts('customDomain', { ...SAMPLE_WORKSPACE, domains: [] }, 'bn');
  const emptyPie = emptySpecs.find((s) => s.id === 'reseller-domain-verification-pie');
  assert.ok(emptyPie && emptyPie.kind === 'pie');
  assert.equal(emptyPie.pie.isEmpty, true);
  assert.equal(emptyPie.pie.total, 0);
});

test('Reseller Dashboard Charts: Every single tab renders >= 2 charts (Pie + Graph) with finite non-NaN numbers', () => {
  for (const tab of ALL_RESELLER_TABS) {
    const specs = buildResellerTabCharts(tab, SAMPLE_WORKSPACE, 'bn');
    assert.ok(specs.length >= 2, `Tab ${tab} should produce >= 2 charts, got ${specs.length}`);
    assert.ok(specs.some((s) => s.kind === 'pie'), `Tab ${tab} missing Pie chart`);
    assert.ok(specs.some((s) => s.kind !== 'pie'), `Tab ${tab} missing Graph chart`);

    for (const spec of specs) {
      if (spec.kind === 'pie') {
        assert.ok(Number.isFinite(spec.pie.total), `Tab ${tab} pie total is not finite`);
        for (const sl of spec.pie.slices) {
          assert.ok(Number.isFinite(sl.value), `Tab ${tab} slice value NaN`);
          assert.ok(Number.isFinite(sl.percent), `Tab ${tab} slice percent NaN`);
        }
      } else {
        for (const row of spec.data) {
          for (const ser of spec.series) {
            assert.ok(Number.isFinite(Number(row[ser.key] ?? 0)), `Tab ${tab} bar/area value NaN`);
          }
        }
      }
    }
  }
});

test('Reseller Dashboard Charts: Parses serialized itemsSnapshotJson for Top Products sales graph and category revenue', () => {
  const snapshotOrders = [
    {
      id: 501,
      orderStatus: 'DELIVERED',
      paymentMethod: 'COD',
      totalAmountBdt: 4800,
      itemsSnapshotJson: JSON.stringify([
        { productId: 1, title: 'Muslin Jamdani', quantity: 2, unitPriceBdt: 2400 },
      ]),
    },
  ];
  const overviewSpecs = buildResellerTabCharts('overview', { ...SAMPLE_WORKSPACE, orders: snapshotOrders }, 'en');
  const topProdBar = overviewSpecs.find((s) => s.id === 'reseller-overview-top-products');
  assert.ok(topProdBar && topProdBar.kind === 'bar');
  assert.equal(topProdBar.data[0].sales, 4800);

  const profitSpecs = buildResellerTabCharts('profitAnalytics', { ...SAMPLE_WORKSPACE, orders: snapshotOrders }, 'en');
  const catPie = profitSpecs.find((s) => s.id === 'reseller-profitAnalytics-category-pie');
  assert.ok(catPie && catPie.kind === 'pie');
  assert.equal(catPie.pie.total, 4800);
});
