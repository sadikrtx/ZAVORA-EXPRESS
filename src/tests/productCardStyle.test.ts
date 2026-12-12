import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ProductCardStyleId,
  getDefaultProductCardStyleConfig,
  sanitizeProductCardStyleConfig,
  sanitizeStoreDesignConfig,
  createDefaultStoreDesignConfig,
  INITIAL_DESIGN_OPTIONS,
} from '../utils/themeDesignStudio';

test('ProductCardStyle: defaults exist for all 7 styles and match spec', () => {
  const styles: ProductCardStyleId[] = [
    'card_grid',
    'card_list',
    'card_modern',
    'card_overlay',
    'card_minimal',
    'card_bold',
    'card_glass',
  ];

  styles.forEach((id) => {
    const cfg = getDefaultProductCardStyleConfig(id);
    assert.ok(cfg, `Config should exist for ${id}`);
    assert.equal(typeof cfg.showDiscountBadge, 'boolean');
    assert.equal(typeof cfg.showWishlistIcon, 'boolean');
    assert.equal(typeof cfg.showAddToCart, 'boolean');
    assert.ok(['sm', 'md', 'lg', 'xl', '2xl'].includes(cfg.borderRadius));
    assert.ok(['none', 'sm', 'md', 'lg'].includes(cfg.shadowIntensity));
    assert.ok(['1:1', '4:5', '3:4', '16:9'].includes(cfg.imageAspectRatio));
    assert.ok(['rounded', 'square', 'pill'].includes(cfg.buttonStyle));
  });

  // Verify specific defaults
  const gridCfg = getDefaultProductCardStyleConfig('card_grid');
  assert.equal(gridCfg.showBuyNow, true);
  assert.equal(gridCfg.imageAspectRatio, '1:1');

  const listCfg = getDefaultProductCardStyleConfig('card_list');
  assert.equal(listCfg.titleLineLimit, 1);

  const modernCfg = getDefaultProductCardStyleConfig('card_modern');
  assert.equal(modernCfg.borderRadius, '2xl');
  assert.equal(modernCfg.imageAspectRatio, '4:5');

  const overlayCfg = getDefaultProductCardStyleConfig('card_overlay');
  assert.equal(overlayCfg.overlayGradient, 'dark');
  assert.equal(overlayCfg.imageAspectRatio, '3:4');

  const minimalCfg = getDefaultProductCardStyleConfig('card_minimal');
  assert.equal(minimalCfg.buttonStyle, 'square');
  assert.equal(minimalCfg.shadowIntensity, 'none');

  const boldCfg = getDefaultProductCardStyleConfig('card_bold');
  assert.equal(boldCfg.showBuyNow, true);
  assert.equal(boldCfg.showRating, true);

  const glassCfg = getDefaultProductCardStyleConfig('card_glass');
  assert.equal(glassCfg.buttonStyle, 'pill');
  assert.equal(glassCfg.borderRadius, 'xl');
});

test('ProductCardStyle: sanitizeProductCardStyleConfig protects against corrupt or invalid values', () => {
  const corrupted = {
    showDiscountBadge: 'yes', // should fallback to boolean
    borderRadius: 'giant', // invalid
    shadowIntensity: 'ultra', // invalid
    imageAspectRatio: '99:1', // invalid
    buttonStyle: 'circle', // invalid
    cardSpacing: 'ultra_wide', // invalid
    titleLineLimit: 10, // invalid
    overlayGradient: 'neon', // invalid
  };

  const sanitized = sanitizeProductCardStyleConfig(corrupted, 'card_modern');
  assert.equal(sanitized.showDiscountBadge, true);
  assert.equal(sanitized.borderRadius, '2xl');
  assert.equal(sanitized.shadowIntensity, 'md');
  assert.equal(sanitized.imageAspectRatio, '4:5');
  assert.equal(sanitized.buttonStyle, 'rounded');
  assert.equal(sanitized.cardSpacing, 'spacious');
  assert.equal(sanitized.titleLineLimit, 2);
  assert.equal(sanitized.overlayGradient, 'subtle');
});

test('ProductCardStyle: options list contains all 7 card styles', () => {
  const cardOptions = INITIAL_DESIGN_OPTIONS.filter((o) => o.section === 'card');
  const cardIds = cardOptions.map((o) => o.id);

  assert.ok(cardIds.includes('card_grid'), 'Includes Grid Card');
  assert.ok(cardIds.includes('card_list'), 'Includes List Card');
  assert.ok(cardIds.includes('card_modern'), 'Includes Modern Card');
  assert.ok(cardIds.includes('card_overlay'), 'Includes Overlay Card');
  assert.ok(cardIds.includes('card_minimal'), 'Includes Minimal Card');
  assert.ok(cardIds.includes('card_bold'), 'Includes Bold Card');
  assert.ok(cardIds.includes('card_glass'), 'Includes Glass Card');
});

test('ProductCardStyle: sanitizeStoreDesignConfig retains valid cardConfig', () => {
  const input = {
    cardStyleId: 'card_glass',
    cardConfig: {
      showDiscountBadge: false,
      showRating: true,
      buttonStyle: 'pill',
      borderRadius: 'lg',
    },
  };

  const result = sanitizeStoreDesignConfig(input);
  assert.equal(result.cardStyleId, 'card_glass');
  assert.ok(result.cardConfig);
  assert.equal(result.cardConfig.showDiscountBadge, false);
  assert.equal(result.cardConfig.showRating, true);
  assert.equal(result.cardConfig.buttonStyle, 'pill');
  assert.equal(result.cardConfig.borderRadius, 'lg');
});
