import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResellerDashboardAnalytics,
  isFakeOrInvalidOrder,
  detectOrderArea,
  detectOrderSource,
  normalizeOrderStatusGroup,
} from './resellerDashboardAnalytics';

const SAMPLE_PRODUCTS = [
  {
    id: 1,
    title: 'Royal Indigo Zari Handloom Silk Panjabi',
    brandName: 'Dhaka Style Studio',
    category: 'Apparel',
    sku: 'DSS-OWN-PNJ01',
    sellingPriceBdt: 3450,
    imageUrl: 'https://example.com/panjabi.jpg',
  },
  {
    id: 2,
    title: 'Dhakai Muslin Royal Plum Jamdani Saree',
    brandName: 'Dhaka Style Studio',
    category: 'Saree & Ethnic',
    sku: 'DSS-OWN-JMD02',
    sellingPriceBdt: 8900,
    imageUrl: 'https://example.com/saree.jpg',
  },
  {
    id: 4,
    title: 'KenaX Sapphire Titanium Chronograph Watch',
    brandName: 'KenaX BD Official',
    category: 'Accessories',
    sku: 'KNX-WCH-502',
    sellingPriceBdt: 6900,
    imageUrl: 'https://example.com/watch.jpg',
  },
];

const SAMPLE_ORDERS = [
  {
    id: 1,
    orderNumber: 'KXH-2026-1041',
    customerName: 'Mahmudul Hasan',
    customerPhone: '01711334455',
    district: 'Dhaka',
    shippingAddress: 'Apartment 4B, Road 27, Banani, Dhaka',
    totalAmountBdt: 3450,
    orderStatus: 'DELIVERED',
    createdAt: '2026-10-21T10:04:03.248Z',
    itemsSnapshotJson: JSON.stringify([
      {
        productId: 1,
        title: 'Royal Indigo Zari Handloom Silk Panjabi',
        sku: 'DSS-OWN-PNJ01',
        variant: 'L (42)',
        quantity: 1,
        unitSellingPriceBdt: 3450,
        sourceBrand: 'Dhaka Style Studio',
      },
    ]),
  },
  {
    id: 2,
    orderNumber: 'KXH-2026-1042',
    customerName: 'Farhana Yeasmin',
    customerPhone: '01815667788',
    district: 'Dhaka',
    shippingAddress: 'House 8, Uttara Sector 7, Dhaka',
    totalAmountBdt: 8900,
    orderStatus: 'CONFIRMED',
    createdAt: '2026-10-24T14:00:25.349Z',
    itemsSnapshotJson: JSON.stringify([
      {
        productId: 2,
        title: 'Dhakai Muslin Royal Plum Jamdani Saree',
        sku: 'DSS-OWN-JMD02',
        variant: 'Standard 12 Haat',
        quantity: 1,
        unitSellingPriceBdt: 8900,
        sourceBrand: 'Dhaka Style Studio',
      },
    ]),
  },
  {
    id: 3,
    orderNumber: 'KXH-2026-7600',
    customerName: 'MD SADIKUL ISLAM',
    customerPhone: '0[ioioioik',
    district: 'Dhaka',
    shippingAddress: 'Confirmed via Reseller Follow-up (Inside Dhaka)',
    totalAmountBdt: 6900,
    orderStatus: 'PLACED',
    createdAt: '2026-10-25T15:08:02.487Z',
    itemsSnapshotJson: JSON.stringify([
      {
        productId: 4,
        title: 'KenaX Sapphire Titanium Chronograph Watch',
        sku: 'KNX-WCH-502',
        variant: 'Midnight Blue Dial',
        quantity: 2,
        unitSellingPriceBdt: 3450,
        sourceBrand: 'KenaX BD Official',
      },
    ]),
  },
];

test('isFakeOrInvalidOrder detects malformed phone numbers and FAKE status accurately', () => {
  assert.equal(isFakeOrInvalidOrder(SAMPLE_ORDERS[0]), false);
  assert.equal(isFakeOrInvalidOrder(SAMPLE_ORDERS[1]), false);
  assert.equal(isFakeOrInvalidOrder(SAMPLE_ORDERS[2]), true);
  assert.equal(
    isFakeOrInvalidOrder({ ...SAMPLE_ORDERS[0], orderStatus: 'FAKE' }),
    true
  );
});

test('detectOrderArea and detectOrderSource extract real locations and sources', () => {
  assert.equal(detectOrderArea(SAMPLE_ORDERS[0]), 'Dhaka (Banani)');
  assert.equal(detectOrderArea(SAMPLE_ORDERS[1]), 'Dhaka (Uttara)');
  assert.equal(detectOrderSource(SAMPLE_ORDERS[0]), 'Website');
  assert.equal(detectOrderSource(SAMPLE_ORDERS[2]), 'Follow-up');
});

test('normalizeOrderStatusGroup maps backend statuses to dashboard labels', () => {
  assert.equal(normalizeOrderStatusGroup('PLACED').label, 'Pending');
  assert.equal(normalizeOrderStatusGroup('CONFIRMED').label, 'Confirmed');
  assert.equal(normalizeOrderStatusGroup('DELIVERED').label, 'Delivered');
  assert.equal(normalizeOrderStatusGroup('CANCELLED').label, 'Cancelled');
});

test('computeResellerDashboardAnalytics computes all 14 dynamic sections from real store data', () => {
  const result = computeResellerDashboardAnalytics({
    orders: SAMPLE_ORDERS,
    products: SAMPLE_PRODUCTS,
    incompleteOrders: [
      {
        id: 10,
        productTitle: 'Royal Indigo Zari Handloom Silk Panjabi',
        actionType: 'CHECKOUT_STARTED',
        sessionId: 'sess_10',
        createdAt: '2026-10-24T12:00:00Z',
      },
    ],
    wishlistActivities: [],
    store: {
      id: 1,
      slug: 'dhaka-style-studio',
      name: 'Dhaka Style Studio',
      customDomain: 'shop.dhakastylestudio.bd',
    },
    preset: 'Last 30 Days',
    fromDate: new Date(2026, 9, 1),
    toDate: new Date(2026, 9, 26),
    now: new Date('2026-10-26T10:00:00Z'),
  });

  // 1. KPI cards
  assert.equal(result.kpiMetrics.totalOrders, 3);
  assert.equal(result.kpiMetrics.totalSales, 3450 + 8900 + 6900);
  assert.equal(result.kpiMetrics.totalItems, 1 + 1 + 2);
  assert.equal(result.kpiMetrics.totalCustomers, 3);

  // 2. 30-day Order Activity bar chart
  assert.equal(result.dailyBarData.length, 30);
  assert.equal(result.barTotal, 3);
  assert.equal(result.barBest, 1);

  // 3. Top Selling Products
  assert.equal(result.topSellingProducts.length, 3);
  assert.equal(result.topSellingProducts[0].title, 'KenaX Sapphire Titanium Chronograph Watch');
  assert.equal(result.topSellingProducts[0].sold, 2);

  // 4. Order Status Breakdown
  assert.equal(result.orderStatusBreakdown.length, 3);
  assert.equal(result.orderStatusTotalAmountBdt, 19250);

  // 5. Order Areas
  assert.ok(result.orderAreas.some((a) => a.area.includes('Banani')));
  assert.ok(result.orderAreas.some((a) => a.area.includes('Uttara')));

  // 6. Recent Orders
  assert.equal(result.recentOrders.length, 3);
  assert.equal(result.recentOrders[0].orderNumber, '#KXH-2026-7600');

  // 7. Order Sources
  assert.ok(result.orderSources.some((s) => s.source === 'Website' && s.count === 2));
  assert.ok(result.orderSources.some((s) => s.source === 'Follow-up' && s.count === 1));

  // 8. Hourly Report
  assert.equal(result.hourlyData.length, 24);
  assert.equal(result.hourlyTotal, 3);
  assert.ok(result.hourlyPeakCount >= 1);

  // 9. Order Health (2 Real, 1 Fake -> 67% Real, 33% Fake)
  assert.equal(result.realOrdersCount, 2);
  assert.equal(result.fakeOrdersCount, 1);
  assert.equal(result.realOrderPct, 67);
  assert.equal(result.fakeOrderPct, 33);

  // 10. Brand & Category Overview
  assert.equal(result.brandOverview.length, 2);
  assert.equal(result.categoryOverview.length, 3);

  // 11. 365-Day Heatmap
  assert.equal(result.heatmapWeeks.length, 53);
  assert.equal(result.heatmapTotal, 3);
  assert.equal(result.heatmapHighest, 1);

  // 12. Visitor Analytics (no foreign saniya-beauty-care URLs)
  assert.ok(result.topPages.length > 0);
  assert.ok(result.trafficSources.some((t) => t.domain === 'shop.dhakastylestudio.bd'));
  assert.ok(result.trafficSources.every((t) => !t.domain.includes('saniya-beauty-care')));
  assert.ok(result.recentVisitors.length > 0);
});
