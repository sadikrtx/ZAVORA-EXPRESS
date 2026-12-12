import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDIO_SECTIONS_META,
  INITIAL_DESIGN_OPTIONS,
  sanitizeHexColor,
  sanitizeSafeText,
  sanitizeSafeUrl,
  createDefaultStoreDesignConfig,
  sanitizeStoreDesignConfig,
  validateResellerDesignSelection,
  loadLocalGlobalDesignLibrary,
  updateGlobalDesignOption,
  getStoreThemeStudioRecord,
  saveStoreThemeDraft,
  publishStoreThemeChanges,
  resetStoreThemeToDefaults,
  restorePreviousPublishedTheme,
  computeDesignOptionUsageStats,
  QUICK_BRAND_COLOR_PRESETS,
  isValidHexColor,
  getContrastRating,
  sanitizeSubdomainSlug,
} from './themeDesignStudio';

test('10 All-Sections Studio Sections (Header, Nav, Hero, Category, Card, Footer, Brand Colors, Checkout, Thank You, Track Order) and Design Options exist with unique IDs and section defaults', () => {
  assert.equal(STUDIO_SECTIONS_META.length, 11);
  assert.deepEqual(
    STUDIO_SECTIONS_META.map((s) => s.key),
    [
      'header',
      'nav',
      'hero',
      'category',
      'card',
      'footer',
      'colors',
      'checkout_page',
      'thank_you_page',
      'track_order_page',
      'info',
    ]
  );

  // 4 header + 7 nav + 7 hero + 7 category + 9 card (incl. grid & list) + 8 footer + 8 colors + 4 checkout_page + 4 thank_you_page + 4 track_order_page = 62 options
  assert.equal(INITIAL_DESIGN_OPTIONS.length, 62);

  const uniqueIds = new Set(INITIAL_DESIGN_OPTIONS.map((o) => o.id));
  assert.equal(uniqueIds.size, 62, 'All 62 design option IDs must be unique');

  const headerOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'header');
  const navOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'nav');
  const heroOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'hero');
  const catOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'category');
  const cardOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'card');
  const footerOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'footer');
  const colorOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'colors');
  const checkoutOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'checkout_page');
  const thankYouOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'thank_you_page');
  const trackOrderOpts = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'track_order_page');

  assert.equal(headerOpts.length, 4);
  assert.equal(navOpts.length, 7);
  assert.equal(heroOpts.length, 7);
  assert.equal(catOpts.length, 7);
  assert.equal(cardOpts.length, 9);
  assert.equal(footerOpts.length, 8);
  assert.equal(colorOpts.length, 8);
  assert.equal(checkoutOpts.length, 4);
  assert.equal(thankYouOpts.length, 4);
  assert.equal(trackOrderOpts.length, 4);

  // Assert all 7 requested footer styles are present
  const requiredFooters = [
    'footer_multi_column',
    'footer_minimal',
    'footer_dark',
    'footer_compact_centered',
    'footer_bold_corporate',
    'footer_newsletter',
    'footer_social_links',
  ];
  for (const fId of requiredFooters) {
    assert.ok(footerOpts.some((f) => f.id === fId), `Footer style ${fId} must exist`);
  }

  // Each visual section has exactly 1 default option
  for (const section of [
    'header',
    'nav',
    'hero',
    'category',
    'card',
    'footer',
    'colors',
    'checkout_page',
    'thank_you_page',
    'track_order_page',
  ] as const) {
    const defaultsInSec = INITIAL_DESIGN_OPTIONS.filter(
      (o) => o.section === section && o.isDefault
    );
    assert.equal(defaultsInSec.length, 1, `Section ${section} must have 1 default option`);
  }
});

test('Section 6 Brand Color Presets and Contrast validation work as expected', () => {
  assert.equal(QUICK_BRAND_COLOR_PRESETS.length, 8);
  const presetIds = QUICK_BRAND_COLOR_PRESETS.map((p) => p.id);
  assert.deepEqual(presetIds, [
    'indigo',
    'rose',
    'emerald',
    'dark',
    'sunset',
    'ocean',
    'purple',
    'forest',
  ]);

  // Valid HEX checks
  assert.equal(isValidHexColor('#4F46E5'), true);
  assert.equal(isValidHexColor('#FFF'), true);
  assert.equal(isValidHexColor('red'), false);
  assert.equal(isValidHexColor('#ZZZZZZ'), false);

  // Contrast rating check
  const indigoContrast = getContrastRating('#4F46E5');
  assert.ok(indigoContrast.ratio > 0);
  assert.ok(['AAA', 'AA', 'Low'].includes(indigoContrast.level));

  // Subdomain slug sanitizer
  assert.equal(sanitizeSubdomainSlug('Dhaka Style Studio!'), 'dhaka-style-studio');
  assert.equal(sanitizeSubdomainSlug(''), 'my-store');
});

test('Draft vs Published workflow: saving draft preserves published store, publishing updates published and stores previousPublished', () => {
  const storeId = 'test_store_workflow_101';
  const initialRecord = getStoreThemeStudioRecord(storeId, {
    slug: 'alpha-store',
    name: 'Alpha Electronics',
  });

  assert.equal(initialRecord.published.navStyleId, 'nav_daraz');
  assert.equal(initialRecord.draft.navStyleId, 'nav_daraz');
  assert.equal(initialRecord.hasUnpublishedChanges, false);

  // Modify draft navigation style & hero style while keeping other sections intact
  const nextDraft = {
    ...initialRecord.draft,
    navStyleId: 'nav_pickaboo_dark' as const,
    heroStyleId: 'hero_image_slider' as const,
  };

  const draftRes = saveStoreThemeDraft({
    storeId,
    storeSlug: 'alpha-store',
    draftConfig: nextDraft,
    resellerPlan: 'PRO',
  });

  assert.equal(draftRes.ok, true);
  assert.ok(draftRes.record);
  // Draft updated
  assert.equal(draftRes.record.draft.navStyleId, 'nav_pickaboo_dark');
  assert.equal(draftRes.record.draft.heroStyleId, 'hero_image_slider');
  // Other sections in draft remain untouched
  assert.equal(draftRes.record.draft.categoryStyleId, initialRecord.draft.categoryStyleId);
  assert.equal(draftRes.record.draft.cardStyleId, initialRecord.draft.cardStyleId);
  // Published live storefront is NOT altered by draft save
  assert.equal(draftRes.record.published.navStyleId, 'nav_daraz');
  assert.equal(draftRes.record.published.heroStyleId, 'hero_classic_split');
  assert.equal(draftRes.record.hasUnpublishedChanges, true);

  // Publish changes
  const pubRes = publishStoreThemeChanges({
    storeId,
    storeSlug: 'alpha-store',
    resellerPlan: 'PRO',
  });

  assert.equal(pubRes.ok, true);
  assert.ok(pubRes.record);
  assert.equal(pubRes.record.published.navStyleId, 'nav_pickaboo_dark');
  assert.equal(pubRes.record.published.heroStyleId, 'hero_image_slider');
  assert.equal(pubRes.record.hasUnpublishedChanges, false);
  assert.ok(pubRes.record.previousPublished);
  assert.equal(pubRes.record.previousPublished?.navStyleId, 'nav_daraz');

  // Restore previous published configuration
  const restoreRes = restorePreviousPublishedTheme({ storeId });
  assert.equal(restoreRes.ok, true);
  assert.equal(restoreRes.record?.published.navStyleId, 'nav_daraz');
});

test('Multi-store isolation: Store A theme changes never affect Store B', () => {
  const storeA = getStoreThemeStudioRecord('store_iso_A', {
    slug: 'store-a',
    name: 'Store A Fashion',
  });
  const storeB = getStoreThemeStudioRecord('store_iso_B', {
    slug: 'store-b',
    name: 'Store B Gadgets',
  });

  publishStoreThemeChanges({
    storeId: 'store_iso_A',
    draftConfig: {
      ...storeA.draft,
      navStyleId: 'nav_rokomari',
      cardStyleId: 'card_overlay',
      footerStyleId: 'footer_dark',
    },
  });

  const updatedA = getStoreThemeStudioRecord('store_iso_A');
  const untouchedB = getStoreThemeStudioRecord('store_iso_B');

  assert.equal(updatedA.published.navStyleId, 'nav_rokomari');
  assert.equal(updatedA.published.cardStyleId, 'card_overlay');
  assert.equal(untouchedB.published.navStyleId, storeB.published.navStyleId);
  assert.equal(untouchedB.published.cardStyleId, storeB.published.cardStyleId);
});

test('Super Admin option disable and plan restriction rules', () => {
  let lib = loadLocalGlobalDesignLibrary();

  // Disable 'nav_floating_search' and restrict 'card_featured' to PRO/ENTERPRISE only
  lib = updateGlobalDesignOption(lib, 'nav_floating_search', {
    enabled: false,
    bumpVersionNote: 'Temporarily disabled floating search nav',
  });
  lib = updateGlobalDesignOption(lib, 'card_featured', {
    allowedPlans: ['PRO', 'ENTERPRISE', 'plan_pro', 'plan_vip'],
  });

  const baseConfig = createDefaultStoreDesignConfig({ name: 'Test Store' }, lib);

  // 1. Attempting to newly select a disabled option fails
  const disabledCheck = validateResellerDesignSelection({
    nextConfig: { ...baseConfig, navStyleId: 'nav_floating_search' },
    currentPublishedConfig: baseConfig,
    library: lib,
    resellerPlan: 'PRO',
  });
  assert.equal(disabledCheck.valid, false);
  assert.match(disabledCheck.error || '', /disabled or unpublished/i);

  // 2. If a store was ALREADY using 'nav_floating_search' before it was disabled, it is not broken
  const existingStoreCheck = validateResellerDesignSelection({
    nextConfig: { ...baseConfig, navStyleId: 'nav_floating_search', footerStyleId: 'footer_dark' },
    currentPublishedConfig: { ...baseConfig, navStyleId: 'nav_floating_search' },
    library: lib,
    resellerPlan: 'PRO',
  });
  assert.equal(existingStoreCheck.valid, true);

  // 3. Plan restriction check: FREE plan cannot newly select 'card_featured'
  const freePlanCheck = validateResellerDesignSelection({
    nextConfig: { ...baseConfig, cardStyleId: 'card_featured' },
    currentPublishedConfig: baseConfig,
    library: lib,
    resellerPlan: 'FREE',
  });
  assert.equal(freePlanCheck.valid, false);
  assert.match(freePlanCheck.error || '', /subscription plan/i);

  // 4. PRO plan CAN select 'card_featured'
  const proPlanCheck = validateResellerDesignSelection({
    nextConfig: { ...baseConfig, cardStyleId: 'card_featured' },
    currentPublishedConfig: baseConfig,
    library: lib,
    resellerPlan: 'PRO',
  });
  assert.equal(proPlanCheck.valid, true);
});

test('Sanitization protects against invalid hex colors, script tags, and unsafe URLs', () => {
  assert.equal(sanitizeHexColor('#4f46e5', '#000000'), '#4F46E5');
  assert.equal(sanitizeHexColor('not-a-color', '#123456'), '#123456');

  const dirtyText = '<script>alert("xss")</script>Welcome to KenaX Store';
  assert.equal(sanitizeSafeText(dirtyText, 'Fallback'), 'Welcome to KenaX Store');

  assert.equal(sanitizeSafeUrl('javascript:alert(1)', '#safe'), '#safe');
  assert.equal(sanitizeSafeUrl('https://facebook.com/kenaxbd', ''), 'https://facebook.com/kenaxbd');

  const sanitized = sanitizeStoreDesignConfig({
    navStyleId: 'non_existent_nav',
    colors: {
      paletteId: 'palette_custom',
      primaryColor: 'invalid_hex',
      borderRadiusPx: 999,
    },
    heroConfig: {
      heading: '<script>evil()</script>Eid Mega Sale',
      ctaDestination: 'javascript:void(0)',
    },
  });

  assert.equal(sanitized.navStyleId, 'nav_daraz'); // Falls back to section default
  assert.equal(sanitized.colors.primaryColor, '#4F46E5'); // Falls back to valid hex
  assert.equal(sanitized.colors.borderRadiusPx, 12); // Invalid radius falls back to 12
  assert.equal(sanitized.heroConfig.heading, 'Eid Mega Sale');
  assert.equal(sanitized.heroConfig.ctaDestination, '#catalog-grid');
});

test('Reset to defaults and usage statistics calculation', () => {
  const storeId = 'store_reset_test';
  const rec = getStoreThemeStudioRecord(storeId, { name: 'Reset Demo' });
  saveStoreThemeDraft({
    storeId,
    draftConfig: { ...rec.draft, navStyleId: 'nav_chaldal', footerStyleId: 'footer_newsletter' },
  });

  const afterReset = resetStoreThemeToDefaults({
    storeId,
    storeMeta: { name: 'Reset Demo' },
  });
  assert.equal(afterReset.draft.navStyleId, 'nav_daraz');
  assert.equal(afterReset.draft.footerStyleId, 'footer_multi_column');

  const lib = loadLocalGlobalDesignLibrary();
  const usage = computeDesignOptionUsageStats(lib, [{ id: storeId }]);
  assert.ok(usage['nav_daraz'] >= 1);
});
