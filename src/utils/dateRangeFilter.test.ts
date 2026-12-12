import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatShortDate,
  formatTime12Hour,
  computePresetDates,
  getCalendarDays,
  isSameCalendarDay,
  isDateWithinRange,
  calculateDashboardRangeMetrics,
} from './dateRangeFilter';

test('formatShortDate formats Oct 22, 2026 accurately', () => {
  const d = new Date(2026, 9, 22);
  assert.equal(formatShortDate(d), 'Oct 22, 2026');
});

test('formatTime12Hour formats 24h strings to 12h AM/PM', () => {
  assert.equal(formatTime12Hour('00:00'), '12:00 AM');
  assert.equal(formatTime12Hour('12:00'), '12:00 PM');
  assert.equal(formatTime12Hour('23:59'), '11:59 PM');
  assert.equal(formatTime12Hour('09:15'), '9:15 AM');
});

test('computePresetDates returns accurate FROM and TO dates for presets', () => {
  const base = new Date(2026, 9, 22);
  const today = computePresetDates('Today', base);
  assert.equal(formatShortDate(today.from), 'Oct 22, 2026');
  assert.equal(formatShortDate(today.to), 'Oct 22, 2026');

  const yesterday = computePresetDates('Yesterday', base);
  assert.equal(formatShortDate(yesterday.from), 'Oct 21, 2026');
  assert.equal(formatShortDate(yesterday.to), 'Oct 21, 2026');

  const last7 = computePresetDates('Last 7 Days', base);
  assert.equal(formatShortDate(last7.from), 'Oct 16, 2026');
  assert.equal(formatShortDate(last7.to), 'Oct 22, 2026');

  const thisMonth = computePresetDates('This Month', base);
  assert.equal(formatShortDate(thisMonth.from), 'Oct 1, 2026');
  assert.equal(formatShortDate(thisMonth.to), 'Oct 31, 2026');
});

test('getCalendarDays for October 2026 starts on Thursday (4 leading nulls) and has 31 days', () => {
  const slots = getCalendarDays(2026, 9); // October = 9
  assert.equal(slots.length, 4 + 31);
  assert.equal(slots[0], null);
  assert.equal(slots[3], null);
  assert.equal(slots[4]?.getDate(), 1);
  assert.equal(slots[4 + 21]?.getDate(), 22);
});

test('isDateWithinRange and isSameCalendarDay work for FROM and TO selection', () => {
  const d1 = new Date(2026, 9, 10);
  const d2 = new Date(2026, 9, 22);
  const mid = new Date(2026, 9, 15);
  const out = new Date(2026, 9, 25);

  assert.equal(isSameCalendarDay(d1, new Date(2026, 9, 10)), true);
  assert.equal(isDateWithinRange(mid, d1, d2), true);
  assert.equal(isDateWithinRange(out, d1, d2), false);
});

test('calculateDashboardRangeMetrics updates totals when FROM and TO dates change', () => {
  const sampleDaily = [
    { date: '2026-10-09', count: 24 },
    { date: '2026-10-20', count: 1 },
    { date: '2026-10-21', count: 1 },
  ];

  const todayStats = calculateDashboardRangeMetrics({
    preset: 'Today',
    fromDate: new Date(2026, 9, 22),
    toDate: new Date(2026, 9, 22),
    startTime: '00:00',
    endTime: '23:59',
    dailyBarData: sampleDaily,
    orders: [],
    customerCount: 1,
    isCustomReseller: false,
  });
  assert.equal(todayStats.totalOrders, 1);
  assert.equal(todayStats.totalSales, 1300);

  const customRangeStats = calculateDashboardRangeMetrics({
    preset: 'Custom',
    fromDate: new Date(2026, 9, 9),
    toDate: new Date(2026, 9, 22),
    startTime: '00:00',
    endTime: '23:59',
    dailyBarData: sampleDaily,
    orders: [],
    customerCount: 10,
    isCustomReseller: false,
  });
  // 24 + 1 + 1 + 1 (Oct 22) = 27
  assert.equal(customRangeStats.totalOrders, 27);
  assert.equal(customRangeStats.totalSales, 27 * 1300);
});
