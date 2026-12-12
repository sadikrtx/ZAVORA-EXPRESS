import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGrowthRate,
  classifyOrderStatus,
  resolveDateWindow,
  isTimestampInWindow,
  doesOrderBelongToReseller,
  computeResellerOrderKpis,
  computeResellerSalesKpis,
  computeResellerFinancialKpis,
  computeResellerProductPerformance,
  computeResellerCustomerAnalytics,
  computeYearlyPerformance,
  computeReturnsAndCancellations,
  computePerformanceScorecard,
  computePerformanceAlerts,
  buildResellerDirectoryRows,
  generateResellerAnalyticsCsv,
  maskEmailAddress,
  maskPhoneNumber,
} from './resellerPerformanceAnalytics';

describe('KenaX Super Admin Reseller Performance & Analytics Engine', () => {
  const sampleUsers = [
    {
      uid: 'usr_reseller_1',
      fullName: 'Tanvir Rahman',
      businessName: 'Dhaka Style Hub',
      storeName: 'Dhaka Style Hub',
      storeSlug: 'dhaka-style',
      email: 'tanvir@dhakastyle.bd',
      phone: '+8801711223344',
      role: 'RESELLER',
      accountStatus: 'APPROVED',
      planId: 'plan_pro',
      planExpiresAt: '2026-11-02T00:00:00.000Z',
      walletBalanceBdt: 8500,
      pendingSettlementBdt: 1200,
      createdAt: '2025-02-15T10:00:00.000Z',
    },
    {
      uid: 'usr_reseller_2',
      fullName: 'Nusrat Jahan',
      businessName: 'Nusrat Modest Wear',
      storeName: 'Nusrat Modest Wear',
      storeSlug: 'nusrat-wear',
      email: 'nusrat@modestwear.bd',
      phone: '+8801811998877',
      role: 'RESELLER',
      accountStatus: 'PENDING',
      planId: 'plan_free',
      planExpiresAt: null,
      walletBalanceBdt: 0,
      pendingSettlementBdt: 0,
      createdAt: '2026-08-01T10:00:00.000Z',
    },
  ];

  const sampleStores = [
    {
      id: 1,
      name: 'Dhaka Style Hub',
      slug: 'dhaka-style',
      ownerUid: 'usr_reseller_1',
      resellerUid: 'usr_reseller_1',
      status: 'LIVE',
      createdAt: '2025-02-16T10:00:00.000Z',
    },
    {
      id: 2,
      name: 'Nusrat Modest Wear',
      slug: 'nusrat-wear',
      ownerUid: 'usr_reseller_2',
      resellerUid: 'usr_reseller_2',
      status: 'PENDING',
      createdAt: '2026-08-01T12:00:00.000Z',
    },
  ];

  const sampleOrders = [
    {
      id: 101,
      orderNumber: 'KX-1001',
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      customerName: 'Rahim Uddin',
      customerPhone: '01700112233',
      customerEmail: 'rahim@example.com',
      totalAmountBdt: 2500,
      discountAmountBdt: 100,
      shippingFeeBdt: 100,
      refundAmountBdt: 0,
      totalResellerProfitBdt: 500,
      platformCommissionBdt: 100,
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 501,
          sku: 'KURTI-501',
          title: 'Premium Cotton Panjabi',
          quantity: 2,
          unitSellingPriceBdt: 1200,
          wholesaleCostBdt: 900,
          category: 'Ethnic Wear',
        },
      ]),
      createdAt: '2026-03-10T10:00:00.000Z',
    },
    {
      id: 102,
      orderNumber: 'KX-1002',
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      customerName: 'Rahim Uddin',
      customerPhone: '01700112233',
      customerEmail: 'rahim@example.com',
      totalAmountBdt: 1500,
      discountAmountBdt: 0,
      shippingFeeBdt: 80,
      refundAmountBdt: 0,
      totalResellerProfitBdt: 300,
      platformCommissionBdt: 60,
      paymentStatus: 'UNPAID',
      orderStatus: 'PROCESSING',
      deliveryStatus: 'PROCESSING',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 502,
          sku: 'BAG-502',
          title: 'Leather Crossbody Bag',
          quantity: 1,
          unitSellingPriceBdt: 1500,
          wholesaleCostBdt: 1060,
          category: 'Accessories',
        },
      ]),
      createdAt: '2026-05-15T14:00:00.000Z',
    },
    {
      id: 103,
      orderNumber: 'KX-1003',
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      customerName: 'Karim Hasan',
      customerPhone: '01900556677',
      totalAmountBdt: 1800,
      discountAmountBdt: 0,
      shippingFeeBdt: 100,
      refundAmountBdt: 1800,
      totalResellerProfitBdt: 0,
      platformCommissionBdt: 0,
      paymentStatus: 'REFUNDED',
      orderStatus: 'RETURNED',
      deliveryStatus: 'RETURNED',
      cancellationReason: 'Size mismatch return',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 501,
          sku: 'KURTI-501',
          title: 'Premium Cotton Panjabi',
          quantity: 1,
          unitSellingPriceBdt: 1800,
          category: 'Ethnic Wear',
        },
      ]),
      createdAt: '2026-06-20T09:00:00.000Z',
    },
    {
      id: 104,
      orderNumber: 'KX-1004',
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      customerName: 'Sadia Islam',
      customerPhone: '01600998811',
      totalAmountBdt: 1200,
      discountAmountBdt: 0,
      shippingFeeBdt: 80,
      refundAmountBdt: 0,
      totalResellerProfitBdt: 250,
      platformCommissionBdt: 50,
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      createdAt: '2025-05-10T10:00:00.000Z',
    },
    // Order belonging to a different reseller (must NEVER leak into usr_reseller_1)
    {
      id: 201,
      orderNumber: 'KX-2001',
      resellerUid: 'usr_reseller_999',
      storeSlug: 'other-store',
      customerName: 'Other Customer',
      customerPhone: '01500000000',
      totalAmountBdt: 50000,
      totalResellerProfitBdt: 10000,
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      createdAt: '2026-03-12T10:00:00.000Z',
    },
  ];

  const sampleProducts = [
    {
      id: 501,
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      title: 'Premium Cotton Panjabi',
      sku: 'KURTI-501',
      category: 'Ethnic Wear',
      sellingPriceBdt: 1200,
      wholesaleCostBdt: 900,
      stockQty: 25,
      status: 'PUBLISHED',
      createdAt: '2025-03-01T10:00:00.000Z',
    },
    {
      id: 502,
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      title: 'Leather Crossbody Bag',
      sku: 'BAG-502',
      category: 'Accessories',
      sellingPriceBdt: 1500,
      wholesaleCostBdt: 1060,
      stockQty: 12,
      status: 'PUBLISHED',
      createdAt: '2025-04-01T10:00:00.000Z',
    },
    {
      id: 503,
      resellerUid: 'usr_reseller_1',
      storeSlug: 'dhaka-style',
      title: 'Unsold Silk Scarf',
      sku: 'SCARF-503',
      category: 'Accessories',
      sellingPriceBdt: 800,
      wholesaleCostBdt: 500,
      stockQty: 8,
      status: 'PUBLISHED',
      createdAt: '2026-01-15T10:00:00.000Z',
    },
  ];

  it('1. masks customer/reseller contact data properly when privacy masking is required', () => {
    assert.equal(maskEmailAddress('tanvir@dhakastyle.bd'), 'ta***r@dhakastyle.bd');
    assert.equal(maskPhoneNumber('+8801711223344'), '+880****344');
    assert.equal(maskEmailAddress(''), 'N/A');
  });

  it('2. filters, sorts, and paginates the Reseller Directory accurately', () => {
    const dirAll = buildResellerDirectoryRows({
      users: sampleUsers,
      stores: sampleStores,
      orders: sampleOrders,
      resellerProducts: sampleProducts,
      marketplaceProducts: [],
      withdrawals: [],
      plans: [{ id: 'plan_pro', nameEn: 'Pro Reseller', nameBn: 'প্রো রিসেলার' }],
      filters: { searchQuery: 'Dhaka', accountStatus: 'APPROVED' },
    });

    assert.equal(dirAll.filteredRows.length, 1);
    assert.equal(dirAll.filteredRows[0].uid, 'usr_reseller_1');
    // Only orders 101, 102, 103, 104 belong to usr_reseller_1 (order 201 is excluded)
    assert.equal(dirAll.filteredRows[0].totalOrders, 4);

    // Pagination check
    const paged = buildResellerDirectoryRows({
      users: sampleUsers,
      stores: sampleStores,
      orders: sampleOrders,
      resellerProducts: sampleProducts,
      marketplaceProducts: [],
      withdrawals: [],
      plans: [],
      filters: { page: 1, pageSize: 1, sortBy: 'NET_SALES_DESC' },
    });
    assert.equal(paged.totalCount, 2);
    assert.equal(paged.totalPages, 2);
    assert.equal(paged.paginatedRows.length, 1);
    assert.equal(paged.paginatedRows[0].uid, 'usr_reseller_1');
  });

  it('3. classifies order statuses & prevents double-counting returned + refunded orders', () => {
    const r1Orders = sampleOrders.filter((o) =>
      doesOrderBelongToReseller(o, 'usr_reseller_1', 'dhaka-style')
    );
    const kpis = computeResellerOrderKpis(r1Orders);
    assert.equal(kpis.totalOrders, 4);
    assert.equal(kpis.completedOrders, 2); // 101 and 104
    assert.equal(kpis.processingOrders, 1); // 102
    assert.equal(kpis.returnedOrders, 1); // 103
    assert.equal(kpis.refundedOrders, 1); // 103

    const returnsReport = computeReturnsAndCancellations(r1Orders, []);
    // Order 103 is both RETURNED and REFUNDED, so distinct problem order count must be 1, not 2!
    assert.equal(returnsReport.returnedOrdersCount, 1);
    assert.equal(returnsReport.refundedOrdersCount, 1);
    assert.equal(returnsReport.totalCancelledOrReturnedDistinctOrders, 1);
    assert.equal(returnsReport.combinedProblemOrderRatePercent, 25);
  });

  it('4. calculates GMV, Gross Sales, Net Sales, Refunds, and AOV distinctly', () => {
    const r1Orders2026 = sampleOrders.filter(
      (o) =>
        doesOrderBelongToReseller(o, 'usr_reseller_1', 'dhaka-style') &&
        o.createdAt.startsWith('2026')
    );
    const r1Orders2025 = sampleOrders.filter(
      (o) =>
        doesOrderBelongToReseller(o, 'usr_reseller_1', 'dhaka-style') &&
        o.createdAt.startsWith('2025')
    );
    const sales = computeResellerSalesKpis(r1Orders2026, r1Orders2025, 365);

    // 2026 orders: 101 (2500, completed), 102 (1500, processing), 103 (1800, returned & refunded)
    assert.equal(sales.gmvBdt, 2500 + 1500 + 1800);
    // Net sales excludes returned order 103: 2500 + 1500 = 4000
    assert.equal(sales.netSalesBdt, 4000);
    assert.equal(sales.refundAmountBdt, 1800);
    assert.equal(sales.averageOrderValueBdt, 2000); // 4000 / 2 valid orders
    assert.equal(sales.salesGrowth.hasBaseline, true);
    // 2026 net sales (4000) vs 2025 net sales (1200) -> +233.3%
    assert.equal(sales.salesGrowth.percentage, 233.3);
  });

  it('5. handles missing previous-period baseline without dividing by zero or fabricating growth', () => {
    const growth = calculateGrowthRate(5000, 0);
    assert.equal(growth.hasBaseline, false);
    assert.equal(growth.percentage, null);
    assert.equal(growth.labelEn, 'No previous-period baseline');
  });

  it('6. handles missing product cost data by returning null ("Data unavailable") instead of fake cost', () => {
    const ordersWithoutCost = [
      {
        id: 901,
        orderNumber: 'KX-901',
        resellerUid: 'usr_reseller_2',
        totalAmountBdt: 1000,
        totalResellerProfitBdt: 0,
        platformCommissionBdt: 0,
        paymentStatus: 'PAID',
        orderStatus: 'DELIVERED',
        itemsSnapshotJson: JSON.stringify([{ title: 'Custom Mystery Box', quantity: 1 }]),
        createdAt: '2026-09-01T10:00:00.000Z',
      },
    ];
    const fin = computeResellerFinancialKpis({
      resellerUser: sampleUsers[1],
      currentOrders: ordersWithoutCost,
      previousOrders: [],
      resellerProducts: [],
      marketplaceProducts: [],
      withdrawals: [],
    });
    assert.equal(fin.hasCostData, false);
    assert.equal(fin.totalProductCostBdt, null);
    assert.equal(fin.grossProfitBdt, null);
  });

  it('7. attributes product performance strictly to the selected reseller and ranks products', () => {
    const r1Orders2026 = sampleOrders.filter((o) => o.createdAt.startsWith('2026'));
    const perf = computeResellerProductPerformance({
      resellerUid: 'usr_reseller_1',
      resellerStoreSlug: 'dhaka-style',
      currentOrders: r1Orders2026, // includes order 201 from usr_reseller_999 which must be ignored
      previousOrders: [],
      resellerProducts: sampleProducts,
      marketplaceProducts: [],
    });

    assert.equal(perf.products.length, 3);
    assert.equal(perf.rankings.bestSelling[0].sku, 'KURTI-501');
    assert.equal(perf.rankings.bestSelling[0].unitsSold, 2);
    assert.equal(perf.rankings.mostReturned[0].sku, 'KURTI-501');
    assert.equal(perf.rankings.mostReturned[0].returnedUnits, 1);
    assert.equal(perf.rankings.zeroSales.length, 1);
    assert.equal(perf.rankings.zeroSales[0].sku, 'SCARF-503');
  });

  it('8. computes yearly & monthly aggregation and YoY comparison accurately', () => {
    const yearly = computeYearlyPerformance({
      resellerUid: 'usr_reseller_1',
      resellerStoreSlug: 'dhaka-style',
      allResellerOrders: sampleOrders,
      resellerProducts: sampleProducts,
      marketplaceProducts: [],
      selectedYear: 2026,
      comparisonYear: 2025,
    });

    assert.equal(yearly.selectedYear, 2026);
    assert.equal(yearly.comparisonYear, 2025);
    assert.equal(yearly.annualTotalOrders, 3);
    assert.equal(yearly.annualNetSalesBdt, 4000);
    // March (index 2) had order 101 (2500 BDT)
    assert.equal(yearly.monthlySeries[2].netSalesBdt, 2500);
    // May (index 4) had order 102 (1500 BDT) in 2026 and order 104 (1200 BDT) in 2025
    assert.equal(yearly.monthlySeries[4].netSalesBdt, 1500);
    assert.equal(yearly.monthlySeries[4].comparisonNetSalesBdt, 1200);
    assert.equal(yearly.highlights.bestSalesMonth?.monthShortEn, 'Mar');
  });

  it('9. handles empty dataset for a brand new reseller with "Insufficient data" scorecard tier', () => {
    const emptyOrders: any[] = [];
    const orderKpis = computeResellerOrderKpis(emptyOrders);
    const salesKpis = computeResellerSalesKpis(emptyOrders, [], 30);
    const cust = computeResellerCustomerAnalytics(emptyOrders);
    const scorecard = computePerformanceScorecard({
      orderKpis,
      salesKpis,
      customerSummary: cust,
      activeProductsCount: 0,
      lastActiveAt: null,
    });

    assert.equal(scorecard.hasSufficientData, false);
    assert.equal(scorecard.overallScore, null);
    assert.equal(scorecard.tier, 'INSUFFICIENT_DATA');
  });

  it('10. generates valid CSV exports with metadata headers for all report types', () => {
    const csvRes = generateResellerAnalyticsCsv({
      reportType: 'FULL_SUMMARY',
      periodLabel: 'This Year (2026)',
      orderKpis: computeResellerOrderKpis(sampleOrders.slice(0, 3)),
      salesKpis: computeResellerSalesKpis(sampleOrders.slice(0, 3), [], 365),
    });

    assert.ok(csvRes.filename.endsWith('.csv'));
    assert.ok(csvRes.csvContent.includes('KenaX Marketplace'));
    assert.ok(csvRes.csvContent.includes('Gross Merchandise Value (GMV BDT)'));
    assert.ok(csvRes.csvContent.includes('Net Sales (BDT)'));
  });
});
