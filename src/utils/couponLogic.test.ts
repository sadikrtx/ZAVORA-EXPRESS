import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAndApplyCoupon,
  DEFAULT_DEMO_COUPONS,
  ResellerCoupon,
} from './couponLogic';

test('Fixed amount coupon applies correctly when min order met', () => {
  const result = validateAndApplyCoupon(DEFAULT_DEMO_COUPONS, 'WELCOME100', 1000);
  assert.equal(result.isValid, true);
  assert.equal(result.discountBdt, 100);
  assert.equal(result.isFreeShipping, false);
});

test('Coupon fails when subtotal is below min order required', () => {
  const result = validateAndApplyCoupon(DEFAULT_DEMO_COUPONS, 'WELCOME100', 300);
  assert.equal(result.isValid, false);
  assert.equal(result.discountBdt, 0);
  assert.match(result.errorBn || '', /সর্বনিম্ন/);
});

test('Percentage coupon calculates correct discount with max cap', () => {
  const result = validateAndApplyCoupon(DEFAULT_DEMO_COUPONS, 'EID2026', 4000);
  assert.equal(result.isValid, true);
  // 10% of 4000 is 400, but max cap is 300
  assert.equal(result.discountBdt, 300);
});

test('Free shipping coupon flags isFreeShipping and discounts shipping fee', () => {
  const result = validateAndApplyCoupon(DEFAULT_DEMO_COUPONS, 'FREEDELIVERY', 1000, 120);
  assert.equal(result.isValid, true);
  assert.equal(result.isFreeShipping, true);
  assert.equal(result.discountBdt, 120);
});

test('Inactive coupon is rejected', () => {
  const inactiveCoupons: ResellerCoupon[] = [
    {
      ...DEFAULT_DEMO_COUPONS[0],
      code: 'INACTIVE50',
      status: 'INACTIVE',
    },
  ];
  const result = validateAndApplyCoupon(inactiveCoupons, 'INACTIVE50', 1000);
  assert.equal(result.isValid, false);
  assert.match(result.errorBn || '', /নিষ্ক্রিয়/);
});
