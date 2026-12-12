import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveDateRangeBounds,
  computePeriodComparison,
  extractAttributedProductOrderItems,
  filterAttributedOrderItems,
  summarizeAttributedProductSlice,
  buildSalesTimeSeries,
  buildDayAndHourBreakdown,
  buildVariantPerformanceBreakdown,
  computeProductRankingsAndBenchmarks,
  generateRuleBasedProductAlerts,
  generateProductReportCsv,
} from './productPerformanceAnalytics.js';

test('resolveDateRangeBounds resolves TODAY, LAST_30_DAYS, CUSTOM, and ALL_TIME accurately', () => {
  const refNow = new Date('2026-04-19T14:30:00.000Z');

  const today = resolveDateRangeBounds('TODAY', refNow);
  assert.equal(today.durationDays, 1);
  assert.ok(today.startDate);
  assert.ok(today.endDate);
  assert.ok(today.prevStartDate);
  assert.ok(today.prevEndDate);
  assert.ok(today.prevEndDate.getTime() < today.startDate.getTime());

  const last30 = resolveDateRangeBounds('LAST_30_DAYS', refNow);
  assert.equal(last30.durationDays, 30);

  const allTime = resolveDateRangeBounds('ALL_TIME', refNow);
  assert.equal(allTime.startDate, null);
  assert.equal(allTime.endDate, null);

  const customReversed = resolveDateRangeBounds('CUSTOM', refNow, '2026-04-15', '2026-04-10');
  assert.ok(customReversed.startDate!.getTime() < customReversed.endDate!.getTime());
});

test('computePeriodComparison handles zero-baseline safely without NaN or Infinity', () => {
  const zeroBoth = computePeriodComparison(0, 0);
  assert.equal(zeroBoth.status, 'NO_BASELINE');
  assert.equal(zeroBoth.percentChange, 0);

  const zeroToPositive = computePeriodComparison(1500, 0);
  assert.equal(zeroToPositive.status, 'ZERO_TO_POSITIVE');
  assert.equal(zeroToPositive.percentChange, null);
  assert.equal(zeroToPositive.absoluteChange, 1500);

  const increase = computePeriodComparison(1500, 1000);
  assert.equal(increase.status, 'INCREASE');
  assert.equal(increase.percentChange, 50);
  assert.equal(increase.absoluteChange, 500);

  const decrease = computePeriodComparison(600, 1000);
  assert.equal(decrease.status, 'DECREASE');
  assert.equal(decrease.percentChange, -40);
  assert.equal(decrease.absoluteChange, -400);
});

test('extractAttributedProductOrderItems strictly attributes only target product in multi-item orders', () => {
  const targetProduct = {
    id: 101,
    storeId: 1,
    sku: 'KX-JAM-101',
    title: 'Dhakai Jamdani Saree',
    privatePurchaseCostBdt: 1800,
    sellingPriceBdt: 2500,
    compareAtPriceBdt: 3000,
    ownershipType: 'RESELLER_OWNED',
  };

  const multiItemOrder = {
    id: 5001,
    orderNumber: 'ORD-5001',
    storeId: 1,
    resellerUid: 'reseller-1',
    customerName: 'Nusrat Jahan',
    customerPhone: '01711223344',
    customerEmail: 'nusrat@example.com',
    district: 'Dhaka',
    cityZone: 'INSIDE_DHAKA',
    subtotalBdt: 4000, // 2500 (Product 101) + 1500 (Product 202)
    discountBdt: 400, // 10% order-level discount -> 250 attributed to Product 101
    shippingChargeBdt: 80, // 62.5% -> 50 attributed to Product 101
    platformCommissionBdt: 160, // 62.5% -> 100 attributed to Product 101
    totalAmountBdt: 3680,
    refundAmountBdt: 0,
    paymentMethod: 'BKASH',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED',
    deliveryStatus: 'DELIVERED',
    createdAt: '2026-04-15T10:00:00.000Z',
    itemsSnapshotJson: JSON.stringify([
      {
        resellerProductId: 101,
        sku: 'KX-JAM-101',
        selectedVariant: 'Red / Free Size',
        quantity: 1,
        unitSellingPriceBdt: 2500,
        unitCostBdt: 1800,
      },
      {
        resellerProductId: 202,
        sku: 'KX-PAN-202',
        selectedVariant: 'XL',
        quantity: 1,
        unitSellingPriceBdt: 1500,
        unitCostBdt: 900,
      },
    ]),
  };

  const secondOrderSameCustomer = {
    id: 5002,
    orderNumber: 'ORD-5002',
    storeId: 1,
    resellerUid: 'reseller-1',
    customerName: 'Nusrat Jahan',
    customerPhone: '01711223344',
    district: 'Dhaka',
    subtotalBdt: 5000,
    discountBdt: 0,
    shippingChargeBdt: 60,
    platformCommissionBdt: 200,
    totalAmountBdt: 5060,
    paymentMethod: 'COD',
    paymentStatus: 'PAID',
    orderStatus: 'DELIVERED',
    deliveryStatus: 'DELIVERED',
    createdAt: '2026-04-17T14:00:00.000Z',
    itemsSnapshotJson: JSON.stringify([
      {
        resellerProductId: 101,
        sku: 'KX-JAM-101',
        selectedVariant: 'Blue / Free Size',
        quantity: 2,
        unitSellingPriceBdt: 2500,
        unitCostBdt: 1800,
      },
    ]),
  };

  const attributed = extractAttributedProductOrderItems({
    product: targetProduct,
    orders: [multiItemOrder, secondOrderSameCustomer],
  });

  assert.equal(attributed.length, 2);

  // Check multi-item order (ORD-5001) attribution
  const ord5001 = attributed.find((a) => a.orderNumber === 'ORD-5001')!;
  assert.ok(ord5001);
  assert.equal(ord5001.isMultiItemOrder, true);
  assert.equal(ord5001.quantityOrdered, 1);
  assert.equal(ord5001.grossItemSubtotalBdt, 2500); // Never 4000!
  assert.equal(ord5001.attributedDiscountBdt, 250); // 2500/4000 * 400 = 250
  assert.equal(ord5001.netItemSubtotalBdt, 2250);
  assert.equal(ord5001.attributedCommissionBdt, 100); // 2500/4000 * 160 = 100
  assert.equal(ord5001.itemCogsBdt, 1800);
  assert.equal(ord5001.itemGrossProfitBdt, 450); // 2250 - 1800
  assert.equal(ord5001.itemNetProfitBdt, 350); // 2250 - 1800 - 100
  assert.equal(ord5001.isRepeatBuyerForProduct, true);
  assert.equal(ord5001.customerOrderCountForProduct, 2);
});

test('summarizeAttributedProductSlice computes KPIs, conversion rates, and customer retention accurately', () => {
  const targetProduct = {
    id: 101,
    storeId: 1,
    sku: 'KX-JAM-101',
    privatePurchaseCostBdt: 1800,
    sellingPriceBdt: 2500,
  };

  const orders = [
    {
      id: 1,
      orderNumber: 'ORD-1',
      storeId: 1,
      customerName: 'Rahim',
      customerPhone: '01700000001',
      orderStatus: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      paymentStatus: 'PAID',
      createdAt: '2026-04-10T09:00:00.000Z',
      itemsSnapshotJson: JSON.stringify([
        { resellerProductId: 101, quantity: 2, unitSellingPriceBdt: 2500, unitCostBdt: 1800 },
      ]),
    },
    {
      id: 2,
      orderNumber: 'ORD-2',
      storeId: 1,
      customerName: 'Karim',
      customerPhone: '01700000002',
      orderStatus: 'PLACED',
      deliveryStatus: 'PENDING_DISPATCH',
      paymentStatus: 'PENDING',
      createdAt: '2026-04-12T15:00:00.000Z',
      itemsSnapshotJson: JSON.stringify([
        { resellerProductId: 101, quantity: 1, unitSellingPriceBdt: 2500, unitCostBdt: 1800 },
      ]),
    },
    {
      id: 3,
      orderNumber: 'ORD-3',
      storeId: 1,
      customerName: 'Canceller',
      customerPhone: '01700000003',
      orderStatus: 'CANCELLED',
      deliveryStatus: 'CANCELLED',
      paymentStatus: 'FAILED',
      createdAt: '2026-04-14T11:00:00.000Z',
      itemsSnapshotJson: JSON.stringify([
        { resellerProductId: 101, quantity: 1, unitSellingPriceBdt: 2500, unitCostBdt: 1800 },
      ]),
    },
  ];

  const items = extractAttributedProductOrderItems({ product: targetProduct, orders });
  const summary = summarizeAttributedProductSlice({
    items,
    totalCatalogRevenueBdt: 25000,
    viewsCount: 100,
    uniqueVisitorsCount: 80,
    addToCartCount: 20,
    wishlistCount: 10,
    checkoutInitiatedCount: 8,
    currentStock: 15,
    stockAddedTotal: 20,
    damagedOrAdjustedStock: 0,
    durationDays: 30,
    ratingAverage: 4.8,
    ratingCount: 12,
  });

  assert.equal(summary.totalOrdersContainingProduct, 3);
  assert.equal(summary.completedDeliveredOrders, 1);
  assert.equal(summary.pendingProcessingOrders, 1);
  assert.equal(summary.cancelledOrders, 1);
  assert.equal(summary.totalUnitsSold, 3); // 2 delivered + 1 placed (excludes 1 cancelled)
  assert.equal(summary.reservedStock, 1); // 1 unit in PLACED
  assert.equal(summary.grossSalesBdt, 7500); // 3 * 2500
  assert.equal(summary.totalProductCostBdt, 5400); // 3 * 1800
  assert.equal(summary.netProfitBdt, 2100);
  assert.equal(summary.viewToCartRatePercent, 20); // 20 / 100
  assert.equal(summary.cartToPurchaseRatePercent, 10); // 2 non-cancelled orders / 20 carts
  assert.equal(summary.productConversionRatePercent, 2); // 2 non-cancelled orders / 100 views
  assert.equal(summary.uniqueCustomersCount, 2);
});

test('buildVariantPerformanceBreakdown, rankings, alerts, and CSV report generator work cleanly', () => {
  const product = {
    id: 101,
    sku: 'KX-JAM-101',
    title: 'Dhakai Jamdani Saree',
    category: 'Saree',
    ownerUid: 'reseller-1',
    sellingPriceBdt: 2500,
    privatePurchaseCostBdt: 1800,
    stockQuantity: 4,
    variantsJson: JSON.stringify([
      { name: 'Red', sku: 'KX-JAM-101-R', priceBdt: 2500, stock: 2 },
      { name: 'Blue', sku: 'KX-JAM-101-B', priceBdt: 2500, stock: 2 },
    ]),
  };

  const orders = [
    {
      id: 1,
      orderNumber: 'ORD-10',
      storeId: 1,
      customerName: 'Mina',
      customerPhone: '01811112222',
      orderStatus: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      paymentStatus: 'PAID',
      createdAt: '2026-04-16T10:00:00.000Z',
      itemsSnapshotJson: JSON.stringify([
        {
          resellerProductId: 101,
          selectedVariant: 'Red',
          quantity: 2,
          unitSellingPriceBdt: 2500,
          unitCostBdt: 1800,
        },
      ]),
    },
  ];

  const items = extractAttributedProductOrderItems({ product, orders });
  const variants = buildVariantPerformanceBreakdown({
    product,
    items,
    cartActivities: [],
  });
  assert.equal(variants.length, 2);
  assert.equal(variants[0].variantName, 'Red');
  assert.equal(variants[0].unitsSold, 2);

  const summary = summarizeAttributedProductSlice({
    items,
    totalCatalogRevenueBdt: 5000,
    viewsCount: 50,
    uniqueVisitorsCount: 40,
    addToCartCount: 10,
    wishlistCount: 4,
    checkoutInitiatedCount: 3,
    currentStock: 4,
    stockAddedTotal: 10,
    damagedOrAdjustedStock: 0,
    durationDays: 7,
    ratingAverage: 4.5,
    ratingCount: 3,
  });

  const alerts = generateRuleBasedProductAlerts({
    product,
    summary,
    revenueComparison: computePeriodComparison(5000, 2000),
    reviews: [{ id: 1, rating: 1, comment: 'Late delivery', replyText: '' }],
  });

  assert.ok(alerts.some((a) => a.code === 'LOW_STOCK_VELOCITY'));
  assert.ok(alerts.some((a) => a.code === 'SALES_GROWTH_SPIKE'));
  assert.ok(alerts.some((a) => a.code === 'UNANSWERED_NEGATIVE_REVIEWS'));

  const csvReport = generateProductReportCsv({
    reportType: 'ORDER_DETAILS',
    product,
    dateLabel: 'Last 7 Days',
    summary,
    items,
    variants,
    stockMovements: [],
    reviews: [],
    activities: [],
  });
  assert.equal(csvReport.rowCount, 1);
  assert.ok(csvReport.csvContent.includes('ORD-10'));
});
