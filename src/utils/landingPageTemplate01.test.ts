import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePromotionalDiscount,
  calculateDiscountedPriceFromPercent,
  reorderTemplateSections,
  createDefaultTemplate01Config,
  syncTemplate01WithProduct,
  serializeTemplate01IntoLandingPagePayload,
  parseTemplate01FromLandingPageRecord,
  calculateTemplate01OrderTotals,
  calculateAnnouncementCountdown,
} from './landingPageTemplate01';

test('calculatePromotionalDiscount computes savings and discount percentage accurately', () => {
  const result = calculatePromotionalDiscount(1400, 1190);
  assert.equal(result.originalPrice, 1400);
  assert.equal(result.discountedPrice, 1190);
  assert.equal(result.savingsAmount, 210);
  assert.equal(result.discountPercent, 15);
  assert.equal(result.isValidDiscount, true);
});

test('calculatePromotionalDiscount handles zero or invalid prices safely', () => {
  const result = calculatePromotionalDiscount(0, 500);
  assert.equal(result.discountPercent, 0);
  assert.equal(result.savingsAmount, 0);
  assert.equal(result.isValidDiscount, false);
});

test('calculateDiscountedPriceFromPercent computes target price', () => {
  assert.equal(calculateDiscountedPriceFromPercent(1400, 15), 1190);
  assert.equal(calculateDiscountedPriceFromPercent(1000, 25), 750);
  assert.equal(calculateDiscountedPriceFromPercent(1000, 120), 0);
});

test('reorderTemplateSections moves items accurately and handles out-of-bounds indices', () => {
  const order = ['sec1', 'sec2', 'sec3', 'sec4'];
  assert.deepEqual(reorderTemplateSections(order, 0, 2), ['sec2', 'sec3', 'sec1', 'sec4']);
  assert.deepEqual(reorderTemplateSections(order, -1, 2), order);
  assert.deepEqual(reorderTemplateSections(order, 1, 1), order);
});

test('createDefaultTemplate01Config and syncTemplate01WithProduct populate all 4 screenshot sections and sync product fields', () => {
  const config = createDefaultTemplate01Config();
  assert.equal(config.templateId, 'TEMPLATE_01_MOBILE_SALES');
  assert.equal(config.priceBanner.originalPrice, 1400);
  assert.equal(config.priceBanner.discountedPrice, 1190);
  assert.equal(config.benefitsSection.items.length, 5);
  assert.equal(config.productShowcaseSection.benefits.length, 6);
  assert.equal(config.productSelectionSection.productCards.length, 2);
  assert.equal(config.productSelectionSection.productCards[0].price, 1190);
  assert.equal(config.productSelectionSection.productCards[1].price, 790);

  const synced = syncTemplate01WithProduct(config, {
    id: 'prod-99',
    name: 'Premium Beef Jhalmuri Mosla 1KG',
    price: 1200,
    originalPrice: 1500,
    imageUrl: 'https://example.com/mosla.jpg',
    description: '100% homemade authentic spice mix.',
  });

  assert.equal(synced.connectedProductId, 'prod-99');
  assert.equal(synced.priceBanner.originalPrice, 1500);
  assert.equal(synced.priceBanner.discountedPrice, 1200);
  assert.equal(synced.priceBanner.discountPercentage, 20);
  assert.equal(synced.heroImage.image.desktopUrl, 'https://example.com/mosla.jpg');
  assert.equal(synced.productSelectionSection.productCards[0].price, 1200);
});

test('calculateTemplate01OrderTotals applies free delivery for 1KG eligible card and charges delivery for 500g non-eligible card', () => {
  const config = createDefaultTemplate01Config();
  const card1kg = config.productSelectionSection.productCards[0];
  const card500g = config.productSelectionSection.productCards[1];
  const rules = config.productSelectionSection.deliveryRules;

  // Selecting 1KG card (freeDeliveryEligible: true) -> Free delivery (0 BDT)
  const summary1kg = calculateTemplate01OrderTotals({
    selectedItems: [{ card: card1kg, quantity: 1 }],
    deliveryArea: 'OUTSIDE_DHAKA',
    deliveryRules: rules,
  });
  assert.equal(summary1kg.subtotalBdt, 1190);
  assert.equal(summary1kg.isFreeDeliveryApplied, true);
  assert.equal(summary1kg.finalDeliveryChargeBdt, 0);
  assert.equal(summary1kg.totalPayableBdt, 1190);

  // Selecting 500g card (freeDeliveryEligible: false) -> Standard delivery charge applied
  const summary500g = calculateTemplate01OrderTotals({
    selectedItems: [{ card: card500g, quantity: 1 }],
    deliveryArea: 'INSIDE_DHAKA',
    deliveryRules: rules,
  });
  assert.equal(summary500g.subtotalBdt, 790);
  assert.equal(summary500g.isFreeDeliveryApplied, false);
  assert.equal(summary500g.finalDeliveryChargeBdt, 70);
  assert.equal(summary500g.totalPayableBdt, 860);
});

test('serializeTemplate01IntoLandingPagePayload and parseTemplate01FromLandingPageRecord roundtrip losslessly', () => {
  const original = createDefaultTemplate01Config({
    connectedProductName: 'Test Spice Mix',
  });
  original.announcementBar.text = 'Special Flash Offer!';
  original.productShowcaseSection.bannerHeadingText = 'বিফ কিমা ঝালমুড়ি মসলা স্পেশাল';
  const serialized = serializeTemplate01IntoLandingPagePayload(original);

  const parsed = parseTemplate01FromLandingPageRecord({
    bulletPointsJson: JSON.stringify([serialized]),
  });

  assert.ok(parsed);
  assert.equal(parsed.connectedProductName, 'Test Spice Mix');
  assert.equal(parsed.announcementBar.text, 'Special Flash Offer!');
  assert.equal(parsed.productShowcaseSection.bannerHeadingText, 'বিফ কিমা ঝালমুড়ি মসলা স্পেশাল');
});

test('calculateAnnouncementCountdown computes remaining days, hours, minutes, seconds and Bangla digits accurately', () => {
  const refStart = 1_700_000_000_000;
  // 3 days, 5 hours, 45 minutes = (3*86400 + 5*3600 + 45*60) = 280,100 seconds -> wait, 3*86400=259200 + 18000 + 2700 = 279900s
  // 2 seconds after start -> 3 days, 5 hours, 44 minutes, 58 seconds remaining
  const countdown = calculateAnnouncementCountdown({
    timerMode: 'DURATION',
    timerDays: 3,
    timerHours: 5,
    timerMinutes: 45,
    referenceStartMs: refStart,
    nowMs: refStart + 2000,
  });

  assert.equal(countdown.isExpired, false);
  assert.equal(countdown.days, 3);
  assert.equal(countdown.hours, 5);
  assert.equal(countdown.minutes, 44);
  assert.equal(countdown.seconds, 58);
  assert.equal(countdown.formattedBn.days, '০৩');
  assert.equal(countdown.formattedBn.hours, '০৫');
  assert.equal(countdown.formattedBn.minutes, '৪৪');
  assert.equal(countdown.formattedBn.seconds, '৫৮');

  // Expired check
  const expired = calculateAnnouncementCountdown({
    timerMode: 'DURATION',
    timerDays: 1,
    timerHours: 0,
    timerMinutes: 0,
    referenceStartMs: refStart,
    nowMs: refStart + 2 * 86400 * 1000,
  });
  assert.equal(expired.isExpired, true);
  assert.equal(expired.totalSecondsRemaining, 0);
});

test('calculateAnnouncementCountdown supports showTimerDays=false (time only) and custom seconds', () => {
  const refStart = 1_700_000_000_000;
  const timeOnly = calculateAnnouncementCountdown({
    timerMode: 'DURATION',
    showTimerDays: false,
    timerDays: 5, // ignored when showTimerDays is false in DURATION mode
    timerHours: 12,
    timerMinutes: 30,
    timerSeconds: 15,
    referenceStartMs: refStart,
    nowMs: refStart + 5000,
  });

  assert.equal(timeOnly.showDays, false);
  assert.equal(timeOnly.hours, 12);
  assert.equal(timeOnly.minutes, 30);
  assert.equal(timeOnly.seconds, 10);
  assert.equal(timeOnly.formattedBn.hours, '১২');
  assert.equal(timeOnly.formattedBn.minutes, '৩০');
  assert.equal(timeOnly.formattedBn.seconds, '১০');
  assert.equal(timeOnly.formattedEn.hours, '12');
  assert.equal(timeOnly.formattedEn.minutes, '30');
  assert.equal(timeOnly.formattedEn.seconds, '10');
});

test('syncTemplate01WithProduct auto-populates description, extracted benefit bullets, and variant product cards', () => {
  const base = createDefaultTemplate01Config();
  const synced = syncTemplate01WithProduct(base, {
    id: 505,
    name: 'খাঁটি সুন্দরবনের প্রাকৃতিক মধু',
    price: 950,
    originalPrice: 1250,
    imageUrl: 'https://example.com/honey.jpg',
    description:
      '• শতভাগ খাঁটি প্রাকৃতিক চাকের মধু\n• কোনো প্রকার চিনি বা কেমিক্যাল নেই\n• সরাসরি মৌয়ালদের থেকে সংগৃহীত',
    variants: [
      { id: 'v1', label: '১ কেজি জার', price: 950, originalPrice: 1250 },
      { id: 'v2', label: '৫০০ গ্রাম জার', price: 520, originalPrice: 680 },
    ],
  });

  assert.equal(synced.connectedProductName, 'খাঁটি সুন্দরবনের প্রাকৃতিক মধু');
  assert.ok(synced.productHighlight.descriptionText.includes('শতভাগ খাঁটি প্রাকৃতিক চাকের মধু'));
  assert.ok(synced.benefitsSection.items.some((item) => item.text.includes('শতভাগ খাঁটি প্রাকৃতিক চাকের মধু')));
  assert.equal(synced.productSelectionSection.productCards.length, 2);
  assert.equal(synced.productSelectionSection.productCards[0].variantLabel, '১ কেজি জার');
  assert.equal(synced.productSelectionSection.productCards[0].price, 950);
  assert.equal(synced.productSelectionSection.productCards[1].variantLabel, '৫০০ গ্রাম জার');
  assert.equal(synced.productSelectionSection.productCards[1].price, 520);
});

test('orderFormSection visibility and enabled state cannot be turned off via overrides or parsed records', () => {
  const config = createDefaultTemplate01Config({
    sectionVisibility: {
      ...createDefaultTemplate01Config().sectionVisibility,
      orderFormSection: false,
    },
    orderFormSection: {
      ...createDefaultTemplate01Config().orderFormSection,
      enabled: false,
    },
  });

  assert.equal(config.sectionVisibility.orderFormSection, true);
  assert.equal(config.orderFormSection.enabled, true);
  assert.equal(config.orderFormSection.headingText, 'ডেলিভারি ও কাস্টমার তথ্য');
  assert.equal(config.productSelectionSection.sectionTitle, 'আপনার প্রোডাক্ট নির্বাচন করুন');
});
test('relatedProductsSection is included as Step 17 and restricts max 4 selected products', () => {
  const config = createDefaultTemplate01Config();
  assert.equal(config.sectionOrder.length, 17);
  assert.equal(config.sectionOrder[16], 'relatedProductsSection');
  assert.ok(config.relatedProductsSection);
  assert.equal(config.relatedProductsSection.enabled, true);
  assert.equal(config.relatedProductsSection.sectionTitle, 'সম্পর্কিত অন্যান্য সেরা প্রোডাক্টসমূহ');

  const serialized = serializeTemplate01IntoLandingPagePayload({
    ...config,
    relatedProductsSection: {
      enabled: false,
      sectionTitle: 'কাস্টম টাইটেল',
      selectedProductIds: ['p1', 'p2', 'p3', 'p4', 'p5'], // 5 items
      layoutMode: 'GRID',
    },
  });

  const parsed = parseTemplate01FromLandingPageRecord({
    bulletPointsJson: serialized,
  });

  assert.ok(parsed);
  assert.equal(parsed?.relatedProductsSection.enabled, false);
  assert.equal(parsed?.relatedProductsSection.selectedProductIds.length, 4);
  assert.deepEqual(parsed?.relatedProductsSection.selectedProductIds, ['p1', 'p2', 'p3', 'p4']);
});
