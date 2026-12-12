import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateCustomerId,
  classifyCustomerSegment,
  calculateCustomerAnalytics,
  aggregateCustomerPurchasedProducts,
  computeCustomerSpendingBuckets,
  generateCustomerCsvReport,
  CustomerOrderRecord,
} from './customerAnalytics';

test('generateCustomerId extracts last 6 digits or falls back cleanly', () => {
  assert.equal(generateCustomerId('01711223344'), 'CUST-223344');
  assert.equal(generateCustomerId('+8801812345678'), 'CUST-345678');
  assert.equal(generateCustomerId('N/A', 42), 'CUST-00042');
});

test('classifyCustomerSegment assigns correct segment based on orders, spend, and recency', () => {
  const now = new Date('2026-10-28T00:00:00Z');

  // Restricted always takes precedence
  assert.equal(
    classifyCustomerSegment({
      totalOrders: 10,
      deliveredOrders: 8,
      totalConfirmedSpend: 50000,
      lastOrderDate: '2026-10-25T00:00:00Z',
      isRestricted: true,
      now,
    }),
    'RESTRICTED'
  );

  // High Value: Spend >= 10,000 or >= 5 delivered orders
  assert.equal(
    classifyCustomerSegment({
      totalOrders: 6,
      deliveredOrders: 5,
      totalConfirmedSpend: 15000,
      lastOrderDate: '2026-10-20T00:00:00Z',
      now,
    }),
    'HIGH_VALUE'
  );

  // Inactive: Last order > 60 days ago
  assert.equal(
    classifyCustomerSegment({
      totalOrders: 2,
      deliveredOrders: 1,
      totalConfirmedSpend: 1500,
      lastOrderDate: '2026-07-01T00:00:00Z', // ~119 days ago
      now,
    }),
    'INACTIVE'
  );

  // Frequent: >= 3 orders, last order <= 30 days ago
  assert.equal(
    classifyCustomerSegment({
      totalOrders: 3,
      deliveredOrders: 2,
      totalConfirmedSpend: 4500,
      lastOrderDate: '2026-10-15T00:00:00Z',
      now,
    }),
    'FREQUENT'
  );

  // Repeat: >= 2 orders
  assert.equal(
    classifyCustomerSegment({
      totalOrders: 2,
      deliveredOrders: 1,
      totalConfirmedSpend: 2500,
      lastOrderDate: '2026-09-20T00:00:00Z', // 38 days ago
      now,
    }),
    'REPEAT'
  );

  // New: 1 order recently
  assert.equal(
    classifyCustomerSegment({
      totalOrders: 1,
      deliveredOrders: 1,
      totalConfirmedSpend: 1200,
      lastOrderDate: '2026-10-26T00:00:00Z',
      now,
    }),
    'NEW'
  );
});

test('calculateCustomerAnalytics computes orders, spending, rates and AOV accurately', () => {
  const sampleOrders: CustomerOrderRecord[] = [
    {
      id: 1,
      orderNumber: 'KXH-101',
      customerName: 'Rahim Mia',
      customerPhone: '01711223344',
      shippingAddress: 'Dhanmondi, Dhaka',
      subtotalBdt: 2000,
      shippingChargeBdt: 70,
      discountBdt: 100,
      totalAmountBdt: 1970,
      paymentMethod: 'COD',
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      createdAt: '2026-08-10T10:00:00Z',
    },
    {
      id: 2,
      orderNumber: 'KXH-102',
      customerName: 'Rahim Mia',
      customerPhone: '01711223344',
      shippingAddress: 'Dhanmondi, Dhaka',
      subtotalBdt: 3500,
      shippingChargeBdt: 70,
      discountBdt: 200,
      totalAmountBdt: 3370,
      paymentMethod: 'BKASH',
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      refundAmountBdt: 370, // partial refund
      createdAt: '2026-09-12T14:00:00Z',
    },
    {
      id: 3,
      orderNumber: 'KXH-103',
      customerName: 'Rahim Mia',
      customerPhone: '01711223344',
      shippingAddress: 'Dhanmondi, Dhaka',
      subtotalBdt: 1200,
      shippingChargeBdt: 70,
      discountBdt: 0,
      totalAmountBdt: 1270,
      paymentMethod: 'COD',
      paymentStatus: 'FAILED',
      orderStatus: 'CANCELLED',
      createdAt: '2026-10-01T11:00:00Z',
    },
  ];

  const summary = calculateCustomerAnalytics(sampleOrders);

  assert.equal(summary.totalOrders, 3);
  assert.equal(summary.deliveredOrders, 2);
  assert.equal(summary.cancelledOrders, 1);
  assert.equal(summary.pendingOrders, 0);
  assert.equal(summary.returnedOrders, 0);

  // Confirmed spend: 1970 + (3370 - 370) = 1970 + 3000 = 4970 BDT
  assert.equal(summary.totalConfirmedSpendingBdt, 4970);
  assert.equal(summary.grossSpendingBdt, 1970 + 3370 + 1270);
  assert.equal(summary.averageOrderValueBdt, Math.round(4970 / 2)); // 2485 BDT
  assert.equal(summary.customerLifetimeValueBdt, 4970);
  assert.equal(summary.repeatPurchaseCount, 2);
  assert.equal(summary.firstOrderDate, '2026-08-10T10:00:00Z');
  assert.equal(summary.lastOrderDate, '2026-10-01T11:00:00Z');
  assert.equal(summary.deliverySuccessRatePct, 100);
  assert.equal(summary.cancellationRatePct, 33);
});

test('aggregateCustomerPurchasedProducts aggregates items across orders', () => {
  const sampleOrders: CustomerOrderRecord[] = [
    {
      id: 1,
      orderNumber: 'KXH-101',
      customerName: 'Rahim Mia',
      customerPhone: '01711223344',
      shippingAddress: 'Dhaka',
      subtotalBdt: 2400,
      shippingChargeBdt: 70,
      discountBdt: 0,
      totalAmountBdt: 2470,
      paymentMethod: 'COD',
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      itemsSnapshotJson: JSON.stringify([
        { productId: 10, title: 'Premium Cotton Panjabi', variant: 'XL / White', unitPrice: 1200, quantity: 2 },
      ]),
      createdAt: '2026-09-01T10:00:00Z',
    },
    {
      id: 2,
      orderNumber: 'KXH-102',
      customerName: 'Rahim Mia',
      customerPhone: '01711223344',
      shippingAddress: 'Dhaka',
      subtotalBdt: 1200,
      shippingChargeBdt: 70,
      discountBdt: 0,
      totalAmountBdt: 1270,
      paymentMethod: 'COD',
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      itemsSnapshotJson: JSON.stringify([
        { productId: 10, title: 'Premium Cotton Panjabi', variant: 'XL / White', unitPrice: 1200, quantity: 1 },
        { productId: 20, title: 'Leather Wallet', variant: 'Black', unitPrice: 800, quantity: 1 },
      ]),
      createdAt: '2026-10-10T10:00:00Z',
    },
  ];

  const products = aggregateCustomerPurchasedProducts(sampleOrders);
  assert.equal(products.length, 2);

  const panjabi = products.find((p) => p.title.includes('Panjabi'));
  assert.ok(panjabi);
  assert.equal(panjabi.totalOrderedQty, 3);
  assert.equal(panjabi.deliveredQty, 3);
  assert.equal(panjabi.distinctOrdersCount, 2);
  assert.equal(panjabi.grossItemSpending, 3600);
  assert.equal(panjabi.netItemSpending, 3600);
});

test('generateCustomerCsvReport generates safe escaped CSV content', () => {
  const csv = generateCustomerCsvReport({
    customer: {
      customerId: 'CUST-223344',
      name: 'Rahim Mia',
      phone: '01711223344',
      email: 'rahim@test.com',
      address: 'House 12, Road 4, Dhanmondi',
      cityZone: 'INSIDE_DHAKA',
      registeredDate: '2026-08-10T10:00:00Z',
      accountStatus: 'ACTIVE',
      segment: 'REPEAT',
      analytics: {
        totalOrders: 2,
        deliveredOrders: 2,
        pendingOrders: 0,
        cancelledOrders: 0,
        returnedOrders: 0,
        totalConfirmedSpendingBdt: 4500,
        grossSpendingBdt: 4500,
        averageOrderValueBdt: 2250,
        customerLifetimeValueBdt: 4500,
        firstOrderDate: '2026-08-10T10:00:00Z',
        lastOrderDate: '2026-10-10T10:00:00Z',
        deliverySuccessRatePct: 100,
        cancellationRatePct: 0,
        returnRatePct: 0,
        repeatPurchaseCount: 1,
      },
      orders: [
        {
          id: 1,
          orderNumber: 'KXH-101',
          customerName: 'Rahim Mia',
          customerPhone: '01711223344',
          shippingAddress: 'Dhaka',
          subtotalBdt: 2000,
          shippingChargeBdt: 70,
          discountBdt: 0,
          totalAmountBdt: 2070,
          paymentMethod: 'COD',
          paymentStatus: 'PAID',
          orderStatus: 'DELIVERED',
          createdAt: '2026-08-10T10:00:00Z',
        },
      ],
      products: [],
      notes: [
        {
          id: 'note-1',
          category: 'CUSTOMER_PREFERENCE',
          note: 'Prefers evening delivery after 6 PM',
          author: 'Admin',
          createdAt: '2026-08-11T12:00:00Z',
        },
      ],
    },
  });

  assert.ok(csv.includes('CUSTOMER PROFILE SUMMARY'));
  assert.ok(csv.includes('CUST-223344'));
  assert.ok(csv.includes('ORDER HISTORY'));
  assert.ok(csv.includes('KXH-101'));
  assert.ok(csv.includes('Prefers evening delivery after 6 PM'));
});
