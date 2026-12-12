import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  getMasterTemplates,
  getAuthorizedTemplatesForReseller,
  createMasterTemplate,
  duplicateMasterTemplate,
  importMasterTemplateJson,
  updateMasterTemplate,
  toggleMasterTemplatePublish,
  restoreMasterTemplateVersion,
  getResellerStoreTheme,
  applyTemplateToResellerStore,
  saveResellerDraftTheme,
  publishResellerStoreTheme,
  restoreResellerThemeVersion,
  sanitizeCustomCss,
  resetTemplateEngineStateForTests,
} from './themeTemplates';

describe('KenaX Landing Page Template Studio & Reseller Store Customization Engine', () => {
  beforeEach(() => {
    resetTemplateEngineStateForTests();
  });

  it('1. provides 8 distinct built-in landing page templates with unique layout architectures', () => {
    const templates = getMasterTemplates();
    assert.equal(templates.length, 8);

    const expectedIds = [
      'tmpl_minimal',
      'tmpl_premium',
      'tmpl_fashion',
      'tmpl_modern',
      'tmpl_trendy',
      'tmpl_deals',
      'tmpl_catalog',
      'tmpl_campaign',
    ];
    assert.deepEqual(
      templates.map((t) => t.id),
      expectedIds
    );

    const architectures = new Set(templates.map((t) => t.layoutArchitecture));
    assert.equal(architectures.size, 8, 'Every template must have a genuinely distinct layoutArchitecture');
  });

  it('2. allows Super Admin to create, duplicate, and import templates independently', () => {
    const created = createMasterTemplate({
      name: 'Dhaka Heritage Artisan',
      nameBn: 'ঢাকা হেরিটেজ আর্টিজান',
      slug: 'dhaka-heritage-artisan',
      primaryCategory: 'Premium',
      layoutArchitecture: 'premium',
      status: 'DRAFT',
    });
    assert.equal(created.ok, true);
    assert.ok(created.template);
    assert.equal(created.template.status, 'DRAFT');

    const duplicated = duplicateMasterTemplate(
      'tmpl_fashion',
      'Festive Eid Runway',
      'festive-eid-runway'
    );
    assert.equal(duplicated.ok, true);
    assert.equal(duplicated.template?.layoutArchitecture, 'fashion');

    const tmplFashion = getMasterTemplates().find((t) => t.id === 'tmpl_fashion')!;
    const exportedJsonStr = JSON.stringify(tmplFashion);
    const importedFromDeviceOrDrive = importMasterTemplateJson(exportedJsonStr);
    assert.equal(importedFromDeviceOrDrive.ok, true);
    assert.equal(importedFromDeviceOrDrive.template?.layoutArchitecture, 'fashion');
    assert.equal(importedFromDeviceOrDrive.template?.name, 'Fashion & Clothing Store');
    assert.equal(getMasterTemplates().length, 11);
  });

  it('3. filters reseller template gallery to only PUBLISHED and plan-authorized templates', () => {
    // Unpublish tmpl_campaign
    toggleMasterTemplatePublish('tmpl_campaign', false);

    // Create a draft template
    createMasterTemplate({
      name: 'Draft Only Store',
      slug: 'draft-only-store',
      status: 'DRAFT',
    });

    const proAuthorized = getAuthorizedTemplatesForReseller('PRO');
    assert.equal(
      proAuthorized.some((t) => t.id === 'tmpl_campaign'),
      false,
      'Unpublished template must not appear for resellers'
    );
    assert.equal(
      proAuthorized.some((t) => t.slug === 'draft-only-store'),
      false,
      'Draft template must not appear for resellers'
    );

    // FREE tier check on isPlanEligible
    const freeAuthorized = getAuthorizedTemplatesForReseller('FREE');
    const premiumEntry = freeAuthorized.find((t) => t.id === 'tmpl_premium');
    assert.equal(
      premiumEntry?.isPlanEligible,
      false,
      'Premium template restricted to PRO/ENTERPRISE must be marked ineligible for FREE plan'
    );
  });

  it('4. enforces Super Admin customization permissions when a reseller edits their template', () => {
    // Super Admin locks Brand Colors and Hero Content on tmpl_minimal
    updateMasterTemplate('tmpl_minimal', {
      customizationPermissions: {
        allowLogoEdit: true,
        allowStoreNameEdit: true,
        allowBrandColorsEdit: false, // LOCKED
        allowTypographyEdit: true,
        allowHeaderLayoutEdit: true,
        allowHeroContentEdit: false, // LOCKED
        allowHomepageSectionsEdit: true,
        allowSectionReorder: true,
        allowProductCardStyleEdit: true,
        allowFooterLayoutEdit: true,
        allowCustomCssEdit: false,
      },
    });

    const storeId = 'store_alpha';
    const initial = getResellerStoreTheme(storeId, 'PRO', 'Alpha Store');
    const masterPrimaryColor = initial.activeConfig.colors.primary;
    const masterHeroHeadline = initial.activeConfig.hero.headline;

    // Reseller attempts to modify locked Brand Color and Hero Headline alongside allowed Store Name
    const modifiedAttempt = JSON.parse(JSON.stringify(initial.draftConfig));
    modifiedAttempt.branding.storeName = 'Alpha Permitted Name';
    modifiedAttempt.colors.primary = '#FF00FF'; // Locked!
    modifiedAttempt.hero.headline = 'Unauthorized Headline Change'; // Locked!

    saveResellerDraftTheme(storeId, modifiedAttempt);
    const saved = getResellerStoreTheme(storeId, 'PRO', 'Alpha Store');
    assert.equal(saved.draftConfig.branding.storeName, 'Alpha Permitted Name');
    assert.equal(
      saved.draftConfig.colors.primary,
      masterPrimaryColor,
      'Locked brand color must remain at master default'
    );
    assert.equal(
      saved.draftConfig.hero.headline,
      masterHeroHeadline,
      'Locked hero headline must remain at master default'
    );
  });

  it('5. preserves per-template customizations when a reseller switches templates and switches back', () => {
    const storeId = 'store_switcher';
    applyTemplateToResellerStore(storeId, 'tmpl_minimal', 'PRO');

    const minimalDraft = JSON.parse(
      JSON.stringify(getResellerStoreTheme(storeId).draftConfig)
    );
    minimalDraft.hero.headline = 'Custom Minimal Headline';
    saveResellerDraftTheme(storeId, minimalDraft);
    publishResellerStoreTheme(storeId, minimalDraft);

    // Switch to tmpl_fashion and customize it
    applyTemplateToResellerStore(storeId, 'tmpl_fashion', 'PRO');
    const fashionDraft = JSON.parse(
      JSON.stringify(getResellerStoreTheme(storeId).draftConfig)
    );
    fashionDraft.hero.headline = 'Custom Fashion Lookbook Headline';
    saveResellerDraftTheme(storeId, fashionDraft);

    // Switch back to tmpl_minimal -> should restore 'Custom Minimal Headline'!
    const restoredMinimal = applyTemplateToResellerStore(storeId, 'tmpl_minimal', 'PRO');
    assert.equal(restoredMinimal.ok, true);
    assert.equal(restoredMinimal.newConfig?.hero.headline, 'Custom Minimal Headline');
  });

  it('6. isolates tenant customizations between Reseller A and Reseller B and protects them from master updates', () => {
    applyTemplateToResellerStore('store_a', 'tmpl_deals', 'PRO');
    applyTemplateToResellerStore('store_b', 'tmpl_deals', 'PRO');

    const draftA = JSON.parse(JSON.stringify(getResellerStoreTheme('store_a').draftConfig));
    draftA.hero.headline = 'Store A Exclusive Mega Deal';
    saveResellerDraftTheme('store_a', draftA);
    publishResellerStoreTheme('store_a', draftA);

    // Store B must not have Store A's headline
    const themeB = getResellerStoreTheme('store_b');
    assert.notEqual(themeB.activeConfig.hero.headline, 'Store A Exclusive Mega Deal');

    // Super Admin updates master template tmpl_deals -> Store A's published customization must not be overwritten
    const masterDeals = getMasterTemplates().find((t) => t.id === 'tmpl_deals')!;
    const updatedMasterCust = JSON.parse(JSON.stringify(masterDeals.defaultSettings));
    updatedMasterCust.hero.headline = 'New Master Default Headline v2';
    updateMasterTemplate('tmpl_deals', {
      version: '2.0.0',
      defaultSettings: updatedMasterCust,
    });

    const themeAAfterMasterUpdate = getResellerStoreTheme('store_a');
    assert.equal(
      themeAAfterMasterUpdate.activeConfig.hero.headline,
      'Store A Exclusive Mega Deal',
      'Master template update must not overwrite active reseller store customization'
    );
  });

  it('7. supports version history rollback for both Super Admin and Reseller', () => {
    // Super Admin updates tmpl_catalog to v1.2.0 and then rolls back to initial version
    const origCatalog = getMasterTemplates().find((t) => t.id === 'tmpl_catalog')!;
    const origVersion = origCatalog.version;
    const origPrimary = origCatalog.defaultSettings.colors.primary;

    const nextCust = JSON.parse(JSON.stringify(origCatalog.defaultSettings));
    nextCust.colors.primary = '#123456';
    updateMasterTemplate('tmpl_catalog', {
      version: '1.9.0',
      defaultSettings: nextCust,
    });
    assert.equal(
      getMasterTemplates().find((t) => t.id === 'tmpl_catalog')?.defaultSettings.colors.primary,
      '#123456'
    );

    const rolledBack = restoreMasterTemplateVersion('tmpl_catalog', origVersion);
    assert.equal(rolledBack.ok, true);
    assert.equal(rolledBack.template?.defaultSettings.colors.primary, origPrimary);

    // Reseller publishes v1, then v2, then rolls back to v1
    const storeId = 'store_rollback';
    const d1 = JSON.parse(JSON.stringify(getResellerStoreTheme(storeId).draftConfig));
    d1.hero.headline = 'Snapshot One Headline';
    publishResellerStoreTheme(storeId, d1, 'First snapshot');
    const v1Label = getResellerStoreTheme(storeId).versionHistory[0].version;

    const d2 = JSON.parse(JSON.stringify(getResellerStoreTheme(storeId).draftConfig));
    d2.hero.headline = 'Snapshot Two Headline';
    publishResellerStoreTheme(storeId, d2, 'Second snapshot');

    const restoredTenant = restoreResellerThemeVersion(storeId, v1Label);
    assert.equal(restoredTenant.ok, true);
    assert.equal(restoredTenant.config?.hero.headline, 'Snapshot One Headline');
  });

  it('8. sanitizes custom CSS to prevent script injection', () => {
    const dirty = `.hero { color: red; background: url(javascript:alert(1)); } <script>evil()</script> @import "http://evil.com";`;
    const clean = sanitizeCustomCss(dirty);
    assert.equal(clean.includes('javascript:'), false);
    assert.equal(clean.includes('<script'), false);
    assert.equal(clean.includes('@import'), false);
    assert.equal(clean.includes('.hero { color: red;'), true);
  });
});
