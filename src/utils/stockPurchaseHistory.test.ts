import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPurchaseDateMeta,
  createStockPurchaseRecord,
  filterStockPurchaseHistory,
  summarizeStockPurchaseHistory,
} from './stockPurchaseHistory';

test('getPurchaseDateMeta computes accurate Bengali and English date and weekday', () => {
  // 2026-10-27 is a Tuesday (মঙ্গলবার)
  const metaTue = getPurchaseDateMeta('2026-10-27');
  assert.equal(metaTue.dayOfWeekIndex, 2);
  assert.equal(metaTue.dayOfWeekBn, 'মঙ্গলবার');
  assert.equal(metaTue.dayOfWeekEn, 'Tuesday');
  assert.equal(metaTue.formattedDateBn, '২৭ অক্টোবর ২০২৬');
  assert.equal(metaTue.formattedDateEn, '27 Oct 2026');

  // 2026-10-25 is a Sunday (রবিবার)
  const metaSun = getPurchaseDateMeta('2026-10-25');
  assert.equal(metaSun.dayOfWeekIndex, 0);
  assert.equal(metaSun.dayOfWeekBn, 'রবিবার');
  assert.equal(metaSun.dayOfWeekEn, 'Sunday');
});

test('createStockPurchaseRecord computes newStock and totalCostBdt accurately', () => {
  const rec = createStockPurchaseRecord({
    id: 'pur_test_1',
    productId: 501,
    productTitle: 'Artisanal Leather Tote',
    productTitleBn: 'আর্টিসানাল লেদার টোট ব্যাগ',
    sku: 'DSS-BAG-09',
    purchasedQuantity: 35,
    previousStock: 12,
    unitCostBdt: 1200,
    purchaseDate: '2026-10-22', // Thursday (বৃহস্পতিবার)
  });

  assert.equal(rec.purchasedQuantity, 35);
  assert.equal(rec.previousStock, 12);
  assert.equal(rec.newStock, 47);
  assert.equal(rec.totalCostBdt, 42000);
  assert.equal(rec.dayOfWeekBn, 'বৃহস্পতিবার');
  assert.equal(rec.dayOfWeekEn, 'Thursday');
});

test('filterStockPurchaseHistory and summarizeStockPurchaseHistory work as expected', () => {
  const r1 = createStockPurchaseRecord({
    id: 'r1',
    productId: 1,
    productTitle: 'Jamdani Saree',
    sku: 'SKU-1',
    purchasedQuantity: 20,
    previousStock: 5,
    unitCostBdt: 2000,
    purchaseDate: '2026-10-27', // Tuesday (2)
  });
  const r2 = createStockPurchaseRecord({
    id: 'r2',
    productId: 2,
    productTitle: 'Leather Wallet',
    sku: 'SKU-2',
    purchasedQuantity: 50,
    previousStock: 10,
    unitCostBdt: 500,
    purchaseDate: '2026-10-25', // Sunday (0)
  });

  const filteredTuesday = filterStockPurchaseHistory([r1, r2], { dayOfWeekIndex: 2 });
  assert.equal(filteredTuesday.length, 1);
  assert.equal(filteredTuesday[0].id, 'r1');

  const summary = summarizeStockPurchaseHistory([r1, r2]);
  assert.equal(summary.totalEntries, 2);
  assert.equal(summary.totalPurchasedUnits, 70);
  assert.equal(summary.totalPurchaseCostBdt, 20 * 2000 + 50 * 500);
});
