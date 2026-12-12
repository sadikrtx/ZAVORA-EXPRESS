import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeCategoryDisplayStyle,
  CATEGORY_DISPLAY_STYLE_OPTIONS,
  resolveProductStockStatusBadge,
  canDeleteCheckoutItem,
} from '../utils/businessRules.ts';

describe('Marketplace Category Display Styles & Product Stock Status Logic', () => {
  it('supports all 4 category display styles (BOX, CIRCLE, TEXT_ONLY, ICON_ONLY) and defaults to BOX', () => {
    assert.equal(CATEGORY_DISPLAY_STYLE_OPTIONS.length, 4);
    assert.deepEqual(
      CATEGORY_DISPLAY_STYLE_OPTIONS.map((o) => o.id),
      ['BOX', 'CIRCLE', 'TEXT_ONLY', 'ICON_ONLY']
    );
    assert.equal(sanitizeCategoryDisplayStyle('CIRCLE'), 'CIRCLE');
    assert.equal(sanitizeCategoryDisplayStyle('text_only'), 'TEXT_ONLY');
    assert.equal(sanitizeCategoryDisplayStyle('ICON_ONLY'), 'ICON_ONLY');
    assert.equal(sanitizeCategoryDisplayStyle('BOX'), 'BOX');
    assert.equal(sanitizeCategoryDisplayStyle('unknown'), 'BOX');
  });

  it('resolves In Stock, Stock Out, and Coming Soon without leaking numeric stock counts', () => {
    const inStockBadgeEn = resolveProductStockStatusBadge(
      { id: 101, inStock: true, stockQuantity: 50 },
      'en',
      {}
    );
    assert.equal(inStockBadgeEn.status, 'IN_STOCK');
    assert.equal(inStockBadgeEn.label, 'In Stock');
    assert.equal(inStockBadgeEn.canPurchase, true);
    assert.equal(inStockBadgeEn.label.includes('50'), false);

    const inStockBadgeBn = resolveProductStockStatusBadge(
      { id: 101, inStock: true, stockQuantity: 50 },
      'bn',
      {}
    );
    assert.equal(inStockBadgeBn.label, 'ইন স্টক');

    const outOfStockBadge = resolveProductStockStatusBadge(
      { id: 102, inStock: false, stockQuantity: 0 },
      'en',
      {}
    );
    assert.equal(outOfStockBadge.status, 'OUT_OF_STOCK');
    assert.equal(outOfStockBadge.label, 'Stock Out');
    assert.equal(outOfStockBadge.canPurchase, false);

    const comingSoonBadge = resolveProductStockStatusBadge(
      { id: 103, inStock: false, stockQuantity: 0, stockStatus: 'COMING_SOON' },
      'bn',
      {}
    );
    assert.equal(comingSoonBadge.status, 'COMING_SOON');
    assert.equal(comingSoonBadge.label, 'কামিং সুন');
    assert.equal(comingSoonBadge.canPurchase, false);
  });

  it('allows deleting checkout items only when more than 1 item exists in the order summary', () => {
    assert.equal(canDeleteCheckoutItem(0), false);
    assert.equal(canDeleteCheckoutItem(1), false);
    assert.equal(canDeleteCheckoutItem(2), true);
    assert.equal(canDeleteCheckoutItem(5), true);
  });
});

import {
  DEFAULT_HEADER_STYLE_CONFIGS,
  sanitizeHeaderStyleLayoutConfig,
  sanitizeGlobalDesignLibrary,
  updateGlobalDesignOption,
} from '../utils/themeDesignStudio.ts';

describe('Store Builder Header Styles & Super Admin Header Layout Customization', () => {
  it('provides 4 distinct default configurations for the 4 Header Styles', () => {
    const styleIds = Object.keys(DEFAULT_HEADER_STYLE_CONFIGS);
    assert.equal(styleIds.length, 4);

    const classic = DEFAULT_HEADER_STYLE_CONFIGS.header_announcement_classic;
    const split = DEFAULT_HEADER_STYLE_CONFIGS.header_split_promo;
    const minimal = DEFAULT_HEADER_STYLE_CONFIGS.header_minimal_utility;
    const dark = DEFAULT_HEADER_STYLE_CONFIGS.header_dark_trust_ribbon;

    assert.equal(classic.announcementMode, 'MOVING');
    assert.equal(classic.showAnnouncementWhatsapp, true);
    assert.equal(classic.desktopLogoPosition, 'LEFT');
    assert.equal(classic.desktopSearchPosition, 'BESIDE_LOGO');

    assert.equal(split.announcementMode, 'STATIC');
    assert.equal(split.desktopLogoPosition, 'CENTER');
    assert.equal(split.desktopSearchPosition, 'BELOW_LOGO');

    assert.equal(minimal.showAnnouncementBar, false);
    assert.equal(minimal.desktopLogoPosition, 'LEFT');
    assert.equal(minimal.mobileSearchPosition, 'BESIDE_LOGO');

    assert.equal(dark.announcementMode, 'MOVING');
    assert.equal(dark.showAnnouncementWhatsapp, true);
    assert.equal(dark.trackOrderPlacement, 'SUB_BAR');
  });

  it('sanitizes and persists custom Super Admin Header Style name and layout configuration', () => {
    const customCfg = sanitizeHeaderStyleLayoutConfig(
      {
        showAnnouncementBar: true,
        announcementMode: 'MOVING',
        showAnnouncementWhatsapp: true,
        announcementText: 'Fast Delivery Across BD',
        desktopLogoPosition: 'CENTER',
        mobileLogoPosition: 'CENTER',
        showSearchBar: true,
        desktopSearchPosition: 'BELOW_LOGO',
        mobileSearchPosition: 'BESIDE_LOGO',
        trackOrderPlacement: 'TOP_BAR_RIGHT',
        showTrackOrder: true,
        showCartIcon: true,
        showWishlistIcon: false,
        showCallIcon: true,
      },
      'header_minimal_utility'
    );

    assert.equal(customCfg.announcementMode, 'MOVING');
    assert.equal(customCfg.showAnnouncementWhatsapp, true);
    assert.equal(customCfg.desktopLogoPosition, 'CENTER');
    assert.equal(customCfg.mobileLogoPosition, 'CENTER');
    assert.equal(customCfg.showSearchBar, true);
    assert.equal(customCfg.desktopSearchPosition, 'BELOW_LOGO');
    assert.equal(customCfg.mobileSearchPosition, 'BESIDE_LOGO');
    assert.equal(customCfg.trackOrderPlacement, 'TOP_BAR_RIGHT');
    assert.equal(customCfg.showWishlistIcon, false);

    const lib = sanitizeGlobalDesignLibrary(null);
    const updatedLib = updateGlobalDesignOption(
      lib,
      'header_minimal_utility',
      {
        name: 'Custom Center Brand Header',
        nameBn: 'কাস্টম সেন্টার ব্র্যান্ড হেডার',
        headerConfig: customCfg,
      },
      'Super Admin'
    );

    const updatedOpt = updatedLib.options.find((o) => o.id === 'header_minimal_utility');
    assert.ok(updatedOpt);
    assert.equal(updatedOpt.name, 'Custom Center Brand Header');
    assert.equal(updatedOpt.nameBn, 'কাস্টম সেন্টার ব্র্যান্ড হেডার');
    assert.equal(updatedOpt.headerConfig?.desktopLogoPosition, 'CENTER');
    assert.equal(updatedOpt.headerConfig?.desktopSearchPosition, 'BELOW_LOGO');
    assert.equal(updatedOpt.headerConfig?.mobileSearchPosition, 'BESIDE_LOGO');
  });
});


