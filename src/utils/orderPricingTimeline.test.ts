import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOrderDiscountAmount,
  computeOrderSummaryTotals,
  createPricingTimelineEntry,
  buildOrderTimelineEntries,
} from './orderPricingTimeline';

test('computeOrderDiscountAmount handles fixed BDT and percentage modes accurately', () => {
  assert.equal(computeOrderDiscountAmount(650, 'FIXED', 58), 58);
  assert.equal(computeOrderDiscountAmount(650, 'FIXED', 900), 650); // capped at subtotal
  assert.equal(computeOrderDiscountAmount(1000, 'PERCENT', 15), 150);
  assert.equal(computeOrderDiscountAmount(1000, 'PERCENT', 150), 1000); // capped at 100%
});

test('computeOrderSummaryTotals computes New total = Subtotal + Delivery Fee - Discount', () => {
  // Matches reference screenshot: Subtotal 580 + Delivery Fee 70 - Discount 58 = 592
  const totals = computeOrderSummaryTotals({
    subtotalBdt: 580,
    shippingChargeBdt: 70,
    discountBdt: 58,
  });
  assert.equal(totals.subtotalBdt, 580);
  assert.equal(totals.shippingChargeBdt, 70);
  assert.equal(totals.discountBdt, 58);
  assert.equal(totals.grandTotalBdt, 592);
});

test('createPricingTimelineEntry formats discount and delivery fee updates with optional reason', () => {
  const discountEntry = createPricingTimelineEntry({
    actorName: 'WinDeal Demo',
    field: 'discount',
    previousAmountBdt: 0,
    nextAmountBdt: 58,
    reason: 'fddf',
    timestamp: '2026-10-27T20:58:00.000Z',
  });
  assert.equal(discountEntry.title, 'Order edited · WinDeal Demo');
  assert.equal(discountEntry.description, 'Price updated: discount ৳0 → ৳58 (fddf)');

  const shippingEntry = createPricingTimelineEntry({
    actorName: 'Dhaka Style Studio',
    field: 'delivery_fee',
    previousAmountBdt: 130,
    nextAmountBdt: 70,
    reason: '',
  });
  assert.equal(shippingEntry.title, 'Order edited · Dhaka Style Studio');
  assert.equal(shippingEntry.description, 'Price updated: delivery fee ৳130 → ৳70');
});

test('buildOrderTimelineEntries always starts with Order Pending / Order created', () => {
  const timeline = buildOrderTimelineEntries(
    {
      id: 101,
      createdAt: '2026-10-27T20:16:00.000Z',
      timelineJson: JSON.stringify([
        { status: 'PLACED', timestamp: '2026-10-27T20:16:00.000Z', note: 'Order placed' },
      ]),
    },
    'Dhaka Style Studio'
  );
  assert.equal(timeline.length, 1);
  assert.equal(timeline[0].title, 'Order Pending');
  assert.equal(timeline[0].description, 'Order created');
});
