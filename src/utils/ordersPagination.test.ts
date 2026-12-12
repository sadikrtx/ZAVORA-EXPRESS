import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveOrdersPerPage,
  buildPaginationTokens,
  paginateOrdersList,
  toggleSingleOrderSelection,
  togglePageOrdersSelection,
  toggleAllFilteredOrdersSelection,
  sortOrdersMostRecentFirst,
  resolveCourierCodeFromPartnerName,
  isCourierPartnerConfigured,
  computeBulkSelectionSummary,
  extractOrderCourierBookingState,
} from './ordersPagination';
import { generateDetailedCourierPerformanceReport } from './businessRules';

test('resolveOrdersPerPage handles preset page sizes (10, 20, ALL, 50, 100)', () => {
  assert.equal(resolveOrdersPerPage('10', ''), 10);
  assert.equal(resolveOrdersPerPage('20', ''), 20);
  assert.equal(resolveOrdersPerPage('ALL', '', 20, 156), 156);
  assert.equal(resolveOrdersPerPage('50', ''), 50);
  assert.equal(resolveOrdersPerPage('100', ''), 100);
});

test('resolveOrdersPerPage handles custom numeric input and Bengali digits', () => {
  assert.equal(resolveOrdersPerPage('CUSTOM', '35'), 35);
  assert.equal(resolveOrdersPerPage('CUSTOM', '১৫'), 15);
  assert.equal(resolveOrdersPerPage('CUSTOM', '১৫০'), 150);
  assert.equal(resolveOrdersPerPage('CUSTOM', '0', 20), 20);
  assert.equal(resolveOrdersPerPage('CUSTOM', '-5', 20), 20);
  assert.equal(resolveOrdersPerPage('CUSTOM', '99999', 20), 10000);
});

test('paginateOrdersList paginates 155 orders across pages accurately', () => {
  const mockOrders = Array.from({ length: 155 }, (_, i) => ({
    id: i + 1,
    orderNumber: `KXH-2026-${1001 + i}`,
  }));

  // Page 1 with 20 per page
  const page1 = paginateOrdersList({
    orders: mockOrders,
    currentPage: 1,
    perPage: 20,
  });
  assert.equal(page1.totalItems, 155);
  assert.equal(page1.totalPages, 8);
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.displayStart, 1);
  assert.equal(page1.displayEnd, 20);
  assert.equal(page1.items.length, 20);
  assert.equal(page1.items[0].id, 1);
  assert.equal(page1.items[19].id, 20);
  assert.equal(page1.hasPreviousPage, false);
  assert.equal(page1.hasNextPage, true);

  // Page 2 with 20 per page
  const page2 = paginateOrdersList({
    orders: mockOrders,
    currentPage: 2,
    perPage: 20,
  });
  assert.equal(page2.currentPage, 2);
  assert.equal(page2.displayStart, 21);
  assert.equal(page2.displayEnd, 40);
  assert.equal(page2.items[0].id, 21);
  assert.equal(page2.hasPreviousPage, true);
  assert.equal(page2.hasNextPage, true);

  // Last Page (Page 8) with 20 per page -> remaining 15 orders (141..155)
  const page8 = paginateOrdersList({
    orders: mockOrders,
    currentPage: 8,
    perPage: 20,
  });
  assert.equal(page8.currentPage, 8);
  assert.equal(page8.displayStart, 141);
  assert.equal(page8.displayEnd, 155);
  assert.equal(page8.items.length, 15);
  assert.equal(page8.hasPreviousPage, true);
  assert.equal(page8.hasNextPage, false);
});

test('paginateOrdersList clamps out-of-range page numbers and handles empty lists', () => {
  const mockOrders = Array.from({ length: 100 }, (_, i) => i + 1);
  const clamped = paginateOrdersList({
    orders: mockOrders,
    currentPage: 99,
    perPage: 50,
  });
  assert.equal(clamped.totalPages, 2);
  assert.equal(clamped.currentPage, 2);
  assert.equal(clamped.displayStart, 51);
  assert.equal(clamped.displayEnd, 100);

  const empty = paginateOrdersList({
    orders: [],
    currentPage: 3,
    perPage: 10,
  });
  assert.equal(empty.totalItems, 0);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.currentPage, 1);
  assert.equal(empty.displayStart, 0);
  assert.equal(empty.displayEnd, 0);
  assert.equal(empty.items.length, 0);
});

test('buildPaginationTokens produces compact token list with ellipses for large page counts', () => {
  assert.deepEqual(buildPaginationTokens(1, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(buildPaginationTokens(2, 16), [1, 2, 3, 4, 5, 'ELLIPSIS_RIGHT', 16]);
  assert.deepEqual(buildPaginationTokens(8, 16), [1, 'ELLIPSIS_LEFT', 7, 8, 9, 'ELLIPSIS_RIGHT', 16]);
  assert.deepEqual(buildPaginationTokens(15, 16), [1, 'ELLIPSIS_LEFT', 12, 13, 14, 15, 16]);
});

test('generateDetailedCourierPerformanceReport computes 2 rates (Success + Cancel = 100) and marks unconfigured couriers as Not Configured', () => {
  const report = generateDetailedCourierPerformanceReport({
    phone: '01712889900',
    configuredCourierCodes: ['steadfast'],
  });

  // Overall 2-rate invariants
  assert.equal(report.overallSuccessRate + report.overallCancelRate, 100);
  assert.equal(report.deliveredParcels + report.cancelledParcels, report.totalParcels);
  assert.equal(report.overallUnsuccessRate, 0);
  assert.equal(report.overallReturnRate, 0);
  assert.ok(report.totalParcels > 0);

  // Steadfast is configured
  const sf = report.couriers.find((c) => c.courierKey === 'steadfast');
  assert.ok(sf);
  assert.equal(sf.isConfigured, true);
  assert.equal(sf.badgeText, 'Configured');
  assert.equal(sf.successRatePercent + sf.cancelRatePercent, 100);
  assert.equal(sf.deliveredParcels + sf.cancelledParcels, sf.totalParcels);
  assert.ok(sf.totalParcels > 0);

  // Pathao, RedX, Paperfly, Sundarban are NOT configured and have 0 random stats
  for (const key of ['pathao', 'redx', 'paperfly', 'sundarban'] as const) {
    const c = report.couriers.find((item) => item.courierKey === key);
    assert.ok(c);
    assert.equal(c.isConfigured, false);
    assert.equal(c.badgeText, 'Not Configured');
    assert.equal(c.totalParcels, 0);
    assert.equal(c.deliveredParcels, 0);
    assert.equal(c.cancelledParcels, 0);
    assert.equal(c.successRatePercent, 0);
    assert.equal(c.cancelRatePercent, 0);
  }
});

test('toggleSingleOrderSelection and togglePageOrdersSelection manage single and select-all states accurately', () => {
  let selected: number[] = [];
  selected = toggleSingleOrderSelection(selected, 101);
  assert.deepEqual(selected, [101]);
  selected = toggleSingleOrderSelection(selected, 102);
  assert.deepEqual(selected, [101, 102]);
  selected = toggleSingleOrderSelection(selected, 101);
  assert.deepEqual(selected, [102]);

  const pageIds = [101, 102, 103, 104];
  const afterSelectAll = togglePageOrdersSelection(selected, pageIds);
  assert.equal(afterSelectAll.allPageSelected, true);
  assert.deepEqual(afterSelectAll.nextSelectedIds.sort((a, b) => a - b), [101, 102, 103, 104]);

  const afterDeselectAll = togglePageOrdersSelection(afterSelectAll.nextSelectedIds, pageIds);
  assert.equal(afterDeselectAll.allPageSelected, false);
  assert.deepEqual(afterDeselectAll.nextSelectedIds, []);
});

test('computeBulkSelectionSummary handles homogeneous Confirmed -> Processing and mixed status selections cleanly', () => {
  const confirmedOrders = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    orderStatus: 'CONFIRMED',
    fulfillmentRecordsJson: JSON.stringify([{ status: 'CONFIRMED' }]),
  }));
  const processingOrders = Array.from({ length: 10 }, (_, i) => ({
    id: i + 21,
    orderStatus: 'PROCESSING',
    fulfillmentRecordsJson: JSON.stringify([
      {
        status: 'PROCESSING',
        courierBooked: true,
        courierPartner: 'Steadfast Courier',
        courierTrackingId: `SF-2600${i + 21}`,
      },
    ]),
  }));
  const allOrders = [...confirmedOrders, ...processingOrders];

  // Case 1: 20 Confirmed orders selected -> recommends moving to PROCESSING
  const uniformSummary = computeBulkSelectionSummary(
    allOrders,
    confirmedOrders.map((o) => o.id)
  );
  assert.equal(uniformSummary.selectedCount, 20);
  assert.equal(uniformSummary.isMixedStatus, false);
  assert.equal(uniformSummary.recommendedNextAction?.targetStatus, 'PROCESSING');
  assert.equal(uniformSummary.bookedCount, 0);
  assert.equal(uniformSummary.unbookedCount, 20);

  // Case 2: Mixed selection (20 Confirmed + 10 Processing) in Total Orders
  const mixedSummary = computeBulkSelectionSummary(
    allOrders,
    allOrders.map((o) => o.id)
  );
  assert.equal(mixedSummary.selectedCount, 30);
  assert.equal(mixedSummary.isMixedStatus, true);
  assert.equal(mixedSummary.statusCounts.CONFIRMED, 20);
  assert.equal(mixedSummary.statusCounts.PROCESSING, 10);
  assert.equal(mixedSummary.bookedCount, 10);
  assert.equal(mixedSummary.unbookedCount, 20);

  // Courier booking state extraction
  const bookedInfo = extractOrderCourierBookingState(processingOrders[0]);
  assert.equal(bookedInfo.isBooked, true);
  assert.equal(bookedInfo.courierPartner, 'Steadfast Courier');
  assert.equal(bookedInfo.trackingId, 'SF-260021');
});

test('sortOrdersMostRecentFirst orders newly arrived orders first and older orders below', () => {
  const unsorted = [
    { id: 10, createdAt: '2026-10-01T10:00:00.000Z' },
    { id: 35, createdAt: '2026-11-04T09:30:00.000Z' },
    { id: 22, createdAt: '2026-10-15T14:00:00.000Z' },
    { id: 36, createdAt: '2026-11-04T09:30:00.000Z' },
  ];
  const sorted = sortOrdersMostRecentFirst(unsorted);
  assert.deepEqual(
    sorted.map((o) => o.id),
    [36, 35, 22, 10]
  );
});

test('toggleAllFilteredOrdersSelection selects all orders across all pages in current filter', () => {
  const allNewOrderIds = Array.from({ length: 34 }, (_, i) => i + 1);
  // Initially only page 1 (20 orders) selected
  const page1Selected = allNewOrderIds.slice(0, 20);

  const selectAllNew = toggleAllFilteredOrdersSelection(page1Selected, allNewOrderIds);
  assert.equal(selectAllNew.allFilteredSelected, true);
  assert.equal(selectAllNew.nextSelectedIds.length, 34);

  const deselectAllNew = toggleAllFilteredOrdersSelection(selectAllNew.nextSelectedIds, allNewOrderIds);
  assert.equal(deselectAllNew.allFilteredSelected, false);
  assert.equal(deselectAllNew.nextSelectedIds.length, 0);
});

test('isCourierPartnerConfigured blocks 1-Click Booking unless courier has active API Key and Secret', () => {
  assert.equal(isCourierPartnerConfigured([], 'Steadfast Courier'), false);
  assert.equal(
    isCourierPartnerConfigured(
      [{ courierCode: 'steadfast', apiKey: '', apiSecret: '', isActive: true }],
      'Steadfast Courier'
    ),
    false
  );
  assert.equal(
    isCourierPartnerConfigured(
      [{ courierCode: 'steadfast', apiKey: 'key_123', apiSecret: 'sec_456', isActive: false }],
      'Steadfast Courier'
    ),
    false
  );
  assert.equal(
    isCourierPartnerConfigured(
      [{ courierCode: 'steadfast', apiKey: 'key_123', apiSecret: 'sec_456', isActive: true }],
      'Steadfast Courier'
    ),
    true
  );
  assert.equal(resolveCourierCodeFromPartnerName('Pathao Courier'), 'pathao');
  assert.equal(
    isCourierPartnerConfigured(
      [{ courierCode: 'steadfast', apiKey: 'key_123', apiSecret: 'sec_456', isActive: true }],
      'Pathao Courier'
    ),
    false
  );
});



