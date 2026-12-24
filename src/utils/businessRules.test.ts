import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveFeatureEntitlement,
  canAutoPublishResellerProductToMarketplace,
  canAddMarketplaceProductToStore,
  enforceProductOwnershipIntegrity,
  detectPotentialDuplicate,
  isValidOrderStatusTransition,
  calculateOrderFinancials,
  formatBdt,
  resolveStaffPermissions,
  validateStaffAccountMutation,
  validateAdminOrderMutation,
  computePlatformOrderMetrics,
  computeResellerSalesLeaderboard,
  validateResellerStockAdjustment,
  evaluateCustomerFraudRisk,
  validateCourierShipmentRequest,
  validateLandingPagePayload,
  FORBIDDEN_CUSTOMER_PAYLOAD_KEYS,
  isProductEligibleForCustomerMarketplace,
  sanitizeProductForCustomerMarketplace,
  containsBlockedContactInfo,
  computeResellerProfit,
  sanitizeSafeHttpUrl,
  parseResellerCatalogGallery,
  deduplicateCatalogItems,
  formatTimeAgoBn,
  sanitizeResellerHomeConfig,
  routeUnifiedCustomerCheckoutToResellerSuborders,
  sanitizeCustomerOrderView,
  calculateServiceOrderPricing,
  validateServiceOrderSubmission,
  computeServicesHubMetrics,
  formatResellerWhatsAppUrl,
  formatResellerTelUrl,
  calculateOrderCheckoutSummary,
  validateCheckoutSubmission,
  parseGoogleDriveImageUrl,
  detectAndSanitizeVideoSource,
  buildCategoryHierarchy,
  validateResellerProductInput,
  validateCategoryRequestInput,
  type FeatureRegistryItem,
  normalizeGlobalVariantsCatalog,
  DEFAULT_GLOBAL_PRODUCT_VARIANTS,
  validateVariantRequestInput,
  reviewVariantRequest,
  applyApprovedVariantRequestToCatalog,
  parseDirectStockQuantityInput,
  computeProductPerformanceMetrics,
  calculatePurchaseOrderTotals,
  computeDealerFinancialSummary,
  validateProductReceivingAction,
  calculateDealerRunningLedger,
  computeDealerOverviewStatistics,
  validateDealerCreationInput,
  calculateSupplierOrderTotals,
  computeSupplierOverviewStatistics,
  validateSupplierCreationInput,
  PARTNER_MANAGEMENT_SUBTABS,
  isPartnerManagementSubTab,
  getResellerSidebarSectionItems,
  isResellerSidebarSubItemActive,
  isResellerSidebarSectionActive,
  generateDetailedCourierPerformanceReport,
  getCourierCircleArc,
  INVOICE_FORMAT_OPTIONS,
  formatInvoiceReference,
  validateResellerLinkSellingPrice,
  resolveEffectiveResellPermission,
  deriveCityZoneFromDistrict,
  validateCustomerCouponCode,
  computeOrderCustomerReport,
  normalizeOrderStatusKey,
  getAllowedNextStatuses,
  validateOrderStatusTransition,
  resolveOrderPermissionsAndSource,
  computePartialOrderSettlement,
  computeOrderReportRows,
  computeSalesDashboardSummary,
  verifyCustomerOrderLookupMatch,
  findDuplicateActiveOrdersByPhone,
  DEFAULT_PASSIVE_INCOME_CHART,
  lookupPassiveIncomeCommission,
  sanitizePassiveIncomeChart,
  getReferralActivationProgress,
  countDeliveredOrdersForReferral,
  isSelfReferralSignalMatch,
  isOwnOrderForUpline,
  resolveUplineChainForUser,
  buildFourLevelTeamTree,
} from './businessRules.ts';

test('Feature entitlement deterministic precedence: global kill-switch -> store override -> user override -> role -> plan', () => {
  const feature: FeatureRegistryItem = {
    key: 'custom_domain',
    globalEnabled: true,
    allowedPlans: ['plan_pro', 'plan_vip'],
    allowedRoles: ['SUPER_ADMIN', 'RESELLER'],
    userOverrides: {
      usr_starter_granted: true,
      usr_pro_revoked: false,
    },
    storeOverrides: {
      '99': false,
    },
  };

  assert.equal(
    resolveFeatureEntitlement(feature, {
      uid: 'usr_1',
      role: 'RESELLER',
      planId: 'plan_pro',
      accountStatus: 'APPROVED',
    }),
    true
  );

  // Store-level override revokes even on Pro plan
  assert.equal(
    resolveFeatureEntitlement(feature, {
      uid: 'usr_1',
      role: 'RESELLER',
      planId: 'plan_pro',
      accountStatus: 'APPROVED',
      storeId: 99,
    }),
    false
  );

  // User override grants Starter user access
  assert.equal(
    resolveFeatureEntitlement(feature, {
      uid: 'usr_starter_granted',
      role: 'RESELLER',
      planId: 'plan_starter',
      accountStatus: 'APPROVED',
    }),
    true
  );

  // Global kill-switch overrides everything
  const globallyDisabled: FeatureRegistryItem = { ...feature, globalEnabled: false };
  assert.equal(
    resolveFeatureEntitlement(globallyDisabled, {
      uid: 'usr_starter_granted',
      role: 'SUPER_ADMIN',
      planId: 'plan_vip',
      accountStatus: 'APPROVED',
    }),
    false
  );
});

test('Product isolation: TYPE A reseller-owned products never auto-publish to marketplace', () => {
  assert.equal(canAutoPublishResellerProductToMarketplace('RESELLER_OWNED'), false);
});

test('Marketplace permission enforcement blocks unauthorized product import and allows approved', () => {
  const denied = canAddMarketplaceProductToStore({
    resellerUid: 'usr_1',
    resellerAccountStatus: 'APPROVED',
    resellerPlanId: 'plan_pro',
    currentImportedCount: 2,
    maxImportedProducts: 50,
    productPublicationStatus: 'ACTIVE',
    productEligiblePlans: ['plan_starter', 'plan_pro', 'plan_vip'],
    permissionStatus: 'REQUEST_PENDING',
    permissionResellerUid: 'usr_1',
    brandApprovalPolicy: 'MANUAL_ADMIN_APPROVAL',
  });
  assert.equal(denied.allowed, false);
  assert.equal(denied.reasonCode, 'PERMISSION_NOT_APPROVED');

  const allowed = canAddMarketplaceProductToStore({
    resellerUid: 'usr_1',
    resellerAccountStatus: 'APPROVED',
    resellerPlanId: 'plan_pro',
    currentImportedCount: 2,
    maxImportedProducts: 50,
    productPublicationStatus: 'ACTIVE',
    productEligiblePlans: ['plan_starter', 'plan_pro', 'plan_vip'],
    permissionStatus: 'APPROVED',
    permissionResellerUid: 'usr_1',
    brandApprovalPolicy: 'MANUAL_ADMIN_APPROVAL',
  });
  assert.equal(allowed.allowed, true);
});

test('Ownership integrity blocks altering source brand or undercutting minimum reseller price on imported items', () => {
  const existingImported = {
    ownershipType: 'MARKETPLACE_IMPORTED' as const,
    originalBrandName: 'KenaX BD Official',
    marketplaceProductId: 101,
    privatePurchaseCostBdt: 1800,
  };

  const rebrandAttempt = enforceProductOwnershipIntegrity(
    existingImported,
    { brandName: 'My Fake Brand' },
    2200
  );
  assert.equal(rebrandAttempt.valid, false);
  assert.equal(rebrandAttempt.error, 'CANNOT_REBRAND_IMPORTED_PRODUCT');

  const undercutAttempt = enforceProductOwnershipIntegrity(
    existingImported,
    { sellingPriceBdt: 1950 },
    2200
  );
  assert.equal(undercutAttempt.valid, false);
  assert.equal(undercutAttempt.error, 'PRICE_BELOW_MINIMUM_PERMITTED');
});

test('Duplicate detection catches matching SKU or normalized title + brand', () => {
  const catalog = [
    { title: 'KenaX Heritage Jamdani Saree', sku: 'KNX-JAM-01', brandName: 'KenaX BD Official' },
  ];

  const dupBySku = detectPotentialDuplicate(
    { title: 'Different Name', sku: 'knx-jam-01', brandName: 'Another Brand' },
    catalog
  );
  assert.equal(dupBySku.isDuplicate, true);
});

test('Order state transitions and multi-source fulfillment + profit calculations', () => {
  assert.equal(isValidOrderStatusTransition('PLACED', 'CONFIRMED'), true);
  assert.equal(isValidOrderStatusTransition('DELIVERED', 'CANCELLED'), false);

  const calc = calculateOrderFinancials({
    items: [
      {
        productId: 1,
        title: 'Handloom Cotton Panjabi',
        sku: 'OWN-PNJ-01',
        ownershipType: 'RESELLER_OWNED',
        sourceBrand: 'Dhaka Style Studio',
        quantity: 1,
        unitSellingPriceBdt: 2500,
        unitCostBdt: 1400,
      },
      {
        productId: 2,
        title: 'KenaX Executive Leather Bag',
        sku: 'KNX-BAG-02',
        ownershipType: 'MARKETPLACE_IMPORTED',
        sourceBrand: 'KenaX BD Official',
        quantity: 1,
        unitSellingPriceBdt: 4500,
        unitCostBdt: 3300,
      },
    ],
    cityZone: 'INSIDE_DHAKA',
    deliveryInsideDhakaBdt: 70,
    deliveryOutsideDhakaBdt: 130,
    freeDeliveryMinBdt: 5000,
    discountBdt: 0,
    commissionRatePercent: 5,
  });

  assert.equal(calc.subtotalBdt, 7000);
  assert.equal(calc.shippingChargeBdt, 0);
  assert.equal(calc.totalAmountBdt, 7000);
  assert.equal(calc.platformCommissionBdt, 350);
  assert.equal(calc.totalResellerProfitBdt, 1950);
  assert.equal(calc.fulfillmentRecords.length, 2);
});

test('Staff RBAC permissions, Owner protection, and anti-self-escalation rules', () => {
  // Read-only auditor only gets 'view' by default, plus custom grants
  const auditorPerms = resolveStaffPermissions('READ_ONLY_AUDITOR', '["export"]');
  assert.deepEqual(auditorPerms.sort(), ['export', 'view']);

  // Owner account cannot be demoted or suspended even by another SUPER_ADMIN
  const demoteOwnerAttempt = validateStaffAccountMutation({
    actorUid: 'usr_super_admin',
    actorEmail: 'sadikrtx3060@gmail.com',
    actorRole: 'SUPER_ADMIN',
    targetUid: 'usr_super_admin',
    targetEmail: 'sadikrtx3060@gmail.com',
    targetCurrentRole: 'SUPER_ADMIN',
    nextRole: 'MANAGER',
  });
  assert.equal(demoteOwnerAttempt.allowed, false);
  assert.equal(demoteOwnerAttempt.errorCode, 'OWNER_DEMOTION_FORBIDDEN');

  const suspendOwnerAttempt = validateStaffAccountMutation({
    actorUid: 'usr_super_admin',
    actorEmail: 'sadikrtx3060@gmail.com',
    actorRole: 'SUPER_ADMIN',
    targetUid: 'usr_super_admin',
    targetEmail: 'sadikrtx3060@gmail.com',
    targetCurrentRole: 'SUPER_ADMIN',
    nextAccountStatus: 'SUSPENDED',
  });
  assert.equal(suspendOwnerAttempt.allowed, false);
  assert.equal(suspendOwnerAttempt.errorCode, 'OWNER_SUSPENSION_FORBIDDEN');

  // Non-owner staff cannot escalate their own role
  const selfEscalationAttempt = validateStaffAccountMutation({
    actorUid: 'usr_staff_mgr',
    actorEmail: 'manager@kenaxhub.bd',
    actorRole: 'MANAGER',
    actorCustomPermissions: ['manage_users_permissions'],
    targetUid: 'usr_staff_mgr',
    targetEmail: 'manager@kenaxhub.bd',
    targetCurrentRole: 'MANAGER',
    nextRole: 'ADMINISTRATOR',
  });
  assert.equal(selfEscalationAttempt.allowed, false);
  assert.equal(selfEscalationAttempt.errorCode, 'SELF_ROLE_ESCALATION_FORBIDDEN');
});

test('Admin RBAC Feature Tree resolves 26 serial modules, role templates, user overrides, tab access, and backend perms', async () => {
  const rules = await import('./businessRules');

  // Verify EMPLOYEE role exists and is recognized as a staff role
  assert.equal(rules.isStaffRole('EMPLOYEE'), true);
  assert.equal(rules.STAFF_ROLES.includes('EMPLOYEE'), true);

  // Verify exact 1-to-1 Super Admin Sidebar 26-module serial order
  const moduleIds = rules.ADMIN_RBAC_MODULES.map((m) => m.id);
  assert.deepEqual(moduleIds, [
    'overview',
    'user_management',
    'analytics_reports',
    'order_management',
    'seller_reseller_management',
    'reseller_performance',
    'stores',
    'product_management',
    'marketplace_catalog',
    'integrations_sync',
    'permission_requests',
    'payment_management',
    'commission_plans',
    'refunds_disputes',
    'services_hub',
    'landing_page_templates',
    'store_villa',
    'published_themes_rules',
    'track_order_permissions',
    'custom_domain_requests',
    'staff_rbac',
    'security_audit_logs',
    'system_health_engine',
    'tutorials_hub',
    'marketplace_footer_cms',
    'settings_security',
  ]);

  // Every module has explicit page and action features
  const orderMod = rules.ADMIN_RBAC_MODULES.find((m) => m.id === 'order_management');
  assert.ok(orderMod?.features.some((f) => f.kind === 'page'));
  assert.ok(orderMod?.features.some((f) => f.kind === 'action'));

  // Super Admin always gets every feature ID
  const superAdminFeats = rules.resolveStaffFeaturePermissions('SUPER_ADMIN');
  assert.equal(superAdminFeats.length, rules.ALL_ADMIN_FEATURE_IDS.length);

  // Role template overrides apply cleanly when no per-user override exists
  const customRoleTemplates = {
    MODERATOR: ['overview.access', 'product_management.access', 'product_management.action_approve_publish'],
  };
  const modFeats = rules.resolveStaffFeaturePermissions('MODERATOR', customRoleTemplates);
  assert.deepEqual(modFeats, [
    'overview.access',
    'product_management.access',
    'product_management.action_approve_publish',
  ]);
  assert.equal(rules.hasAdminTabAccess('MODERATOR', 'PRODUCTS', modFeats), true);
  assert.equal(rules.hasAdminTabAccess('MODERATOR', 'USER_MANAGEMENT', modFeats), false);

  // Per-user override supersedes role template (and null falls back to role template)
  const customUserFeats = rules.resolveStaffFeaturePermissions('MODERATOR', customRoleTemplates, [
    'user_management.access',
    'user_management.action_block_disable',
  ]);
  assert.deepEqual(customUserFeats, [
    'user_management.access',
    'user_management.action_block_disable',
  ]);
  assert.equal(rules.hasAdminTabAccess('MODERATOR', 'USER_MANAGEMENT', customUserFeats), true);
  assert.deepEqual(rules.resolveStaffFeaturePermissions('MODERATOR', customRoleTemplates, null), modFeats);

  // Derived AdminPermissionKey[] maps UI feature selections to server permission keys
  const derived = rules.deriveAdminPermissionsFromFeatures([
    'overview.access',
    'order_management.override_action',
    'user_management.action_block_disable',
  ]);
  assert.equal(derived.includes('view'), true);
  assert.equal(derived.includes('manage_orders'), true);
  assert.equal(derived.includes('suspend'), true);

  // Mobile number normalization works cleanly
  assert.equal(rules.normalizeStaffPhone(' 017-1234 5678 '), '01712345678');
});

test('CRITICAL ORDER PERMISSION RULE: Read-only monitoring mode blocks order mutations even for Super Admin', () => {
  // Default READ_ONLY mode blocks Super Admin from accidentally mutating an order
  const blockedInReadOnly = validateAdminOrderMutation({
    actorRole: 'SUPER_ADMIN',
    workflowMode: 'READ_ONLY',
    mutationType: 'CHANGE_STATUS',
    auditReason: 'Routine inspection',
  });
  assert.equal(blockedInReadOnly.allowed, false);
  assert.equal(blockedInReadOnly.errorCode, 'READ_ONLY_MONITORING_ENFORCED');

  // Read-only auditor blocked even in PRIVILEGED_OVERRIDE mode
  const auditorBlocked = validateAdminOrderMutation({
    actorRole: 'READ_ONLY_AUDITOR',
    workflowMode: 'PRIVILEGED_OVERRIDE',
    mutationType: 'CHANGE_STATUS',
    auditReason: 'Trying to override status',
  });
  assert.equal(auditorBlocked.allowed, false);
  assert.equal(auditorBlocked.errorCode, 'MISSING_ORDER_MUTATION_PERMISSION');

  // Authorized Super Admin in PRIVILEGED_OVERRIDE mode with valid audit reason succeeds
  const authorizedOverride = validateAdminOrderMutation({
    actorRole: 'SUPER_ADMIN',
    workflowMode: 'PRIVILEGED_OVERRIDE',
    mutationType: 'CHANGE_STATUS',
    auditReason: 'Courier confirmed delivery receipt via manifest #BD-902',
  });
  assert.equal(authorizedOverride.allowed, true);
});

test('Order metrics and Reseller Sales Leaderboard never count pending or cancelled orders as completed sales', () => {
  const sampleOrders = [
    {
      id: 1,
      orderNumber: 'KXH-1',
      resellerUid: 'usr_r1',
      storeId: 1,
      totalAmountBdt: 10000,
      totalResellerProfitBdt: 2500,
      platformCommissionBdt: 300,
      refundAmountBdt: 500,
      orderStatus: 'DELIVERED',
      paymentStatus: 'PAID',
      isTestOrder: false,
    },
    {
      id: 2,
      orderNumber: 'KXH-2',
      resellerUid: 'usr_r1',
      storeId: 1,
      totalAmountBdt: 8000,
      totalResellerProfitBdt: 2000,
      platformCommissionBdt: 240,
      orderStatus: 'PROCESSING', // Pending/Processing: MUST NOT count as completed sales
      paymentStatus: 'PENDING',
      isTestOrder: false,
    },
    {
      id: 3,
      orderNumber: 'KXH-3',
      resellerUid: 'usr_r1',
      storeId: 1,
      totalAmountBdt: 50000,
      totalResellerProfitBdt: 12000,
      platformCommissionBdt: 1500,
      orderStatus: 'CANCELLED', // Cancelled: MUST NOT count as completed sales
      paymentStatus: 'FAILED',
      isTestOrder: false,
    },
    {
      id: 4,
      orderNumber: 'KXH-TEST',
      resellerUid: 'usr_r1',
      storeId: 1,
      totalAmountBdt: 999999,
      totalResellerProfitBdt: 100000,
      platformCommissionBdt: 10000,
      orderStatus: 'DELIVERED',
      paymentStatus: 'PAID',
      isTestOrder: true, // Test order: MUST BE EXCLUDED
    },
  ];

  const metrics = computePlatformOrderMetrics(sampleOrders);
  assert.equal(metrics.totalOrders, 3); // Test order excluded
  assert.equal(metrics.deliveredOrders, 1);
  assert.equal(metrics.processingOrders, 1);
  assert.equal(metrics.cancelledOrders, 1);
  assert.equal(metrics.completedSalesBdt, 10000); // Only DELIVERED non-test order
  assert.equal(metrics.netCompletedSalesBdt, 9500); // 10000 - 500 refund

  const leaderboard = computeResellerSalesLeaderboard({
    resellers: [
      {
        uid: 'usr_r1',
        fullName: 'Tariqul Islam',
        email: 'reseller@kenaxhub.bd',
        accountStatus: 'APPROVED',
        planId: 'plan_pro',
      },
    ],
    stores: [{ id: 1, ownerUid: 'usr_r1', name: 'Dhaka Style Studio', slug: 'dhaka-style-studio' }],
    orders: sampleOrders,
    sortBy: 'completedSalesBdt',
  });

  assert.equal(leaderboard[0].completedOrders, 1);
  assert.equal(leaderboard[0].cancelledOrders, 1);
  assert.equal(leaderboard[0].completedSalesBdt, 10000);
  assert.equal(leaderboard[0].netSalesBdt, 9500);
  assert.equal(leaderboard[0].completionRatePercent, 33);
});

test('Bilingual BDT currency formatting renders Bengali numerals in bn mode', () => {
  assert.equal(formatBdt(2490, 'en'), '৳2,490');
  assert.equal(formatBdt(2490, 'bn'), '৳২,৪৯০');
});

test('Stock Management: Reseller can adjust own product stock but cannot invent stock for marketplace-sourced products', () => {
  const ownStockOk = validateResellerStockAdjustment({
    ownershipType: 'RESELLER_OWNED',
    currentStock: 10,
    requestedStock: 4,
    reason: 'Physical shelf count adjustment',
  });
  assert.equal(ownStockOk.valid, true);
  assert.equal(ownStockOk.stockStatus, 'LOW_STOCK');

  const sourceStockBlocked = validateResellerStockAdjustment({
    ownershipType: 'MARKETPLACE_IMPORTED',
    currentStock: 12,
    requestedStock: 100,
    reason: 'Trying to invent stock',
  });
  assert.equal(sourceStockBlocked.valid, false);
  assert.equal(sourceStockBlocked.errorCode, 'CANNOT_INVENT_SOURCE_CONTROLLED_STOCK');
});

test('Fraud Checker & Courier Integration: Locked by default and never fabricate fake risk scores or tracking numbers', () => {
  const lockedFraud = evaluateCustomerFraudRisk({
    entitlementEnabled: false,
    customerPhone: '01712889900',
    historicalOrders: [],
  });
  assert.equal(lockedFraud.allowed, false);
  assert.equal(lockedFraud.status, 'LOCKED_BY_SUPER_ADMIN');

  const unlockedFraud = evaluateCustomerFraudRisk({
    entitlementEnabled: true,
    customerPhone: '01712889900',
    historicalOrders: [
      { customerPhone: '01712-889900', orderStatus: 'DELIVERED', totalAmountBdt: 2800 },
      { customerPhone: '01712889900', orderStatus: 'DELIVERED', totalAmountBdt: 3500 },
      { customerPhone: '01712889900', orderStatus: 'CANCELLED', totalAmountBdt: 1200 },
    ],
  });
  assert.equal(unlockedFraud.allowed, true);
  assert.equal(unlockedFraud.status, 'HISTORICAL_RECORD_VERIFIED');
  assert.equal(unlockedFraud.deliveredCount, 2);
  assert.equal(unlockedFraud.cancelledCount, 1);
  assert.equal(unlockedFraud.deliveryCompletionRatio, 67);

  const lockedCourier = validateCourierShipmentRequest({
    entitlementEnabled: false,
    providerName: 'Steadfast Courier',
    hasValidApiCredentials: false,
  });
  assert.equal(lockedCourier.booked, false);
  assert.equal(lockedCourier.errorCode, 'FEATURE_LOCKED_BY_SUPER_ADMIN');

  const unconfiguredCourier = validateCourierShipmentRequest({
    entitlementEnabled: true,
    providerName: 'Steadfast Courier',
    hasValidApiCredentials: false,
  });
  assert.equal(unconfiguredCourier.booked, false);
  assert.equal(unconfiguredCourier.errorCode, 'COURIER_CREDENTIALS_NOT_CONFIGURED');
});

test('Multi-Template Landing Page Builder: Validates template types, bilingual headlines, and minimum price floors', () => {
  const validLp = validateLandingPagePayload({
    title: 'Eid Flash Sale Panjabi',
    slug: 'eid-flash-panjabi',
    templateType: 'HIGH_CONVERSION_FLASH_SALE',
    headlineEn: 'Festive Handloom Panjabi',
    headlineBn: 'ঈদের বিশেষ হ্যান্ডলুম পাঞ্জাবি',
    promoPriceBdt: 2650,
    minAllowedPriceBdt: 2100,
  });
  assert.equal(validLp.valid, true);

  const belowFloorLp = validateLandingPagePayload({
    title: 'Underpriced Imported Bag',
    slug: 'underpriced-bag',
    templateType: 'LUXURY_STORY_EDITORIAL',
    headlineEn: 'Luxury Leather Bag',
    headlineBn: 'প্রিমিয়াম লেদার ব্যাগ',
    promoPriceBdt: 1500,
    minAllowedPriceBdt: 2200,
  });
  assert.equal(belowFloorLp.valid, false);
  assert.equal(belowFloorLp.errorCode, 'BELOW_MINIMUM_PERMITTED_RESELLER_PRICE');
});

test('Customer Marketplace Security Test 1 & 2: Sanitized product payloads never expose reseller identity, store identity, or wholesale cost', () => {
  const rawDbProduct = {
    id: 7,
    ownerUid: 'usr_reseller_dhaka',
    storeId: 1,
    storeSlug: 'dhaka-style-studio',
    storeName: 'Dhaka Style Studio',
    resellerName: 'Tariqul Islam',
    businessName: 'Dhaka Style Studio Ltd.',
    productType: 'RESELLER_OWNED',
    title: 'Royal Indigo Zari Embroidered Panjabi',
    titleBn: 'রয়্যাল ইন্ডিগো জরি এমব্রয়ডারি পাঞ্জাবি',
    category: 'Apparel',
    description: 'Handcrafted festive cotton panjabi.',
    imagesJson: '["https://images.unsplash.com/photo-1"]',
    sku: 'DHS-PNJ-001',
    variantsJson: '[{"label":"Size","options":["M","L","XL"]}]',
    costPriceBdt: 1350,
    sellingPriceBdt: 2650,
    compareAtPriceBdt: 3200,
    stockQuantity: 24,
    publicationStatus: 'PUBLISHED',
    duplicateFlagged: false,
  };

  const sanitized = sanitizeProductForCustomerMarketplace(rawDbProduct);
  const serialized = JSON.stringify(sanitized);

  for (const forbiddenKey of FORBIDDEN_CUSTOMER_PAYLOAD_KEYS) {
    assert.equal(
      Object.prototype.hasOwnProperty.call(sanitized, forbiddenKey),
      false,
      `Customer product payload must not contain key: ${forbiddenKey}`
    );
  }
  assert.equal(serialized.includes('usr_reseller_dhaka'), false);
  assert.equal(serialized.includes('dhaka-style-studio'), false);
  assert.equal(serialized.includes('Dhaka Style Studio'), false);
  assert.equal(serialized.includes('Tariqul Islam'), false);
  assert.equal(serialized.includes('1350'), false);
  assert.equal(sanitized.sellingPriceBdt, 2650);
  assert.equal(sanitized.publicCode, 'ZVR-1007');
});

test('Customer Marketplace Security Test 9 & 10: Unpublished, suspended, or unapproved-permission products are rejected from public listing and checkout', () => {
  // Draft product rejected
  assert.equal(
    isProductEligibleForCustomerMarketplace({
      product: {
        id: 1,
        ownerUid: 'usr_1',
        storeId: 1,
        productType: 'RESELLER_OWNED',
        publicationStatus: 'DRAFT',
        sellingPriceBdt: 1500,
        stockQuantity: 10,
      },
      owner: { uid: 'usr_1', accountStatus: 'APPROVED' },
      store: { id: 1, status: 'PUBLISHED' },
    }).eligible,
    false
  );

  // Suspended reseller rejected
  assert.equal(
    isProductEligibleForCustomerMarketplace({
      product: {
        id: 2,
        ownerUid: 'usr_suspended',
        storeId: 2,
        productType: 'RESELLER_OWNED',
        publicationStatus: 'PUBLISHED',
        sellingPriceBdt: 1500,
        stockQuantity: 10,
      },
      owner: { uid: 'usr_suspended', accountStatus: 'SUSPENDED' },
      store: { id: 2, status: 'PUBLISHED' },
    }).eligible,
    false
  );

  // Type B Marketplace-Sourced product without APPROVED reselling permission rejected
  assert.equal(
    isProductEligibleForCustomerMarketplace({
      product: {
        id: 3,
        ownerUid: 'usr_1',
        storeId: 1,
        productType: 'MARKETPLACE_SOURCED',
        marketplaceProductId: 10,
        publicationStatus: 'PUBLISHED',
        sellingPriceBdt: 2800,
        stockQuantity: 10,
      },
      owner: { uid: 'usr_1', accountStatus: 'APPROVED' },
      store: { id: 1, status: 'PUBLISHED' },
      resellingPermission: { status: 'REQUEST_PENDING' },
    }).eligible,
    false
  );
});

test('Customer Marketplace Security Test 3, 4, 7, 8: Multi-reseller cart routes internal suborders to respective resellers while customer receives one unified white-label order', () => {
  const catalog = new Map();
  // Product 1 owned by Reseller A (usr_reseller_dhaka, storeId 1)
  catalog.set(1, {
    id: 1,
    ownerUid: 'usr_reseller_dhaka',
    storeId: 1,
    title: 'Royal Indigo Zari Panjabi',
    sku: 'KX-PNJ-001',
    productType: 'RESELLER_OWNED',
    sellingPriceBdt: 2000,
    costPriceBdt: 1200,
    stockQuantity: 15,
    commissionRatePercent: 3,
    eligibleForPublicSale: true,
  });
  // Product 5 owned by Reseller B (usr_reseller_nusrat, storeId 2)
  catalog.set(5, {
    id: 5,
    ownerUid: 'usr_reseller_nusrat',
    storeId: 2,
    title: 'KenaX Pro ANC Wireless Earbuds',
    sku: 'KX-ANC-005',
    productType: 'MARKETPLACE_SOURCED',
    sellingPriceBdt: 3000,
    costPriceBdt: 2100,
    stockQuantity: 20,
    commissionRatePercent: 2,
    eligibleForPublicSale: true,
  });

  const routingResult = routeUnifiedCustomerCheckoutToResellerSuborders({
    customerOrderNumber: 'KXM-2026-9001',
    cartItems: [
      { productId: 1, quantity: 1, selectedVariant: 'L' },
      { productId: 5, quantity: 1, selectedVariant: 'Matte Black' },
    ],
    authorizedCatalogMap: catalog,
    cityZone: 'INSIDE_DHAKA',
    couponCode: 'KENAX10',
    customerName: 'Rafiqul Hasan',
    customerPhone: '01715223344',
    shippingAddress: 'House 28, Road 11, Banani, Dhaka',
    district: 'Dhaka',
    paymentMethod: 'COD',
  });

  assert.equal(routingResult.ok, true);
  // Two separate internal reseller suborders created behind the scenes
  assert.equal(routingResult.internalSuborders?.length, 2);
  const subA = routingResult.internalSuborders!.find(
    (s) => s.resellerUid === 'usr_reseller_dhaka'
  );
  const subB = routingResult.internalSuborders!.find(
    (s) => s.resellerUid === 'usr_reseller_nusrat'
  );
  assert.ok(subA);
  assert.ok(subB);
  assert.equal(subA.itemsSnapshot.length, 1);
  assert.equal(subA.itemsSnapshot[0].productId, 1);
  assert.equal(subB.itemsSnapshot.length, 1);
  assert.equal(subB.itemsSnapshot[0].productId, 5);

  // Unified customer order view contains both items and ZERO reseller identity
  const customerView = routingResult.customerOrderView!;
  assert.equal(customerView.orderNumber, 'KXM-2026-9001');
  assert.equal(customerView.items.length, 2);
  // Subtotal = 2000 + 3000 = 5000; KENAX10 = 500 discount; Free shipping (>= 3500) -> Total = 4500
  assert.equal(customerView.subtotalBdt, 5000);
  assert.equal(customerView.discountBdt, 500);
  assert.equal(customerView.shippingChargeBdt, 0);
  assert.equal(customerView.totalAmountBdt, 4500);

  const serializedCustomerOrder = JSON.stringify(customerView);
  assert.equal(serializedCustomerOrder.includes('usr_reseller_dhaka'), false);
  assert.equal(serializedCustomerOrder.includes('usr_reseller_nusrat'), false);
  assert.equal(serializedCustomerOrder.includes('storeId'), false);
  assert.equal(serializedCustomerOrder.includes('totalResellerProfitBdt'), false);
  assert.equal(serializedCustomerOrder.includes('platformCommissionBdt'), false);
});

test('XIG Services Hub: pricing calculation, intake validation, payment verification rules, and metrics', () => {
  const pricing = calculateServiceOrderPricing({
    packagePriceBdt: 2490,
    adBudgetBdt: 5000,
  });
  assert.equal(pricing.valid, true);
  assert.equal(pricing.serviceFeeBdt, 2490);
  assert.equal(pricing.adBudgetBdt, 5000);
  assert.equal(pricing.totalPayableBdt, 7490);

  // Unapproved reseller cannot order marketing services
  const unapprovedRes = validateServiceOrderSubmission({
    resellerRole: 'RESELLER',
    resellerAccountStatus: 'PENDING_REVIEW',
    serviceIsActive: true,
    packagePriceBdt: 2490,
    intakeFields: [{ key: 'fbPageUrl', labelEn: 'FB Page URL', labelBn: 'পেজ লিংক', required: true, type: 'url' }],
    intakeResponses: { fbPageUrl: 'https://facebook.com/dhakastyle' },
    paymentMethod: 'BKASH',
    transactionId: 'BKS992817',
    senderPhone: '01711223344',
  });
  assert.equal(unapprovedRes.allowed, false);
  assert.equal(unapprovedRes.errorCode, 'RESELLER_NOT_APPROVED');

  // Missing required intake field is rejected
  const missingIntakeRes = validateServiceOrderSubmission({
    resellerRole: 'RESELLER',
    resellerAccountStatus: 'APPROVED',
    serviceIsActive: true,
    packagePriceBdt: 2490,
    intakeFields: [{ key: 'fbPageUrl', labelEn: 'FB Page URL', labelBn: 'পেজ লিংক', required: true, type: 'url' }],
    intakeResponses: { fbPageUrl: '   ' },
    paymentMethod: 'BKASH',
    transactionId: 'BKS992817',
    senderPhone: '01711223344',
  });
  assert.equal(missingIntakeRes.allowed, false);
  assert.equal(missingIntakeRes.errorCode, 'MISSING_INTAKE_FIELD');

  // Valid submission succeeds
  const validRes = validateServiceOrderSubmission({
    resellerRole: 'RESELLER',
    resellerAccountStatus: 'APPROVED',
    serviceIsActive: true,
    packagePriceBdt: 2490,
    adBudgetBdt: 3000,
    intakeFields: [{ key: 'fbPageUrl', labelEn: 'FB Page URL', labelBn: 'পেজ লিংক', required: true, type: 'url' }],
    intakeResponses: { fbPageUrl: 'https://facebook.com/dhakastyle' },
    paymentMethod: 'BKASH',
    transactionId: 'BKS992817',
    senderPhone: '01711223344',
  });
  assert.equal(validRes.allowed, true);
  assert.equal(validRes.pricing?.totalPayableBdt, 5490);

  // Metrics calculation
  const metrics = computeServicesHubMetrics([
    {
      orderStatus: 'IN_PROGRESS',
      paymentStatus: 'VERIFIED_PAID',
      serviceFeeBdt: 2490,
      adBudgetBdt: 5000,
      totalPayableBdt: 7490,
    },
    {
      orderStatus: 'DELIVERED',
      paymentStatus: 'VERIFIED_PAID',
      serviceFeeBdt: 1990,
      adBudgetBdt: 0,
      totalPayableBdt: 1990,
    },
    {
      orderStatus: 'QUEUED',
      paymentStatus: 'PENDING_VERIFICATION',
      serviceFeeBdt: 3490,
      adBudgetBdt: 4000,
      totalPayableBdt: 7490,
    },
  ]);
  assert.equal(metrics.totalOrders, 3);
  assert.equal(metrics.activeInProgressCount, 2);
  assert.equal(metrics.deliveredOrCompletedCount, 1);
  assert.equal(metrics.pendingPaymentVerificationCount, 1);
  assert.equal(metrics.verifiedRevenueBdt, 9480);
  assert.equal(metrics.totalManagedAdBudgetBdt, 9000);
});

test('Reseller Storefront Contact Formatting & Full Checkout Summary Rules', () => {
  // WhatsApp URL formatting
  const waUrl = formatResellerWhatsAppUrl('01712889900', 'Royal Jamdani Saree', 'Size L', 6850);
  assert.ok(waUrl.includes('https://wa.me/8801712889900?text='));
  assert.ok(decodeURIComponent(waUrl).includes('Royal Jamdani Saree'));

  // Tel URL formatting
  const telUrl = formatResellerTelUrl('01712889900');
  assert.equal(telUrl, 'tel:+8801712889900');

  // Checkout summary calculation (Advance Payment enabled)
  const summary = calculateOrderCheckoutSummary({
    subtotalBdt: 3200,
    cityZone: 'INSIDE_DHAKA',
    store: {
      deliveryInsideDhakaBdt: 70,
      deliveryOutsideDhakaBdt: 130,
      freeDeliveryMinBdt: 5000,
      advancePaymentRequired: true,
      advanceAmountBdt: 100,
    },
  });
  assert.equal(summary.valid, true);
  assert.equal(summary.subtotalBdt, 3200);
  assert.equal(summary.deliveryChargeBdt, 70);
  assert.equal(summary.totalPayableBdt, 3270);
  assert.equal(summary.advanceRequiredBdt, 100);
  assert.equal(summary.cashOnDeliveryRemainingBdt, 3170);

  // Validation
  const validCheck = validateCheckoutSubmission({
    customerName: 'Sumi Akter',
    customerPhone: '01819223344',
    shippingAddress: 'House 12, Road 4, Dhanmondi, Dhaka',
    cartItems: [{ productId: 1, quantity: 1 }],
  });
  assert.equal(validCheck.valid, true);
});

test('Google Drive Image Parser transforms share URLs into direct embed image links', () => {
  // Pattern /file/d/{id}/view
  const direct1 = parseGoogleDriveImageUrl('https://drive.google.com/file/d/1X9aBcDeFgHiJkLmNoPqRsTuVw/view?usp=sharing');
  assert.equal(direct1, 'https://lh3.googleusercontent.com/d/1X9aBcDeFgHiJkLmNoPqRsTuVw');

  // Pattern /open?id={id}
  const direct2 = parseGoogleDriveImageUrl('https://drive.google.com/open?id=2Y8zAbCdEfGhIjKlMnOpQrStUv');
  assert.equal(direct2, 'https://lh3.googleusercontent.com/d/2Y8zAbCdEfGhIjKlMnOpQrStUv');

  // Non-drive regular URL passes through safely
  const normalUrl = 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa';
  assert.equal(parseGoogleDriveImageUrl(normalUrl), normalUrl);
  assert.equal(parseGoogleDriveImageUrl(''), '');
});

test('Clean Video Sanitizer removes platform branding and handles YouTube, Google Drive, TikTok, Facebook, MP4', () => {
  // YouTube standard link
  const yt1 = detectAndSanitizeVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt1.sourceType, 'YOUTUBE');
  assert.ok(yt1.cleanEmbedUrl.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));
  assert.ok(yt1.cleanEmbedUrl.includes('modestbranding=1'));
  assert.ok(yt1.cleanEmbedUrl.includes('rel=0'));

  // YouTube Shorts link
  const ytShorts = detectAndSanitizeVideoSource('https://youtube.com/shorts/abc12345678?feature=share');
  assert.equal(ytShorts.sourceType, 'YOUTUBE');
  assert.ok(ytShorts.cleanEmbedUrl.includes('youtube-nocookie.com/embed/abc12345678'));

  // Google Drive video link
  const gDriveVid = detectAndSanitizeVideoSource('https://drive.google.com/file/d/1mNoPqRsTuVwXyZaBcDeFgH/view');
  assert.equal(gDriveVid.sourceType, 'GOOGLE_DRIVE');
  assert.equal(gDriveVid.cleanEmbedUrl, 'https://drive.google.com/file/d/1mNoPqRsTuVwXyZaBcDeFgH/preview');

  // TikTok link
  const tiktok = detectAndSanitizeVideoSource('https://www.tiktok.com/@brand/video/7123456789012345678');
  assert.equal(tiktok.sourceType, 'TIKTOK');
  assert.ok(tiktok.cleanEmbedUrl.includes('tiktok.com/embed/v2/7123456789012345678'));

  // Facebook link
  const fb = detectAndSanitizeVideoSource('https://www.facebook.com/watch/?v=1015849929949988');
  assert.equal(fb.sourceType, 'FACEBOOK');
  assert.ok(fb.cleanEmbedUrl.includes('facebook.com/plugins/video.php'));

  // Direct MP4 file
  const mp4 = detectAndSanitizeVideoSource('https://cdn.example.com/assets/product_showcase.mp4');
  assert.equal(mp4.sourceType, 'DIRECT');
  assert.equal(mp4.cleanEmbedUrl, 'https://cdn.example.com/assets/product_showcase.mp4');

  // Empty link
  const empty = detectAndSanitizeVideoSource('');
  assert.equal(empty.sourceType, 'NONE');
  assert.equal(empty.isValid, false);
});

test('3-Tier Category Hierarchy constructs nested tree correctly', () => {
  const sampleCats = [
    { id: 1, nameEn: 'Apparel', slug: 'apparel', level: 'CATEGORY', displayOrder: 1 },
    { id: 2, nameEn: 'Electronics', slug: 'electronics', level: 'CATEGORY', displayOrder: 2 },
    { id: 10, nameEn: 'Menswear', slug: 'menswear', level: 'SUBCATEGORY', parentId: 1, displayOrder: 1 },
    { id: 11, nameEn: 'Womenswear', slug: 'womenswear', level: 'SUBCATEGORY', parentId: 1, displayOrder: 2 },
    { id: 100, nameEn: 'Panjabi', slug: 'panjabi', level: 'CHILD_CATEGORY', parentId: 10, grandParentId: 1, displayOrder: 1 },
  ];

  const hierarchy = buildCategoryHierarchy(sampleCats);
  assert.equal(hierarchy.rootCategories.length, 2);
  assert.equal(hierarchy.rootCategories[0].nameEn, 'Apparel');
  assert.equal(hierarchy.subcategoriesByParentId[1].length, 2);
  assert.equal(hierarchy.subcategoriesByParentId[1][0].nameEn, 'Menswear');
  assert.equal(hierarchy.childCategoriesByParentId[10].length, 1);
  assert.equal(hierarchy.childCategoriesByParentId[10][0].nameEn, 'Panjabi');
});

test('Reseller Product and Category Request Input Validations', () => {
  // Valid product input
  const validProduct = validateResellerProductInput({
    title: 'Dhaka Heritage Panjabi',
    sku: 'DHS-PNJ-101',
    sellingPriceBdt: 2450,
    stockQuantity: 15,
    category: 'Apparel & Fashion',
    imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa',
  });
  assert.equal(validProduct.valid, true);

  // Invalid product input (missing title)
  const invalidProduct = validateResellerProductInput({
    title: '  ',
    sku: 'DHS-PNJ-101',
    sellingPriceBdt: 2450,
    stockQuantity: 15,
    category: 'Apparel',
    imageUrl: 'https://example.com/img.jpg',
  });
  assert.equal(invalidProduct.valid, false);

  // Valid category request
  const validCatReq = validateCategoryRequestInput({
    requestType: 'SUBCATEGORY',
    suggestedNameEn: 'Baby & Kids Festive Wear',
    suggestedNameBn: 'শিশুদের উৎসবের পোশাক',
    parentCategoryId: 1,
    reason: 'Demand for Eid collection is high among customers.',
  });
  assert.equal(validCatReq.valid, true);

  // Invalid subcategory request (missing parent category)
  const invalidCatReq = validateCategoryRequestInput({
    requestType: 'SUBCATEGORY',
    suggestedNameEn: 'Baby & Kids Wear',
    suggestedNameBn: 'বাচ্চাদের পোশাক',
    reason: 'Missing parent category selection',
  });
  assert.equal(invalidCatReq.valid, false);
});

test('Marketplace Footer CMS sanitizer preserves custom policies and falls back cleanly', async () => {
  const { DEFAULT_MARKETPLACE_FOOTER_CMS, sanitizeMarketplaceFooterCms } = await import('./businessRules.ts');

  const fallback = sanitizeMarketplaceFooterCms(null);
  assert.equal(fallback.supportPhone, DEFAULT_MARKETPLACE_FOOTER_CMS.supportPhone);
  assert.ok(fallback.policies.length >= 8);

  const customEdited = sanitizeMarketplaceFooterCms({
    supportPhone: '+880 1800-112233',
    socialLinks: {
      facebook: 'https://facebook.com/customkenax',
    },
    policies: [
      ...DEFAULT_MARKETPLACE_FOOTER_CMS.policies,
      {
        id: 'COOKIE_DATA_POLICY',
        titleEn: 'Cookie & Data Security Policy',
        titleBn: 'কুকি ও ডেটা নিরাপত্তা নীতিমালা',
        contentEn: 'We use encrypted session cookies only.',
        contentBn: 'আমরা শুধুমাত্র এনক্রিপ্টেড সেশন কুকি ব্যবহার করি।',
        showInFooter: true,
      },
    ],
  });

  assert.equal(customEdited.supportPhone, '+880 1800-112233');
  assert.equal(customEdited.socialLinks.facebook, 'https://facebook.com/customkenax');
  assert.equal(customEdited.socialLinks.instagram, DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.instagram);
  assert.ok(customEdited.policies.some((p) => p.id === 'COOKIE_DATA_POLICY'));
});

test('Related Marketplace Products selector prioritizes same category then diverse categories and excludes current product', async () => {
  const { getRelatedMarketplaceProducts } = await import('./businessRules.ts');

  const catalog = [
    { id: 1, title: 'Panjabi A', category: 'Apparel', inStock: true },
    { id: 2, title: 'Panjabi B', category: 'Apparel', inStock: true },
    { id: 3, title: 'Leather Bag', category: 'Accessories', inStock: true },
    { id: 4, title: 'Smart Watch', category: 'Electronics', inStock: true },
    { id: 5, title: 'Sold Out Shirt', category: 'Apparel', inStock: false },
  ];

  const related = getRelatedMarketplaceProducts(catalog, catalog[0], 4);
  assert.equal(related.length, 4);
  // Never includes current product (id: 1)
  assert.equal(related.some((p) => p.id === 1), false);
  // First item should be same category & inStock (id: 2)
  assert.equal(related[0].id, 2);
  // Next items should be other in-stock categories (id: 3, id: 4) before out-of-stock (id: 5)
  assert.equal(related[1].id, 3);
  assert.equal(related[2].id, 4);
  assert.equal(related[3].id, 5);
});

test('Theme & Design Permission Governance resolves global defaults and per-reseller overrides accurately', async () => {
  const {
    ALL_THEME_DESIGN_MODULES,
    sanitizeThemeDesignPermissionPolicy,
    resolveResellerThemeDesignPermissions,
    canResellerEditThemeModule,
    sanitizeResellerThemeDesignSettings,
  } = await import('./businessRules.ts');

  assert.equal(ALL_THEME_DESIGN_MODULES.length, 11);

  const policy = sanitizeThemeDesignPermissionPolicy({
    globalPermissions: {
      theme: true,
      colors: true,
      branding: false,
      navigation: true,
      mobile_nav: false,
      footer: true,
      cards: true,
      hero_banner: false,
      homepage_layout: true,
      buttons: true,
      categories: true,
    },
    resellerOverrides: {
      usr_reseller_vip: {
        branding: true,
        hero_banner: true,
      },
      usr_reseller_restricted: {
        colors: false,
      },
    },
  });

  // Standard reseller follows global permissions
  const defaultPerms = resolveResellerThemeDesignPermissions(policy, 'usr_reseller_standard');
  assert.equal(defaultPerms.theme, true);
  assert.equal(defaultPerms.branding, false);
  assert.equal(defaultPerms.mobile_nav, false);
  assert.equal(defaultPerms.hero_banner, false);
  assert.equal(canResellerEditThemeModule(policy, 'usr_reseller_standard', 'branding'), false);
  assert.equal(canResellerEditThemeModule(policy, 'usr_reseller_standard', 'colors'), true);

  // VIP reseller with override gets branding & hero_banner enabled
  assert.equal(canResellerEditThemeModule(policy, 'usr_reseller_vip', 'branding'), true);
  assert.equal(canResellerEditThemeModule(policy, 'usr_reseller_vip', 'hero_banner'), true);
  assert.equal(canResellerEditThemeModule(policy, 'usr_reseller_vip', 'mobile_nav'), false);

  // Restricted reseller gets colors disabled via override
  assert.equal(canResellerEditThemeModule(policy, 'usr_reseller_restricted', 'colors'), false);

  // Settings sanitizer merges partial settings cleanly
  const cleanSettings = sanitizeResellerThemeDesignSettings({
    colors: { primaryColor: '#EF4444' },
    buttons: { ctaLabelText: 'Buy Now' },
  });
  assert.equal(cleanSettings.colors.primaryColor, '#EF4444');
  assert.equal(cleanSettings.colors.accentColor, '#EC4899');
  assert.equal(cleanSettings.buttons.ctaLabelText, 'Buy Now');
});

test('Order Courier Success Metrics computes success vs unsuccessful percentage and circular chart geometry', async () => {
  const { computeOrderCourierSuccessMetrics } = await import('./businessRules.ts');

  const highSuccess = computeOrderCourierSuccessMetrics({
    fraudRiskScore: 0.04,
    customerPhone: '01712889900',
    circleRadius: 18,
  });
  assert.equal(highSuccess.successRatePercent, 96);
  assert.equal(highSuccess.unsuccessfulRatePercent, 4);
  assert.equal(highSuccess.riskTier, 'HIGH_SUCCESS');
  assert.equal(highSuccess.deliveredParcels + highSuccess.returnedParcels, highSuccess.totalParcels);
  assert.ok(highSuccess.circleGeometry.successArcLength > highSuccess.circleGeometry.unsuccessfulArcLength);

  const lowSuccessFromLiveReport = computeOrderCourierSuccessMetrics({
    customerPhone: '01900999888',
    liveReport: {
      totalOrdersCount: 20,
      deliveredCount: 7,
      returnedCount: 13,
      successRatePercent: 35,
    },
  });
  assert.equal(lowSuccessFromLiveReport.successRatePercent, 35);
  assert.equal(lowSuccessFromLiveReport.unsuccessfulRatePercent, 65);
  assert.equal(lowSuccessFromLiveReport.totalParcels, 20);
  assert.equal(lowSuccessFromLiveReport.deliveredParcels, 7);
  assert.equal(lowSuccessFromLiveReport.returnedParcels, 13);
  assert.equal(lowSuccessFromLiveReport.riskTier, 'LOW_SUCCESS');
});

test('Edit Order navigation, minimum-1 item deletion guard with Undo, courier tracking link, and table item summary', async () => {
  const {
    computeEditOrderNavigationState,
    removeOrderItemWithMinOneGuard,
    undoRemoveOrderItem,
    buildCourierTrackingDefaultLink,
    resolveOrderTableItemSummary,
  } = await import('./businessRules.ts');

  // 1. Navigation boundary logic (first, middle, last order)
  const navFirst = computeEditOrderNavigationState({
    orderIds: [101, 102, 103],
    currentOrderId: 101,
  });
  assert.equal(navFirst.hasPrevious, false);
  assert.equal(navFirst.hasNext, true);
  assert.equal(navFirst.previousOrderId, null);
  assert.equal(navFirst.nextOrderId, 102);

  const navMiddle = computeEditOrderNavigationState({
    orderIds: [101, 102, 103],
    currentOrderId: 102,
  });
  assert.equal(navMiddle.hasPrevious, true);
  assert.equal(navMiddle.hasNext, true);
  assert.equal(navMiddle.previousOrderId, 101);
  assert.equal(navMiddle.nextOrderId, 103);

  const navLast = computeEditOrderNavigationState({
    orderIds: [101, 102, 103],
    currentOrderId: 103,
  });
  assert.equal(navLast.hasPrevious, true);
  assert.equal(navLast.hasNext, false);
  assert.equal(navLast.previousOrderId, 102);
  assert.equal(navLast.nextOrderId, null);

  // 2. Minimum-1 item guard & Undo
  const singleItem = [{ id: 'a', title: 'Item A' }];
  const blockedDelete = removeOrderItemWithMinOneGuard(singleItem, 0);
  assert.equal(blockedDelete.canDelete, false);
  assert.equal(blockedDelete.remainingItems.length, 1);
  assert.equal(blockedDelete.deletedEntry, null);

  const twoItems = [
    { id: 'a', title: 'Item A' },
    { id: 'b', title: 'Item B' },
  ];
  const allowedDelete = removeOrderItemWithMinOneGuard(twoItems, 0);
  assert.equal(allowedDelete.canDelete, true);
  assert.equal(allowedDelete.remainingItems.length, 1);
  assert.equal(allowedDelete.remainingItems[0].id, 'b');
  assert.equal(allowedDelete.deletedEntry?.item.id, 'a');

  const restored = undoRemoveOrderItem(
    allowedDelete.remainingItems,
    allowedDelete.deletedEntry
  );
  assert.equal(restored.length, 2);
  assert.equal(restored[0].id, 'a');
  assert.equal(restored[1].id, 'b');

  // 3. Courier tracking live link builder
  assert.equal(
    buildCourierTrackingDefaultLink('Steadfast Courier', 'SF-998877'),
    'https://steadfast.com.bd/t/SF-998877'
  );
  assert.equal(
    buildCourierTrackingDefaultLink('Pathao Courier', 'PT-112233'),
    'https://merchant.pathao.com/tracking?consignment_id=PT-112233'
  );

  // 4. Orders table item summary with image & total pieces
  const summary = resolveOrderTableItemSummary({
    fulfillments: [{ itemSkus: ['SKU-1', 'SKU-1'] }],
    catalogProducts: [
      {
        id: 1,
        sku: 'SKU-1',
        title: 'Royal Silk Panjabi',
        titleBn: 'রয়্যাল সিল্ক পাঞ্জাবি',
        imageUrl: 'https://example.com/panjabi.jpg',
      },
    ],
    lang: 'bn',
  });
  assert.equal(summary.primaryTitle, 'রয়্যাল সিল্ক পাঞ্জাবি');
  assert.equal(summary.primaryImageUrl, 'https://example.com/panjabi.jpg');
  assert.equal(summary.totalPieces, 2);
});

test('Order Line Item Pricing & Discount calculator supports custom unit price adjustment and both Fixed (৳) and Percentage (%) discounts', async () => {
  const { computeLineItemPricingAndDiscount } = await import('./businessRules.ts');

  // Fixed BDT discount on adjusted unit price
  const fixedCalc = computeLineItemPricingAndDiscount({
    unitPriceBdt: 2500,
    quantity: 2,
    discountType: 'FIXED',
    discountValue: 300,
  });
  assert.equal(fixedCalc.grossSubtotalBdt, 5000);
  assert.equal(fixedCalc.discountBdt, 300);
  assert.equal(fixedCalc.lineNetBdt, 4700);

  // Percentage discount (e.g. 15% off 2000 * 1 = 300 BDT off -> 1700 BDT net)
  const percentCalc = computeLineItemPricingAndDiscount({
    unitPriceBdt: 2000,
    quantity: 1,
    discountType: 'PERCENT',
    discountValue: 15,
  });
  assert.equal(percentCalc.grossSubtotalBdt, 2000);
  assert.equal(percentCalc.discountBdt, 300);
  assert.equal(percentCalc.lineNetBdt, 1700);

  // Clamps percentage at 100% and fixed at grossSubtotalBdt
  const clampedPercent = computeLineItemPricingAndDiscount({
    unitPriceBdt: 1200,
    quantity: 1,
    discountType: 'PERCENT',
    discountValue: 150,
  });
  assert.equal(clampedPercent.discountValue, 100);
  assert.equal(clampedPercent.discountBdt, 1200);
  assert.equal(clampedPercent.lineNetBdt, 0);
});

test('Reseller Cart Activities, Wishlist Activities per-reseller isolation, and FAKE_ORDER / LOST order statuses', async () => {
  const {
    filterResellerCartActivities,
    filterResellerWishlistActivities,
    getResellerOrderStatusLabel,
  } = await import('./businessRules.ts');

  // 1. FAKE_ORDER and LOST status transitions & labels
  assert.equal(isValidOrderStatusTransition('PLACED', 'FAKE_ORDER'), true);
  assert.equal(isValidOrderStatusTransition('CONFIRMED', 'FAKE_ORDER'), true);
  assert.equal(isValidOrderStatusTransition('PROCESSING', 'FAKE_ORDER'), true);
  assert.equal(isValidOrderStatusTransition('SHIPPED', 'LOST'), true);
  assert.equal(isValidOrderStatusTransition('CONFIRMED', 'LOST'), true);
  assert.equal(isValidOrderStatusTransition('FAKE_ORDER', 'CONFIRMED'), true);
  assert.equal(isValidOrderStatusTransition('LOST', 'DELIVERED'), true);
  assert.equal(getResellerOrderStatusLabel('FAKE_ORDER', 'bn'), 'ফেক অর্ডার');
  assert.equal(getResellerOrderStatusLabel('FAKE_ORDER', 'en'), 'Fake Order');
  assert.equal(getResellerOrderStatusLabel('LOST', 'bn'), 'লস্ট (Lost)');
  assert.equal(getResellerOrderStatusLabel('LOST', 'en'), 'Lost');

  // 2. Per-reseller Cart Activities strict tenant isolation
  const mixedCartActivities = [
    {
      id: 1,
      storeId: 10,
      resellerUid: 'usr_reseller_dhaka',
      productId: 101,
      productTitle: 'Royal Navy Handloom Panjabi',
      selectedVariant: 'L / Royal Navy',
      quantity: 2,
      unitPriceBdt: 2450,
      customerName: 'Rashedul Islam',
      customerPhone: '01712998877',
      actionType: 'ADD_TO_CART',
    },
    {
      id: 2,
      storeId: 10,
      resellerUid: 'usr_reseller_dhaka',
      productId: 102,
      productTitle: 'Festive Jamdani Saree',
      selectedVariant: 'Crimson',
      quantity: 1,
      unitPriceBdt: 3800,
      customerName: 'Sadia Afrin',
      customerPhone: '01814556633',
      actionType: 'CHECKOUT_STARTED',
    },
    {
      id: 3,
      storeId: 20,
      resellerUid: 'usr_reseller_nusrat',
      productId: 205,
      productTitle: 'Nusrat Exclusive Silk Kurti',
      selectedVariant: 'M',
      quantity: 1,
      unitPriceBdt: 1950,
      customerName: 'Tania Akter',
      customerPhone: '01911223344',
      actionType: 'ADD_TO_CART',
    },
  ];

  const dhakaCart = filterResellerCartActivities(mixedCartActivities, {
    resellerUid: 'usr_reseller_dhaka',
    storeId: 10,
  });
  assert.equal(dhakaCart.totalActivities, 2);
  assert.equal(dhakaCart.items.length, 2);
  assert.equal(dhakaCart.totalCartValueBdt, 2450 * 2 + 3800);
  assert.equal(dhakaCart.leadsWithPhoneCount, 2);
  assert.equal(dhakaCart.uniqueProductsCount, 2);
  assert.equal(
    dhakaCart.items.some((i) => i.resellerUid === 'usr_reseller_nusrat'),
    false
  );

  // 3. Per-reseller Wishlist Activities strict tenant isolation
  const mixedWishlistActivities = [
    {
      id: 11,
      storeId: 10,
      resellerUid: 'usr_reseller_dhaka',
      productId: 101,
      productTitle: 'Royal Navy Handloom Panjabi',
      selectedVariant: 'XL',
      unitPriceBdt: 2450,
      customerName: 'Mahmudul Hasan',
      customerPhone: '01755667788',
      actionType: 'ADD_TO_WISHLIST',
    },
    {
      id: 12,
      storeId: 20,
      resellerUid: 'usr_reseller_nusrat',
      productId: 205,
      productTitle: 'Nusrat Exclusive Silk Kurti',
      selectedVariant: 'L',
      unitPriceBdt: 1950,
      customerName: 'Farhana Yeasmin',
      customerPhone: '01677889900',
      actionType: 'ADD_TO_WISHLIST',
    },
  ];

  const dhakaWishlist = filterResellerWishlistActivities(mixedWishlistActivities, {
    resellerUid: 'usr_reseller_dhaka',
    storeId: 10,
  });
  assert.equal(dhakaWishlist.totalWishlistItems, 1);
  assert.equal(dhakaWishlist.items[0].productTitle, 'Royal Navy Handloom Panjabi');
  assert.equal(dhakaWishlist.items[0].customerName, 'Mahmudul Hasan');
  assert.equal(dhakaWishlist.totalWishlistValueBdt, 2450);
  assert.equal(dhakaWishlist.customersWithPhoneCount, 1);
  assert.equal(
    dhakaWishlist.items.some((i) => i.resellerUid === 'usr_reseller_nusrat'),
    false
  );
});

test('Price adjustment deltas, Order Note vs Moderator Comment log, and Delivery Zone management', async () => {
  const {
    computeLineItemPricingAndDiscount,
    extractOrderNotesAndModeratorComments,
    appendOrderModeratorComment,
    normalizeResellerDeliveryZones,
    toggleOrUpdateDeliveryZone,
    addCustomDeliveryZone,
    updateResellerDeliveryZone,
    deleteResellerDeliveryZone,
    getShippingChargeForDeliveryZone,
  } = await import('./businessRules.ts');

  // 1. Price adjustment delta (decreased unit price + fixed discount)
  const decreasedCalc = computeLineItemPricingAndDiscount({
    originalUnitPriceBdt: 1500,
    unitPriceBdt: 1350,
    quantity: 2,
    discountType: 'FIXED',
    discountValue: 100,
  });
  assert.equal(decreasedCalc.originalUnitPriceBdt, 1500);
  assert.equal(decreasedCalc.unitPriceBdt, 1350);
  assert.equal(decreasedCalc.unitPriceDeltaBdt, -150);
  assert.equal(decreasedCalc.totalUnitPriceDeltaBdt, -300);
  assert.equal(decreasedCalc.originalGrossSubtotalBdt, 3000);
  assert.equal(decreasedCalc.grossSubtotalBdt, 2700);
  assert.equal(decreasedCalc.discountBdt, 100);
  assert.equal(decreasedCalc.lineNetBdt, 2600);
  assert.equal(decreasedCalc.netDeltaFromOriginalBdt, -400);

  // Price adjustment delta (increased unit price)
  const increasedCalc = computeLineItemPricingAndDiscount({
    originalUnitPriceBdt: 1000,
    unitPriceBdt: 1120,
    quantity: 1,
    discountType: 'FIXED',
    discountValue: 0,
  });
  assert.equal(increasedCalc.unitPriceDeltaBdt, 120);
  assert.equal(increasedCalc.totalUnitPriceDeltaBdt, 120);
  assert.equal(increasedCalc.netDeltaFromOriginalBdt, 120);

  // 2. Customer Order Note vs Moderator Comments log
  const appended1 = appendOrderModeratorComment([], {
    comment: 'কাস্টমারের নাম্বারে কল দিয়ে অর্ডার কনফার্ম করা হয়েছে',
    authorName: 'Sabbir (Moderator)',
    authorRole: 'MODERATOR',
    nowIso: '2026-10-25T10:00:00.000Z',
  });
  assert.equal(appended1.length, 1);
  assert.equal(appended1[0].authorName, 'Sabbir (Moderator)');

  const appended2 = appendOrderModeratorComment(appended1, {
    comment: '১০০ টাকা ডিসকাউন্ট দিয়ে প্রাইস আপডেট করা হয়েছে',
    authorName: 'Arif (Store Admin)',
    authorRole: 'ADMIN',
    nowIso: '2026-10-25T10:15:00.000Z',
  });
  assert.equal(appended2.length, 2);
  assert.equal(appended2[0].comment, '১০০ টাকা ডিসকাউন্ট দিয়ে প্রাইস আপডেট করা হয়েছে');

  const extracted = extractOrderNotesAndModeratorComments({
    customerNotes: 'সন্ধ্যা ৬টার পর ডেলিভারি দিবেন',
    fulfillmentRecordsJson: JSON.stringify([
      {
        status: 'CONFIRMED',
        moderatorComments: appended2,
      },
    ]),
  });
  assert.equal(extracted.customerOrderNote, 'সন্ধ্যা ৬টার পর ডেলিভারি দিবেন');
  assert.equal(extracted.moderatorComments.length, 2);
  assert.equal(
    extracted.latestModeratorComment?.comment,
    '১০০ টাকা ডিসকাউন্ট দিয়ে প্রাইস আপডেট করা হয়েছে'
  );

  // 3. Delivery Zone normalization, enable/disable toggle, and custom zone creation
  const defaultZones = normalizeResellerDeliveryZones(null);
  assert.ok(defaultZones.length >= 6);
  assert.equal(getShippingChargeForDeliveryZone(defaultZones, 'INSIDE_DHAKA_70'), 70);
  assert.equal(getShippingChargeForDeliveryZone(defaultZones, 'OUTSIDE_DHAKA_130'), 130);

  const toggledZones = toggleOrUpdateDeliveryZone(defaultZones, 'SYLHET_METRO_120', {
    enabled: true,
    chargeBdt: 115,
  });
  const sylhetZone = toggledZones.find((z) => z.id === 'SYLHET_METRO_120');
  assert.equal(sylhetZone?.enabled, true);
  assert.equal(sylhetZone?.chargeBdt, 115);

  const addedResult = addCustomDeliveryZone(toggledZones, {
    nameBn: 'গাজীপুর চৌরাস্তা স্পেশাল জোন',
    nameEn: 'Gazipur Chowrasta Special',
    divisionBn: 'গাজীপুর',
    chargeBdt: 90,
    enabled: true,
  });
  assert.ok(addedResult.createdZone);
  assert.equal(addedResult.createdZone?.chargeBdt, 90);
  assert.equal(addedResult.createdZone?.enabled, true);
  assert.equal(
    getShippingChargeForDeliveryZone(addedResult.zones, addedResult.createdZone!.id),
    90
  );

  // 4. Edit Delivery Zone (update charge, label, division, ETA)
  const editedZones = updateResellerDeliveryZone(addedResult.zones, addedResult.createdZone!.id, {
    labelBn: 'গাজীপুর মেট্রো এক্সপ্রেস',
    chargeBdt: 85,
    etaText: '1-2 Days',
    division: 'Gazipur',
  });
  const foundEdited = editedZones.find((z) => z.id === addedResult.createdZone!.id);
  assert.equal(foundEdited?.chargeBdt, 85);
  assert.equal(foundEdited?.nameBn, 'গাজীপুর মেট্রো এক্সপ্রেস');
  assert.equal(foundEdited?.etaText, '1-2 Days');

  // 5. Delete Delivery Zone with minimum-1 guard
  const deleteRes = deleteResellerDeliveryZone(editedZones, addedResult.createdZone!.id);
  assert.equal(deleteRes.success, true);
  assert.equal(deleteRes.zones.some((z) => z.id === addedResult.createdZone!.id), false);

  // Cannot delete when only 1 zone remains
  const singleZone = [deleteRes.zones[0]];
  const singleDeleteRes = deleteResellerDeliveryZone(singleZone, singleZone[0].id);
  assert.equal(singleDeleteRes.success, false);
  assert.equal(singleDeleteRes.zones.length, 1);
});

test('Super Admin-governed Global Variants, Reseller Variant Requests, and Direct Stock Input', () => {
  // 1. Super Admin-governed Global Variants Catalog
  const catalog = normalizeGlobalVariantsCatalog(null);
  assert.ok(catalog.length >= 8);

  const sizeVar = catalog.find((v) => v.key === 'size');
  assert.ok(sizeVar);
  assert.equal(sizeVar?.allowResellerCustomOptions, false);
  assert.ok(sizeVar?.options.some((o) => o.value === 'M'));
  assert.ok(sizeVar?.options.some((o) => o.value === 'XL'));

  const colorVar = catalog.find((v) => v.key === 'color');
  assert.ok(colorVar);
  assert.equal(colorVar?.allowResellerCustomOptions, true);

  const weightVar = catalog.find((v) => v.key === 'weight_dimensions');
  assert.ok(weightVar);
  assert.ok(weightVar?.options.some((o) => o.value === 'KG'));
  assert.ok(weightVar?.options.some((o) => o.value === 'Meter'));
  assert.ok(weightVar?.options.some((o) => o.value === 'Inch'));

  // 2. Reseller Variant Request Validation
  const invalidReq = validateVariantRequestInput({}, {
    uid: 'res_123',
    email: 'reseller@store.com',
  });
  assert.equal(invalidReq.valid, false);
  assert.ok(invalidReq.errors && invalidReq.errors.length > 0);

  const validReqRes = validateVariantRequestInput({
    requestType: 'NEW_VARIANT',
    suggestedNameBn: 'ইউকে শু সাইজ (UK Shoe Size)',
    suggestedNameEn: 'UK Shoe Size',
    suggestedOptions: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'],
    reason: 'আমাদের জুতোর কালেকশনে ইউকে স্ট্যান্ডার্ড সাইজ দরকার।',
  }, {
    uid: 'res_123',
    fullName: 'Shakil Store Admin',
    email: 'shakil@store.com',
    storeId: 101,
    storeName: 'Fashion King Store',
  });

  assert.equal(validReqRes.valid, true);
  assert.ok(validReqRes.request);
  assert.equal(validReqRes.request?.status, 'PENDING');
  assert.equal(validReqRes.request?.suggestedOptions.length, 5);

  // 3. Super Admin review: APPROVE and integrate into catalog
  const approved = reviewVariantRequest(
    validReqRes.request!,
    'APPROVE',
    'অনুমোদন করা হলো। সাইজ ক্যাটালগে অন্তর্ভুক্ত করা হয়েছে।'
  );
  assert.equal(approved.status, 'APPROVED');
  assert.equal(approved.adminNotes, 'অনুমোদন করা হলো। সাইজ ক্যাটালগে অন্তর্ভুক্ত করা হয়েছে।');

  const updatedCatalog = applyApprovedVariantRequestToCatalog(catalog, approved);
  const newlyCreated = updatedCatalog.find((v) => v.key === 'uk_shoe_size');
  assert.ok(newlyCreated);
  assert.equal(newlyCreated?.options.length, 5);

  // 4. Direct Editable Stock Input Parser
  const parseValid = parseDirectStockQuantityInput('25', 10);
  assert.equal(parseValid.valid, true);
  assert.equal(parseValid.parsedQty, 25);
  assert.equal(parseValid.changed, true);

  const parseZero = parseDirectStockQuantityInput('0', 5);
  assert.equal(parseZero.valid, true);
  assert.equal(parseZero.parsedQty, 0);
  assert.equal(parseZero.changed, true);

  const parseSame = parseDirectStockQuantityInput('10', 10);
  assert.equal(parseSame.valid, true);
  assert.equal(parseSame.parsedQty, 10);
  assert.equal(parseSame.changed, false);

  const parseInvalidNegative = parseDirectStockQuantityInput('-5', 10);
  assert.equal(parseInvalidNegative.valid, false);
  assert.equal(parseInvalidNegative.parsedQty, 10);

  const parseInvalidText = parseDirectStockQuantityInput('abc', 10);
  assert.equal(parseInvalidText.valid, false);
  assert.equal(parseInvalidText.parsedQty, 10);
});

test('Product-Level Performance Analytics: Calculates sales, orders, and customer breakdown per product', () => {
  const sampleProduct = {
    id: 101,
    title: 'প্রিমিয়াম ব্ল্যাক টি-শার্ট',
    sku: 'TSH-BLK-101',
    sellingPriceBdt: 750,
  };

  const sampleOrders = [
    {
      id: 1,
      orderNumber: 'ORD-1001',
      createdAt: '2026-10-20T10:00:00.000Z',
      customerName: 'Rahim Khan',
      customerPhone: '01711000001',
      shippingAddress: 'House 12, Road 4, Dhanmondi',
      district: 'Dhaka',
      orderStatus: 'DELIVERED',
      paymentStatus: 'PAID',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 101,
          title: 'প্রিমিয়াম ব্ল্যাক টি-শার্ট',
          sku: 'TSH-BLK-101',
          quantity: 2,
          unitSellingPriceBdt: 750,
          lineTotalBdt: 1500,
        },
      ]),
    },
    {
      id: 2,
      orderNumber: 'ORD-1002',
      createdAt: '2026-10-22T14:30:00.000Z',
      customerName: 'Karim Uddin',
      customerPhone: '01811000002',
      shippingAddress: 'Agrabad C/A',
      district: 'Chittagong',
      orderStatus: 'CONFIRMED',
      paymentStatus: 'PENDING',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 101,
          title: 'প্রিমিয়াম ব্ল্যাক টি-শার্ট',
          sku: 'TSH-BLK-101',
          quantity: 1,
          unitSellingPriceBdt: 750,
          lineTotalBdt: 750,
        },
      ]),
    },
    {
      id: 3,
      orderNumber: 'ORD-1003',
      createdAt: '2026-10-23T16:00:00.000Z',
      customerName: 'Rahim Khan',
      customerPhone: '01711000001',
      shippingAddress: 'Dhanmondi, Dhaka',
      district: 'Dhaka',
      orderStatus: 'PROCESSING',
      paymentStatus: 'PAID',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 101,
          title: 'প্রিমিয়াম ব্ল্যাক টি-শার্ট',
          sku: 'TSH-BLK-101',
          quantity: 3,
          unitSellingPriceBdt: 750,
          lineTotalBdt: 2250,
        },
      ]),
    },
    {
      id: 4,
      orderNumber: 'ORD-1004',
      createdAt: '2026-10-24T18:00:00.000Z',
      customerName: 'Unrelated Order',
      customerPhone: '01911000009',
      orderStatus: 'DELIVERED',
      paymentStatus: 'PAID',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 999,
          title: 'Other Product',
          sku: 'OTH-999',
          quantity: 1,
          lineTotalBdt: 500,
        },
      ]),
    },
    {
      id: 5,
      orderNumber: 'ORD-1005',
      createdAt: '2026-10-25T08:00:00.000Z',
      customerName: 'Fake Customer',
      customerPhone: '01700000000',
      orderStatus: 'FAKE_ORDER',
      itemsSnapshotJson: JSON.stringify([
        {
          productId: 101,
          quantity: 5,
          lineTotalBdt: 3750,
        },
      ]),
    },
  ];

  const metrics = computeProductPerformanceMetrics(sampleProduct, sampleOrders);

  // Orders 1, 2, 3 valid = 1500 + 750 + 2250 = 4500
  assert.equal(metrics.totalSalesBdt, 4500);
  // Units 2 + 1 + 3 = 6
  assert.equal(metrics.totalUnitsSold, 6);
  // 4 orders matched (1, 2, 3, plus fake order is recorded in orders list)
  assert.equal(metrics.totalOrdersCount, 4);
  // Unique customers: Rahim Khan + Karim Uddin + Fake Customer = 3
  assert.equal(metrics.uniqueCustomersCount, 3);

  // Top customer: Rahim Khan (total spent 1500 + 2250 = 3750, 2 orders, 5 units)
  const rahim = metrics.customers.find((c) => c.phone === '01711000001');
  assert.ok(rahim);
  assert.equal(rahim?.totalSpentBdt, 3750);
  assert.equal(rahim?.totalOrders, 2);
  assert.equal(rahim?.totalUnits, 5);

  // Orders sorted newest first
  assert.equal(metrics.orders[0].orderNumber, 'ORD-1005');
  assert.equal(metrics.orders[1].orderNumber, 'ORD-1003');
});

test('Dealer Management: Purchase order totals math and discount/tax handling', () => {
  const items = [
    { productName: 'Cotton T-Shirt', quantity: 10, unitPurchaseCostBdt: 450 },
    { productName: 'Denim Pants', quantity: 5, unitPurchaseCostBdt: 1200 },
  ];
  // Subtotal = (10 * 450) + (5 * 1200) = 4500 + 6000 = 10500
  // Discount = 500
  // Additional charges = 250
  // Tax = 150
  // Grand total = 10500 - 500 + 250 + 150 = 10400
  const totals = calculatePurchaseOrderTotals(items, 500, 250, 150);
  assert.equal(totals.subtotalBdt, 10500);
  assert.equal(totals.discountBdt, 500);
  assert.equal(totals.additionalChargesBdt, 250);
  assert.equal(totals.taxBdt, 150);
  assert.equal(totals.grandTotalBdt, 10400);
  assert.equal(totals.items.length, 2);
  assert.equal(totals.items[0].subtotalBdt, 4500);
  assert.equal(totals.items[1].subtotalBdt, 6000);
});

test('Dealer Management: Financial summary calculation - pending payments do NOT reduce due and cancelled orders are excluded', () => {
  const summary = computeDealerFinancialSummary({
    openingBalanceBdt: 5000,
    purchaseOrders: [
      { status: 'ORDERED', grandTotalBdt: 20000 },
      { status: 'RECEIVED', grandTotalBdt: 15000 },
      { status: 'CANCELLED', grandTotalBdt: 12000 }, // Should NOT count
      { status: 'DRAFT', grandTotalBdt: 8000 }, // Should NOT count
    ],
    payments: [
      { paymentStatus: 'COMPLETED', paymentAmountBdt: 10000 },
      { paymentStatus: 'PENDING', paymentAmountBdt: 5000 }, // Must NOT reduce due!
      { paymentStatus: 'REVERSED', paymentAmountBdt: 4000 }, // Must NOT reduce due!
    ],
    returns: [
      { returnStatus: 'APPROVED', approvedAdjustmentBdt: 2000 },
      { returnStatus: 'REQUESTED', approvedAdjustmentBdt: 1500 }, // Under review, must NOT reduce due yet
    ],
  });

  // Opening = 5000
  // Total Purchases = 20000 + 15000 = 35000
  // Total Paid = 10000 (only COMPLETED)
  // Approved Returns = 2000
  // Outstanding Due = 5000 + 35000 - 10000 - 2000 = 28000
  assert.equal(summary.openingBalanceBdt, 5000);
  assert.equal(summary.totalPurchasesBdt, 35000);
  assert.equal(summary.totalPaidBdt, 10000);
  assert.equal(summary.totalApprovedReturnsBdt, 2000);
  assert.equal(summary.outstandingDueBdt, 28000);
  assert.equal(summary.pendingPaymentsCount, 1);
  assert.equal(summary.pendingPaymentsAmountBdt, 5000);
});

test('Dealer Management: Product receiving inventory rules - damaged units are rejected and do not enter stock', () => {
  // Case 1: Partial delivery with 2 damaged items
  const rcv1 = validateProductReceivingAction({
    orderedQuantity: 50,
    previouslyReceived: 10,
    newlyReceived: 20,
    damagedQuantity: 2,
  });

  assert.equal(rcv1.isValid, true);
  // Accepted = 20 - 2 = 18 units to be added to stock
  assert.equal(rcv1.acceptedQuantity, 18);
  assert.equal(rcv1.newTotalReceived, 30);
  assert.equal(rcv1.remainingQuantity, 20);
  assert.equal(rcv1.isFullyReceived, false);

  // Case 2: Invalid receiving (damaged > newlyReceived)
  const rcv2 = validateProductReceivingAction({
    orderedQuantity: 50,
    previouslyReceived: 30,
    newlyReceived: 5,
    damagedQuantity: 6,
  });
  assert.equal(rcv2.isValid, false);
  assert.equal(rcv2.acceptedQuantity, 0);

  // Case 3: Final delivery
  const rcv3 = validateProductReceivingAction({
    orderedQuantity: 50,
    previouslyReceived: 30,
    newlyReceived: 20,
    damagedQuantity: 0,
  });
  assert.equal(rcv3.isValid, true);
  assert.equal(rcv3.acceptedQuantity, 20);
  assert.equal(rcv3.remainingQuantity, 0);
  assert.equal(rcv3.isFullyReceived, true);
});

test('Dealer Management: Running ledger balance reconciliation and dealer input validation', () => {
  const ledger = calculateDealerRunningLedger([
    {
      transactionDate: '2026-10-01T10:00:00Z',
      transactionType: 'OPENING_BALANCE',
      description: 'Opening Balance for FY2026',
      debitBdt: 10000,
      creditBdt: 0,
    },
    {
      transactionDate: '2026-10-05T12:00:00Z',
      transactionType: 'PURCHASE',
      description: 'Purchase Order #PO-2026-001',
      debitBdt: 25000,
      creditBdt: 0,
    },
    {
      transactionDate: '2026-10-10T15:00:00Z',
      transactionType: 'PAYMENT',
      description: 'Bank Payment #PAY-2026-001',
      debitBdt: 0,
      creditBdt: 15000,
    },
    {
      transactionDate: '2026-10-15T11:00:00Z',
      transactionType: 'RETURN_ADJUSTMENT',
      description: 'Approved Return Credit #RET-2026-001',
      debitBdt: 0,
      creditBdt: 2000,
    },
  ]);

  // Entry 1: 10000
  assert.equal(ledger[0].runningBalanceBdt, 10000);
  // Entry 2: 10000 + 25000 = 35000
  assert.equal(ledger[1].runningBalanceBdt, 35000);
  // Entry 3: 35000 - 15000 = 20000
  assert.equal(ledger[2].runningBalanceBdt, 20000);
  // Entry 4: 20000 - 2000 = 18000
  assert.equal(ledger[3].runningBalanceBdt, 18000);

  // Validate Dealer Input
  const validCheck = validateDealerCreationInput({
    name: 'M/S Prime Electronics & Gadgets',
    phone: '01819223344',
    contactPerson: 'Zakir Hossain',
    areaCity: 'Chittagong',
    openingBalanceBdt: 5000,
  });
  assert.equal(validCheck.isValid, true);
  assert.equal(validCheck.sanitized.name, 'M/S Prime Electronics & Gadgets');
  assert.equal(validCheck.sanitized.phone, '01819223344');

  const invalidCheck = validateDealerCreationInput({
    name: '',
    phone: '123',
  });
  assert.equal(invalidCheck.isValid, false);
  assert.ok(invalidCheck.errors.name);
  assert.ok(invalidCheck.errors.phone);
});

test('Supplier Management: Purchase order totals math, tax, discount, and fee calculation', () => {
  const items = [
    { productName: 'Raw Leather Hides', orderedQuantity: 100, unitPurchaseCostBdt: 1500 },
    { productName: 'Brass Buckles', orderedQuantity: 500, unitPurchaseCostBdt: 40 },
  ];
  const totals = calculateSupplierOrderTotals(items, 5000, 2000, 1500);
  assert.equal(totals.subtotalBdt, 170000);
  assert.equal(totals.discountBdt, 5000);
  assert.equal(totals.shippingChargesBdt, 2000);
  assert.equal(totals.taxBdt, 1500);
  assert.equal(totals.grandTotalBdt, 168500);
  assert.equal(totals.items[0].subtotalBdt, 150000);
  assert.equal(totals.items[1].subtotalBdt, 20000);
});

test('Supplier Management: Overview statistics calculation and strict payable isolation', () => {
  const stats = computeSupplierOverviewStatistics({
    suppliers: [
      { id: 1, isArchived: false, openingBalanceBdt: 10000 },
      { id: 2, isArchived: false, openingBalanceBdt: 0 },
      { id: 3, isArchived: true, openingBalanceBdt: 5000 },
    ],
    purchaseOrders: [
      { status: 'ISSUED', grandTotalBdt: 100000 },
      { status: 'RECEIVED', grandTotalBdt: 150000 },
      { status: 'CANCELLED', grandTotalBdt: 50000 },
    ],
    payments: [
      { paymentStatus: 'COMPLETED', paymentAmountBdt: 120000 },
      { paymentStatus: 'PENDING', paymentAmountBdt: 30000 },
    ],
    returns: [
      { returnStatus: 'APPROVED', approvedAdjustmentBdt: 10000 },
      { returnStatus: 'REQUESTED', approvedAdjustmentBdt: 5000 },
    ],
  });

  assert.equal(stats.totalSuppliers, 3);
  assert.equal(stats.activeSuppliersCount, 2);
  assert.equal(stats.totalPurchaseValueBdt, 250000);
  assert.equal(stats.totalPaidBdt, 120000);
  assert.equal(stats.pendingPaymentsBdt, 30000);
  assert.equal(stats.totalOutstandingPayableBdt, 130000);
});

test('Supplier Management: Input validation for supplier creation', () => {
  const valid = validateSupplierCreationInput({
    companyName: 'Square Textiles Ltd',
    contactPerson: 'Kamrul Hasan',
    phone: '01711223344',
    supplierType: 'MANUFACTURER',
  });
  assert.equal(valid.isValid, true);
  assert.equal(valid.sanitized.companyName, 'Square Textiles Ltd');
  assert.equal(valid.sanitized.supplierType, 'MANUFACTURER');

  const invalid = validateSupplierCreationInput({
    companyName: '  ',
    phone: '123',
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.companyName);
  assert.ok(invalid.errors.phone);
});

test('Reseller Sidebar Navigation: Drop Shipper includes Partners, B2B Sourcing includes Reselling Permissions, Users excludes moved items, Settings includes Profile & Security', () => {
  // 1. Drop Shipper has Suppliers, OWN On Stock, Dealers, and Partners right below Dealers
  const dropItemsBn = getResellerSidebarSectionItems('dropShipper', 'bn');
  assert.deepEqual(
    dropItemsBn.map((i) => i.key),
    ['dropSuppliers', 'dropOnStock', 'dropDealers', 'partnersOverview']
  );
  assert.equal(dropItemsBn[3].label, 'পার্টনার্স');

  const dropItemsEn = getResellerSidebarSectionItems('dropShipper', 'en');
  assert.equal(dropItemsEn[3].label, 'Partners');

  // All 11 internal partner subtabs keep Drop Shipper and Partners sub-item active
  assert.equal(PARTNER_MANAGEMENT_SUBTABS.length, 11);
  for (const subTab of PARTNER_MANAGEMENT_SUBTABS) {
    assert.equal(isPartnerManagementSubTab(subTab), true);
    assert.equal(isResellerSidebarSubItemActive('partnersOverview', subTab), true);
    assert.equal(isResellerSidebarSectionActive('dropShipper', subTab), true);
  }

  // 2. B2B Sourcing includes Reselling Permissions (myPermissions)
  const b2bItemsBn = getResellerSidebarSectionItems('b2bSourcing', 'bn');
  assert.deepEqual(
    b2bItemsBn.map((i) => i.key),
    ['privateMarketplace', 'importedProducts', 'myPermissions']
  );
  assert.equal(b2bItemsBn[2].label, 'রিসেলিং পারমিশন');
  assert.equal(isResellerSidebarSectionActive('b2bSourcing', 'myPermissions'), true);

  // 3. Users has Customers, Customer Reviews, IP Address, and Block List (no myPermissions, no profileSecurity)
  const usersItemsBn = getResellerSidebarSectionItems('users', 'bn');
  assert.deepEqual(
    usersItemsBn.map((i) => i.key),
    ['customers', 'customerReviews', 'ipAddress', 'blockList']
  );
  assert.equal(usersItemsBn[2].label, 'আইপি অ্যাড্রেস');
  assert.equal(usersItemsBn[3].label, 'ব্লক লিস্ট');
  assert.equal(isResellerSidebarSectionActive('users', 'myPermissions'), false);
  assert.equal(isResellerSidebarSectionActive('users', 'profileSecurity'), false);
  assert.equal(isResellerSidebarSectionActive('users', 'customers'), true);
  assert.equal(isResellerSidebarSectionActive('users', 'ipAddress'), true);
  assert.equal(isResellerSidebarSectionActive('users', 'blockList'), true);

  // 4. Settings includes Profile & Security (profileSecurity)
  const settingsItemsBn = getResellerSidebarSectionItems('settings', 'bn');
  assert.deepEqual(
    settingsItemsBn.map((i) => i.key),
    ['storeSettings', 'themeDesign', 'storePolicies', 'subscription', 'profileSecurity']
  );
  assert.equal(settingsItemsBn[4].label, 'প্রোফাইল ও সিকিউরিটি');
  assert.equal(isResellerSidebarSectionActive('settings', 'profileSecurity'), true);
});

test('Courier Breakdown and Multi-Format Invoice Engine: Calculates 4 rates with circular geometry and supports 5 invoice formats', () => {
  const report = generateDetailedCourierPerformanceReport({
    phone: '01711223344',
    fraudRiskScore: 0.05,
  });

  // Overall rates should be non-negative and sum properly
  assert.ok(report.overallSuccessRate >= 80);
  assert.ok(report.overallCancelRate >= 0);
  assert.ok(report.overallUnsuccessRate >= 0);
  assert.ok(report.overallReturnRate >= 0);
  assert.equal(
    report.overallSuccessRate +
      report.overallCancelRate +
      report.overallUnsuccessRate +
      report.overallReturnRate,
    100
  );

  // Couriers list should contain Steadfast, Pathao, RedX, Paperfly, Sundarban
  assert.equal(report.couriers.length, 5);
  const keys = report.couriers.map((c) => c.courierKey);
  assert.deepEqual(keys, ['steadfast', 'pathao', 'redx', 'paperfly', 'sundarban']);

  // Check circular geometry arc calculation
  const arc = getCourierCircleArc(90, 15);
  assert.equal(arc.radius, 15);
  assert.ok(arc.circumference > 0);
  assert.ok(arc.strokeDasharray.includes(String(arc.circumference)));

  // Check 5 invoice format options
  assert.equal(INVOICE_FORMAT_OPTIONS.length, 5);
  const formatIds = INVOICE_FORMAT_OPTIONS.map((f) => f.id);
  assert.deepEqual(formatIds, ['STANDARD', 'LEGAL', 'THERMAL_POS', 'SHIPPING_LABEL', 'MINIMALIST']);

  // Check invoice reference prefixes
  assert.equal(formatInvoiceReference('#ORD-9021', 'STANDARD'), 'INV-ORD-9021');
  assert.equal(formatInvoiceReference('#ORD-9021', 'LEGAL'), 'LGL-INV-ORD-9021');
  assert.equal(formatInvoiceReference('#ORD-9021', 'THERMAL_POS'), 'POS-ORD-9021');
  assert.equal(formatInvoiceReference('#ORD-9021', 'SHIPPING_LABEL'), 'LBL-ORD-9021');
  assert.equal(formatInvoiceReference('#ORD-9021', 'MINIMALIST'), 'MIN-ORD-9021');
});

test('Reseller HR & Staff RBAC: Granular function modules, role templates, custom per-staff overrides, and tab enforcement', async () => {
  const {
    RESELLER_RBAC_MODULES,
    ALL_RESELLER_FEATURE_IDS,
    DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS,
    resolveResellerStaffFeaturePermissions,
    deriveResellerLegacyPermissionsFromFeatures,
    hasResellerTabAccess,
  } = await import('./businessRules.ts');

  // Verify exact 1-to-1 Reseller Sidebar serial order and module IDs (all 22 modules)
  const moduleIds = RESELLER_RBAC_MODULES.map((m) => m.id);
  assert.deepEqual(moduleIds, [
    'dashboard',
    'store_builder',
    'custom_domain',
    'orders',
    'products',
    'b2b_sourcing',
    'drop_shipper',
    'suppliers',
    'dealers',
    'categories_brands',
    'users',
    'hr_staff',
    'reports',
    'courier',
    'fraud_checker',
    'sms_bots',
    'accounting',
    'landing_pages',
    'services_hub',
    'tutorials',
    'loss_damage',
    'settings',
  ]);

  // Verify exact label for Product (#5) is 'প্রোডাক্ট' / 'Product'
  const productMod = RESELLER_RBAC_MODULES.find((m) => m.id === 'products');
  assert.equal(productMod?.labelBn, 'প্রোডাক্ট');
  assert.equal(productMod?.labelEn, 'Product');
  assert.ok(productMod?.features.some((f) => f.kind === 'page'));
  assert.ok(productMod?.features.some((f) => f.kind === 'action'));

  // Verify HR & Staff (#12) and Settings (#22) are separate modules
  const hrMod = RESELLER_RBAC_MODULES.find((m) => m.id === 'hr_staff');
  const settingsMod = RESELLER_RBAC_MODULES.find((m) => m.id === 'settings');
  assert.equal(hrMod?.labelBn, 'এইচআর ও স্টাফ');
  assert.equal(settingsMod?.labelBn, 'সেটিংস');
  assert.ok(ALL_RESELLER_FEATURE_IDS.length >= 90);

  // OWNER always receives all features
  const ownerFeats = resolveResellerStaffFeaturePermissions('OWNER', { MODERATOR: ['dashboard.access'] });
  assert.equal(ownerFeats.length, ALL_RESELLER_FEATURE_IDS.length);

  // Role templates resolve correctly for MODERATOR, MANAGER, ADMIN, EMPLOYEE
  assert.ok(DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS.EMPLOYEE.includes('orders.access'));
  assert.equal(DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS.EMPLOYEE.includes('custom_domain.add'), false);

  // Configured store role template overrides defaults
  const configuredEmployee = resolveResellerStaffFeaturePermissions('EMPLOYEE', {
    EMPLOYEE: ['dashboard.access', 'custom_domain.access', 'custom_domain.add'],
  });
  assert.equal(configuredEmployee.includes('custom_domain.add'), true);
  assert.equal(hasResellerTabAccess('EMPLOYEE', 'customDomain', configuredEmployee), true);
  assert.equal(hasResellerTabAccess('EMPLOYEE', 'orders', configuredEmployee), false);
  assert.equal(hasResellerTabAccess('EMPLOYEE', 'hrStaff', configuredEmployee), false);

  // Custom per-staff feature list takes precedence over role template (even when minimal/empty)
  const customMod = resolveResellerStaffFeaturePermissions(
    'MODERATOR',
    DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS,
    ['dashboard.access', 'orders.access', 'orders.confirm_ship']
  );
  assert.deepEqual(customMod, ['dashboard.access', 'orders.access', 'orders.confirm_ship']);
  assert.equal(hasResellerTabAccess('MODERATOR', 'overview', customMod), true);
  assert.equal(hasResellerTabAccess('MODERATOR', 'orders', customMod), true);
  assert.equal(hasResellerTabAccess('MODERATOR', 'themeDesign', customMod), false);
  assert.equal(hasResellerTabAccess('MODERATOR', 'customDomain', customMod), false);
  assert.equal(hasResellerTabAccess('MODERATOR', 'hrStaff', customMod), false);

  // Legacy permission derivation works cleanly for existing badges/audit trails
  const derived = deriveResellerLegacyPermissionsFromFeatures([
    'orders.access',
    'store_builder.header_footer',
    'hr.manage_staff',
  ]);
  assert.ok(derived.includes('manage_orders'));
  assert.ok(derived.includes('manage_store_settings'));
  assert.ok(derived.includes('manage_hr_staff'));
});

test('Order Source System: Normalizes WhatsApp, Messenger, Facebook, TikTok, Phone Call, Instagram, Storefront, and Landing Page sources', async () => {
  const {
    RESELLER_ORDER_SOURCES,
    normalizeOrderSourceKey,
    resolveOrderSourceMeta,
  } = await import('./businessRules.ts');

  const sourceIds = RESELLER_ORDER_SOURCES.map((s) => s.id);
  assert.ok(sourceIds.includes('WHATSAPP'));
  assert.ok(sourceIds.includes('MESSENGER'));
  assert.ok(sourceIds.includes('FACEBOOK'));
  assert.ok(sourceIds.includes('TIKTOK'));
  assert.ok(sourceIds.includes('PHONE_CALL'));
  assert.ok(sourceIds.includes('INSTAGRAM'));
  assert.ok(sourceIds.includes('STOREFRONT'));
  assert.ok(sourceIds.includes('LANDING_PAGE'));

  assert.equal(normalizeOrderSourceKey('whatsapp'), 'WHATSAPP');
  assert.equal(normalizeOrderSourceKey('Messenger'), 'MESSENGER');
  assert.equal(normalizeOrderSourceKey('facebook'), 'FACEBOOK');
  assert.equal(normalizeOrderSourceKey('tiktok'), 'TIKTOK');
  assert.equal(normalizeOrderSourceKey('call'), 'PHONE_CALL');
  assert.equal(normalizeOrderSourceKey('phone_call'), 'PHONE_CALL');
  assert.equal(normalizeOrderSourceKey(undefined, true), 'LANDING_PAGE');
  assert.equal(normalizeOrderSourceKey(undefined, false), 'STOREFRONT');

  const waOrder = {
    fulfillmentRecordsJson: JSON.stringify([
      { orderSource: 'WHATSAPP', orderSourceNote: '01711-Direct' },
    ]),
  };
  const waMeta = resolveOrderSourceMeta(waOrder, 'bn');
  assert.equal(waMeta.sourceKey, 'WHATSAPP');
  assert.equal(waMeta.orderSourceNote, '01711-Direct');
  assert.ok(waMeta.displayLabel.includes('হোয়াটসঅ্যাপ'));

  const ttOrder = {
    customerRequestJson: JSON.stringify({ orderSource: 'TIKTOK' }),
  };
  const ttMeta = resolveOrderSourceMeta(ttOrder, 'en');
  assert.equal(ttMeta.sourceKey, 'TIKTOK');
  assert.equal(ttMeta.displayLabel, 'TikTok');
});

test('Tutorials Module: Super Admin Tutorials label, 8 synced series lessons, and Seller Dashboard sync validation', async () => {
  const {
    ADMIN_RBAC_MODULES,
    DEFAULT_DEMO_TUTORIALS,
    validateTutorialInput,
    getTutorialsForReseller,
    parseTutorialDurationSeconds,
  } = await import('./businessRules.ts');

  const tutMod = ADMIN_RBAC_MODULES.find((m) => m.id === 'tutorials_hub');
  assert.ok(tutMod);
  assert.equal(tutMod.labelEn, 'Tutorials');

  assert.equal(DEFAULT_DEMO_TUTORIALS.length, 8);
  assert.equal(DEFAULT_DEMO_TUTORIALS[0].title, 'সিরিজ পরিচিতি');
  assert.equal(DEFAULT_DEMO_TUTORIALS[0].subtitleEn, 'Series overview');
  assert.equal(parseTutorialDurationSeconds('03:30'), 210);

  const created = validateTutorialInput({
    title: 'স্মার্ট কুরিয়ার ও অর্ডার ট্র্যাকিং গাইড',
    subtitleEn: 'Smart courier & order tracking',
    description: 'কীভাবে ১-ক্লিকে পার্সেল বুকিং ও লাইভ ট্র্যাকিং করবেন।',
    category: 'Order Management',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    durationText: '04:15',
    keyTakeawaysText: '১-ক্লিক কুরিয়ার বুকিং\nঅটোমেটিক ট্র্যাকিং লিংক',
    visibilityTarget: 'ALL_RESELLERS',
  });

  assert.equal(created.isValid, true);
  assert.ok(created.sanitized);
  assert.equal(created.sanitized.subtitleEn, 'Smart courier & order tracking');
  assert.equal(created.sanitized.durationSeconds, 255);
  assert.deepEqual(created.sanitized.keyTakeawaysBn, [
    '১-ক্লিক কুরিয়ার বুকিং',
    'অটোমেটিক ট্র্যাকিং লিংক',
  ]);

  const syncedList = [created.sanitized, ...DEFAULT_DEMO_TUTORIALS];
  const sellerVisible = getTutorialsForReseller(syncedList, 'usr_reseller_1');
  assert.equal(sellerVisible.length, 9);
  assert.equal(sellerVisible[0].title, 'স্মার্ট কুরিয়ার ও অর্ডার ট্র্যাকিং গাইড');
});

test('Marketplace Design System: Renames RBAC label, sanitizes 12 design modules, resolves Product Card buttons, and preserves Rich-Text copy-paste formatting', async () => {
  const {
    ADMIN_RBAC_MODULES,
    DEFAULT_MARKETPLACE_DESIGN,
    sanitizeMarketplaceDesign,
    resolveProductCardButtonConfig,
    sanitizeRichTextHtml,
  } = await import('./businessRules.ts');

  const mpMod = ADMIN_RBAC_MODULES.find((m) => m.id === 'marketplace_footer_cms');
  assert.ok(mpMod);
  assert.equal(mpMod.labelEn, 'Marketplace Design');
  assert.equal(mpMod.labelBn, 'মার্কেটপ্লেস ডিজাইন');

  const sanitized = sanitizeMarketplaceDesign({
    header: {
      ...DEFAULT_MARKETPLACE_DESIGN.header,
      logoText: 'ZAVORA LUXE',
      stickyHeader: true,
    },
    productCard: {
      ...DEFAULT_MARKETPLACE_DESIGN.productCard,
      preset: 'MINIMAL_LUXE',
      primaryButtonType: 'ORDER_NOW',
      primaryButtonTextEn: 'Order Now',
      primaryButtonTextBn: 'অর্ডার করুন',
      primaryButtonBgColor: '#be123c',
    },
    filtering: {
      ...DEFAULT_MARKETPLACE_DESIGN.filtering,
      minPriceLimit: 200,
      maxPriceLimit: 15000,
    },
  });

  assert.equal(sanitized.header.logoText, 'ZAVORA LUXE');
  assert.equal(sanitized.productCard.preset, 'MINIMAL_LUXE');
  assert.equal(sanitized.productCard.primaryButtonType, 'ORDER_NOW');
  assert.equal(sanitized.filtering.minPriceLimit, 200);
  assert.equal(sanitized.filtering.maxPriceLimit, 15000);
  assert.ok(sanitized.bodySections.length >= 9);
  assert.ok(sanitized.footerDesign.quickLinks.length >= 4);

  const btnCfgEn = resolveProductCardButtonConfig(sanitized.productCard, 'en');
  assert.equal(btnCfgEn.primaryLabel, 'Order Now');
  assert.equal(btnCfgEn.primaryType, 'ORDER_NOW');
  assert.equal(btnCfgEn.primaryBgColor, '#be123c');

  const btnCfgBn = resolveProductCardButtonConfig(sanitized.productCard, 'bn');
  assert.equal(btnCfgBn.primaryLabel, 'অর্ডার করুন');

  // Rich-Text HTML sanitizer: converts Markdown headings/bold/lists from ChatGPT and strips XSS scripts
  const pastedFromChatGpt = `### ১. ডেটা সংগ্রহ নীতি\nআমরা **গ্রাহকের গোপনীয়তা** রক্ষা করি।\n- নাম ও ফোন নম্বর\n- ডেলিভারি ঠিকানা\n<script>alert("xss")</script>`;
  const cleanHtml = sanitizeRichTextHtml(pastedFromChatGpt);
  assert.ok(cleanHtml.includes('<h3>১. ডেটা সংগ্রহ নীতি</h3>'));
  assert.ok(cleanHtml.includes('<strong>গ্রাহকের গোপনীয়তা</strong>'));
  assert.ok(cleanHtml.includes('<li>নাম ও ফোন নম্বর</li>'));
  assert.equal(cleanHtml.includes('<script>'), false);
});

test('Marketplace Filtering & Reset Engine: category aliases, real discountPercent, slider range, and complete 1-click reset', async () => {
  const {
    computeCatalogPriceBounds,
    createDefaultMarketplaceFilterState,
    resetMarketplaceFilters,
    hasActiveMarketplaceFilters,
    matchesMarketplaceCategory,
    resolveProductDiscountPercent,
    filterAndSortMarketplaceProducts,
  } = await import('./businessRules.ts');

  const sampleProducts = [
    {
      id: 1,
      publicCode: 'KXP-1001',
      title: 'Royal Indigo Zari Handloom Silk Panjabi',
      titleBn: 'রয়্যাল ইন্ডিগো জামদানি পাঞ্জাবি',
      category: 'Apparel',
      sku: 'KX-PNJ-001',
      description: 'Festive handloom panjabi',
      sellingPriceBdt: 3450,
      compareAtPriceBdt: 3900,
      discountPercent: 12,
      inStock: true,
      ratingAverage: 4.9,
      ratingCount: 40,
    },
    {
      id: 2,
      publicCode: 'KXP-1002',
      title: 'Dhakai Muslin Royal Plum Jamdani Saree',
      titleBn: 'ঢাকাই মসলিন জামদানি শাড়ি',
      category: 'Saree & Ethnic',
      sku: 'KX-SAR-002',
      description: 'Authentic handloom jamdani saree',
      sellingPriceBdt: 8900,
      compareAtPriceBdt: 9800,
      discountPercent: 9,
      inStock: true,
      ratingAverage: 4.9,
      ratingCount: 55,
    },
    {
      id: 3,
      publicCode: 'KXP-1003',
      title: 'Apex Heritage Full-Grain Cognac Leather Briefcase',
      titleBn: 'লেদার ব্রিফকেস',
      category: 'Leather Goods',
      sku: 'KX-BAG-003',
      description: 'Executive office leather bag',
      sellingPriceBdt: 5800,
      compareAtPriceBdt: 6200,
      discountPercent: 6,
      inStock: false,
      ratingAverage: 4.9,
      ratingCount: 20,
    },
    {
      id: 4,
      publicCode: 'KXP-1004',
      title: 'KenaX Sapphire Titanium Chronograph Watch',
      titleBn: 'ক্রোনোগ্রাফ ঘড়ি',
      category: 'Accessories',
      sku: 'KX-WCH-004',
      description: 'Stainless steel chronograph watch',
      sellingPriceBdt: 6900,
      compareAtPriceBdt: 7500,
      discountPercent: 8,
      inStock: true,
      ratingAverage: 4.7,
      ratingCount: 30,
    },
    {
      id: 9,
      publicCode: 'KXP-1009',
      title: 'Special Offer Organic Honey',
      titleBn: 'স্পেশাল অফার প্রোডাক্ট',
      category: 'Food & Grocery',
      sku: 'KX-FOD-009',
      description: 'Pure Sundarban honey',
      sellingPriceBdt: 990,
      compareAtPriceBdt: 1290,
      discountPercent: 23,
      inStock: true,
      ratingAverage: 4.8,
      ratingCount: 15,
    },
  ];

  // Category alias resolution: Apparel includes Saree & Ethnic; Accessories includes Leather Goods
  assert.equal(matchesMarketplaceCategory('Saree & Ethnic', 'Apparel'), true);
  assert.equal(matchesMarketplaceCategory('Leather Goods', 'Accessories'), true);
  assert.equal(matchesMarketplaceCategory('Food & Grocery', 'Food & Grocery'), true);
  assert.equal(matchesMarketplaceCategory('Electronics', 'Apparel'), false);

  // Catalog price bounds never clip expensive products
  const bounds = computeCatalogPriceBounds(
    [...sampleProducts, { sellingPriceBdt: 18200 }],
    15000,
    0
  );
  assert.equal(bounds.minLimit, 0);
  assert.equal(bounds.maxLimit, 18500);

  const defaultBounds = computeCatalogPriceBounds(sampleProducts, 15000, 0);
  assert.equal(defaultBounds.maxLimit, 15000);

  const defaultState = createDefaultMarketplaceFilterState(defaultBounds);
  assert.equal(hasActiveMarketplaceFilters(defaultState, defaultBounds), false);
  assert.equal(filterAndSortMarketplaceProducts(sampleProducts, defaultState).length, 5);

  // Apparel filter returns both Panjabi and Jamdani Saree
  const apparelFiltered = filterAndSortMarketplaceProducts(sampleProducts, {
    ...defaultState,
    selectedCategory: 'Apparel',
  });
  assert.equal(apparelFiltered.length, 2);

  // Discount filter reads exact discountPercent (10%+ matches 12% and 23%, excludes 9%, 8%, 6%)
  assert.equal(resolveProductDiscountPercent(sampleProducts[4]), 23);
  const discount10 = filterAndSortMarketplaceProducts(sampleProducts, {
    ...defaultState,
    minDiscount: 10,
  });
  assert.deepEqual(
    discount10.map((p) => p.id).sort((a, b) => a - b),
    [1, 9]
  );
  assert.equal(hasActiveMarketplaceFilters({ ...defaultState, minDiscount: 10 }, defaultBounds), true);

  // Price slider filter narrows properly & triggers hasActiveMarketplaceFilters
  const sliderState = { ...defaultState, minPrice: 3000, maxPrice: 6000 };
  assert.equal(hasActiveMarketplaceFilters(sliderState, defaultBounds), true);
  assert.deepEqual(
    filterAndSortMarketplaceProducts(sampleProducts, sliderState)
      .map((p) => p.id)
      .sort((a, b) => a - b),
    [1, 3]
  );

  // Heavy multi-filter combination narrows to 0 items, then Reset Filters restores everything cleanly
  const zeroResultState = {
    ...defaultState,
    searchQuery: 'Briefcase',
    selectedCategory: 'Accessories',
    minDiscount: 20,
    inStockOnly: true,
    minRating: 4.8,
    minPrice: 500,
    maxPrice: 1200,
    sortBy: 'price_desc' as const,
  };
  assert.equal(filterAndSortMarketplaceProducts(sampleProducts, zeroResultState).length, 0);
  assert.equal(hasActiveMarketplaceFilters(zeroResultState, defaultBounds), true);

  const restored = resetMarketplaceFilters(defaultBounds);
  assert.equal(hasActiveMarketplaceFilters(restored, defaultBounds), false);
  assert.equal(restored.searchQuery, '');
  assert.equal(restored.selectedCategory, 'ALL');
  assert.equal(restored.minDiscount, 0);
  assert.equal(restored.minPrice, 0);
  assert.equal(restored.maxPrice, 15000);
  assert.equal(restored.inStockOnly, false);
  assert.equal(restored.minRating, 0);
  assert.equal(restored.sortBy, 'popular');
  assert.equal(filterAndSortMarketplaceProducts(sampleProducts, restored).length, 5);
});

test('Audit Log Retention & Auto-Purge Cache: sanitizes 7-day policy, filters expired logs, and computes stats', async () => {
  const {
    sanitizeAuditLogRetentionPolicy,
    computeAuditLogCutoffDate,
    filterExpiredAuditLogIds,
    computeAuditLogStorageStats,
  } = await import('./businessRules');

  const sanitizedDefault = sanitizeAuditLogRetentionPolicy({});
  assert.equal(sanitizedDefault.autoPurgeEnabled, false);
  assert.equal(sanitizedDefault.retentionDays, 7);
  assert.equal(sanitizedDefault.lastPurgedCount, 0);

  const sanitizedCustom = sanitizeAuditLogRetentionPolicy({
    autoPurgeEnabled: true,
    retentionDays: 14,
    lastPurgedAt: '2026-11-10T10:00:00.000Z',
    lastPurgedCount: 25,
  });
  assert.equal(sanitizedCustom.autoPurgeEnabled, true);
  assert.equal(sanitizedCustom.retentionDays, 14);
  assert.equal(sanitizedCustom.lastPurgedCount, 25);

  const now = new Date('2026-11-18T00:00:00.000Z');
  const cutoff7 = computeAuditLogCutoffDate(7, now);
  assert.equal(cutoff7.toISOString(), '2026-11-11T00:00:00.000Z');

  const logs = [
    { id: 101, createdAt: '2026-11-01T12:00:00.000Z' }, // 17 days old -> expired
    { id: 102, createdAt: '2026-11-10T23:59:00.000Z' }, // just over 7 days -> expired
    { id: 103, createdAt: '2026-11-12T08:00:00.000Z' }, // 6 days old -> keep
    { id: 104, createdAt: '2026-11-17T18:00:00.000Z' }, // 6 hours old -> keep
  ];

  const expiredIds = filterExpiredAuditLogIds(logs, 7, now);
  assert.deepEqual(expiredIds, [101, 102]);

  const stats = computeAuditLogStorageStats(logs, 7, now);
  assert.equal(stats.totalCount, 4);
  assert.equal(stats.expiredCount, 2);
  assert.equal(stats.recentCount, 2);
  assert.equal(stats.retentionDays, 7);
});

test('Marketplace Hero Slide & Full-Image Banner Resolution: resolves displayMode, image fallback, and right promo box toggle', async () => {
  const {
    DEFAULT_MARKETPLACE_DESIGN,
    sanitizeMarketplaceDesign,
    resolveHeroSlideEffectiveConfig,
  } = await import('./businessRules');

  const sanitized = sanitizeMarketplaceDesign({
    hero: {
      ...DEFAULT_MARKETPLACE_DESIGN.hero,
      showRightPromoBox: false,
      fullImageMode: false,
      showSpotlightProducts: false,
      slides: [
        {
          ...DEFAULT_MARKETPLACE_DESIGN.hero.slides[0],
          desktopImageUrl: 'data:image/jpeg;base64,DESKTOP123',
          mobileImageUrl: '',
          displayMode: 'FULL_IMAGE_ONLY',
          imagePosition: 'background',
        },
        {
          ...DEFAULT_MARKETPLACE_DESIGN.hero.slides[1],
          desktopImageUrl: '',
          mobileImageUrl: 'data:image/jpeg;base64,MOBILE456',
          displayMode: 'TEXT_AND_IMAGE',
          imagePosition: 'left',
        },
      ],
    },
  });

  assert.equal(sanitized.hero.showRightPromoBox, false);
  assert.equal(sanitized.hero.slides[0].displayMode, 'FULL_IMAGE_ONLY');
  assert.equal(sanitized.hero.slides[1].displayMode, 'TEXT_AND_IMAGE');
  assert.equal(sanitized.hero.slides[1].imagePosition, 'left');

  const slide1Resolved = resolveHeroSlideEffectiveConfig(sanitized.hero, sanitized.hero.slides[0]);
  assert.equal(slide1Resolved.isFullImageMode, true);
  assert.equal(slide1Resolved.hasAnyImage, true);
  assert.equal(slide1Resolved.effectiveDesktopImg, 'data:image/jpeg;base64,DESKTOP123');
  assert.equal(slide1Resolved.effectiveMobileImg, 'data:image/jpeg;base64,DESKTOP123');
  assert.equal(slide1Resolved.showRightPromoBox, false);
  assert.equal(slide1Resolved.showSpotlightProducts, false);

  const slide2Resolved = resolveHeroSlideEffectiveConfig(
    { ...sanitized.hero, showRightPromoBox: true, showSpotlightProducts: true },
    sanitized.hero.slides[1]
  );
  assert.equal(slide2Resolved.isFullImageMode, false);
  assert.equal(slide2Resolved.effectiveDesktopImg, 'data:image/jpeg;base64,MOBILE456');
  assert.equal(slide2Resolved.effectiveMobileImg, 'data:image/jpeg;base64,MOBILE456');
  assert.equal(slide2Resolved.showRightPromoBox, true);
  assert.equal(slide2Resolved.showSpotlightProducts, true);
  assert.equal(slide2Resolved.imagePosition, 'left');
});

test('Prompt 1 Role System & Permission Lock: normalizes roles, maps Bangla badges & dashboard routes, and locks demo dashboard access', async () => {
  const {
    normalizeAppRole,
    getRoleBadgeBn,
    getRoleDashboardRoute,
    isDemoLockedAccount,
  } = await import('./businessRules.ts');
  const { hashPassword, verifyPassword } = await import('./password.ts');

  // Role normalization
  assert.equal(normalizeAppRole(undefined), 'customer');
  assert.equal(normalizeAppRole(null), 'customer');
  assert.equal(normalizeAppRole(''), 'customer');
  assert.equal(normalizeAppRole('unknown_role'), 'customer');
  assert.equal(normalizeAppRole('CUSTOMER'), 'customer');
  assert.equal(normalizeAppRole('seller'), 'seller');
  assert.equal(normalizeAppRole('SELLER'), 'seller');
  assert.equal(normalizeAppRole('RESELLER'), 'reseller');
  assert.equal(normalizeAppRole('reseller'), 'reseller');
  assert.equal(normalizeAppRole('ADMIN'), 'admin');
  assert.equal(normalizeAppRole('SUPER_ADMIN'), 'admin');
  assert.equal(normalizeAppRole('ADMINISTRATOR'), 'admin');
  assert.equal(normalizeAppRole('MODERATOR'), 'admin');
  assert.equal(normalizeAppRole('FINANCE_VIEWER'), 'admin');
  assert.equal(normalizeAppRole('READ_ONLY_AUDITOR'), 'admin');
  assert.equal(normalizeAppRole('MANAGER'), 'admin');
  assert.equal(normalizeAppRole('EMPLOYEE'), 'admin');

  // Bangla role badges
  assert.equal(getRoleBadgeBn('customer'), 'কাস্টমার');
  assert.equal(getRoleBadgeBn('seller'), 'সেলার');
  assert.equal(getRoleBadgeBn('reseller'), 'রিসেলার');
  assert.equal(getRoleBadgeBn('SUPER_ADMIN'), 'অ্যাডমিন');

  // Dashboard routes ('/' for customer/guest)
  assert.equal(getRoleDashboardRoute('customer'), '/');
  assert.equal(getRoleDashboardRoute('seller'), '/seller');
  assert.equal(getRoleDashboardRoute('reseller'), '/reseller');
  assert.equal(getRoleDashboardRoute('SUPER_ADMIN'), '/admin');

  // Demo account lock check
  assert.equal(isDemoLockedAccount({ uid: 'usr_reseller_dhaka' }), true);
  assert.equal(isDemoLockedAccount({ email: 'reseller@kenaxhub.bd' }), true);
  assert.equal(isDemoLockedAccount({ email: 'RESELLER@KENAXHUB.BD' }), true);
  assert.equal(isDemoLockedAccount({ uid: 'usr_real_seller', email: 'real@zavora.bd' }), false);

  // Password hashing rejects empty/wrong passwords and verifies real hashes
  const hashed = hashPassword('ZavoraStrong#2026');
  assert.ok(hashed.startsWith('scrypt$'));
  assert.equal(verifyPassword('ZavoraStrong#2026', hashed), true);
  assert.equal(verifyPassword('wrong-password', hashed), false);
  assert.equal(verifyPassword('', hashed), false);
  assert.equal(verifyPassword('anything', ''), false);
  assert.equal(verifyPassword('anything', null), false);
});

test('Prompt 2: BD mobile validation, email validation, and unique store slug generation', async () => {
  const {
    BANGLADESH_DISTRICTS,
    normalizeBdMobileNumber,
    validateEmailFormat,
    generateStoreSlugBase,
    resolveUniqueStoreSlug,
  } = await import('./businessRules.ts');

  assert.equal(BANGLADESH_DISTRICTS.length, 64);

  // Valid BD mobile formats
  assert.equal(normalizeBdMobileNumber('01712345678'), '01712345678');
  assert.equal(normalizeBdMobileNumber('+8801812345678'), '01812345678');
  assert.equal(normalizeBdMobileNumber('8801911-223344'), '01911223344');

  // Invalid BD mobile formats
  assert.equal(normalizeBdMobileNumber('01212345678'), null);
  assert.equal(normalizeBdMobileNumber('0171234567'), null);
  assert.equal(normalizeBdMobileNumber('017123456789'), null);

  // Email validation
  assert.equal(validateEmailFormat('Seller@Zavora.bd'), 'seller@zavora.bd');
  assert.equal(validateEmailFormat('invalid-email'), null);
  assert.equal(validateEmailFormat('no-domain@test'), null);

  // Slug generation & collision suffixes
  assert.equal(generateStoreSlugBase('Dhaka Fashion House!'), 'dhaka-fashion-house');
  assert.equal(generateStoreSlugBase('  ঢাকা স্টোর  '), 'zavora-store');
  assert.equal(
    resolveUniqueStoreSlug('Amina Boutique', ['other-store']),
    'amina-boutique'
  );
  assert.equal(
    resolveUniqueStoreSlug('Amina Boutique', ['amina-boutique']),
    'amina-boutique-2'
  );
  assert.equal(
    resolveUniqueStoreSlug('Amina Boutique', ['amina-boutique', 'amina-boutique-2']),
    'amina-boutique-3'
  );
});

test('Prompt 4: marketplace toggle eligibility and Bangla sales channel pricing validation', async () => {
  const { validateSalesChannelPricing } = await import('./businessRules.ts');

  // Marketplace toggle OFF or omitted rejects eligibility
  const toggleOff = isProductEligibleForCustomerMarketplace({
    product: {
      id: 11,
      ownerUid: 'usr_1',
      storeId: 1,
      productType: 'RESELLER_OWNED',
      publicationStatus: 'PUBLISHED',
      showOnMarketplace: false,
      sellingPriceBdt: 1200,
      stockQuantity: 10,
    },
    owner: { uid: 'usr_1', accountStatus: 'APPROVED' },
    store: { id: 1, status: 'PUBLISHED' },
  });
  assert.equal(toggleOff.eligible, false);
  assert.equal(toggleOff.reason, 'MARKETPLACE_TOGGLE_OFF');

  const toggleOmitted = isProductEligibleForCustomerMarketplace({
    product: {
      id: 12,
      ownerUid: 'usr_1',
      storeId: 1,
      productType: 'RESELLER_OWNED',
      publicationStatus: 'PUBLISHED',
      sellingPriceBdt: 1200,
      stockQuantity: 10,
    },
    owner: { uid: 'usr_1', accountStatus: 'APPROVED' },
    store: { id: 1, status: 'PUBLISHED' },
  });
  assert.equal(toggleOmitted.eligible, false);
  assert.equal(toggleOmitted.reason, 'MARKETPLACE_TOGGLE_OFF');

  const toggleOn = isProductEligibleForCustomerMarketplace({
    product: {
      id: 13,
      ownerUid: 'usr_1',
      storeId: 1,
      productType: 'RESELLER_OWNED',
      publicationStatus: 'PUBLISHED',
      showOnMarketplace: true,
      marketplaceApprovalStatus: 'APPROVED',
      sellingPriceBdt: 1200,
      stockQuantity: 10,
    },
    owner: { uid: 'usr_1', accountStatus: 'APPROVED' },
    store: { id: 1, status: 'PUBLISHED' },
  });
  assert.equal(toggleOn.eligible, true);

  // Selling price <= 0 rejected with Bangla error
  const zeroSelling = validateSalesChannelPricing({
    sellingPriceBdt: 0,
    showOnMarketplace: false,
    resellEnabled: false,
  });
  assert.equal(zeroSelling.valid, false);
  assert.equal(zeroSelling.field, 'sellingPriceBdt');
  assert.equal(zeroSelling.error, 'বিক্রয় মূল্য অবশ্যই ০-এর বেশি হতে হবে।');

  // Resell ON without valid reseller price rejected
  const missingResellerPrice = validateSalesChannelPricing({
    sellingPriceBdt: 1000,
    resellEnabled: true,
    resellerPriceBdt: '',
    maxSellingPriceBdt: 1500,
  });
  assert.equal(missingResellerPrice.valid, false);
  assert.equal(missingResellerPrice.field, 'resellerPriceBdt');

  // Resell ON with max selling price <= reseller price rejected
  const invalidMaxPrice = validateSalesChannelPricing({
    sellingPriceBdt: 1000,
    resellEnabled: true,
    resellerPriceBdt: 600,
    maxSellingPriceBdt: 600,
  });
  assert.equal(invalidMaxPrice.valid, false);
  assert.equal(invalidMaxPrice.field, 'maxSellingPriceBdt');

  // Valid resell OFF
  const validOff = validateSalesChannelPricing({
    sellingPriceBdt: 850,
    showOnMarketplace: true,
    resellEnabled: false,
    resellerPriceBdt: '',
    maxSellingPriceBdt: '',
  });
  assert.equal(validOff.valid, true);
  assert.equal(validOff.sellingPriceBdt, 850);
  assert.equal(validOff.showOnMarketplace, true);
  assert.equal(validOff.resellEnabled, false);
  assert.equal(validOff.resellerPriceBdt, null);
  assert.equal(validOff.maxSellingPriceBdt, null);

  // Valid resell ON
  const validOn = validateSalesChannelPricing({
    sellingPriceBdt: 1200,
    showOnMarketplace: false,
    resellEnabled: true,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(validOn.valid, true);
  assert.equal(validOn.resellEnabled, true);
  assert.equal(validOn.resellerPriceBdt, 500);
  assert.equal(validOn.maxSellingPriceBdt, 900);
});

test('Prompt 5: Customer marketplace requires admin APPROVED listing status', () => {
  for (const status of ['NOT_SUBMITTED', 'PENDING', 'REJECTED', undefined]) {
    const res = isProductEligibleForCustomerMarketplace({
      product: {
        id: 501,
        ownerUid: 'usr_seller_1',
        storeId: 10,
        productType: 'RESELLER_OWNED',
        publicationStatus: 'PUBLISHED',
        showOnMarketplace: true,
        marketplaceApprovalStatus: status,
        sellingPriceBdt: 1450,
        stockQuantity: 5,
      },
      owner: { uid: 'usr_seller_1', accountStatus: 'APPROVED' },
      store: { id: 10, status: 'PUBLISHED' },
    });
    assert.equal(res.eligible, false);
    assert.equal(res.reason, 'MARKETPLACE_NOT_APPROVED');
  }

  const approved = isProductEligibleForCustomerMarketplace({
    product: {
      id: 502,
      ownerUid: 'usr_seller_1',
      storeId: 10,
      productType: 'RESELLER_OWNED',
      publicationStatus: 'PUBLISHED',
      showOnMarketplace: true,
      marketplaceApprovalStatus: 'APPROVED',
      sellingPriceBdt: 1450,
      stockQuantity: 5,
    },
    owner: { uid: 'usr_seller_1', accountStatus: 'APPROVED' },
    store: { id: 10, status: 'PUBLISHED' },
  });
  assert.equal(approved.eligible, true);
});

test('Prompt 5: sanitizeProductForCustomerMarketplace hides seller identity and uses honest review counts', () => {
  const noReviewProduct = sanitizeProductForCustomerMarketplace({
    id: 77,
    ownerUid: 'usr_secret_seller',
    storeId: 88,
    storeName: 'Secret Store BD',
    storeSlug: 'secret-store-bd',
    ownerPhone: '01711223344',
    ownerEmail: 'secret@example.com',
    title: 'Cotton Polo Shirt',
    sku: 'MY-SECRET-SKU',
    sellingPriceBdt: 650,
    stockQuantity: 12,
    reviewsJson: '[]',
  });
  assert.equal(noReviewProduct.publicCode, 'ZVR-1077');
  assert.equal(noReviewProduct.ratingAverage, 0);
  assert.equal(noReviewProduct.ratingCount, 0);
  assert.equal(Object.prototype.hasOwnProperty.call(noReviewProduct, 'ownerUid'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(noReviewProduct, 'storeName'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(noReviewProduct, 'storeSlug'), false);
  assert.equal(JSON.stringify(noReviewProduct).includes('Secret Store'), false);
  assert.equal(JSON.stringify(noReviewProduct).includes('01711223344'), false);
  assert.equal(JSON.stringify(noReviewProduct).includes('secret@example.com'), false);

  const reviewedProduct = sanitizeProductForCustomerMarketplace({
    id: 78,
    ownerUid: 'usr_secret_seller',
    storeId: 88,
    title: 'Silk Panjabi',
    sellingPriceBdt: 2200,
    stockQuantity: 4,
    reviewsJson: JSON.stringify([
      { rating: 5, comment: 'Excellent', customerName: 'Karim' },
      { rating: 4, comment: 'Good', customerName: 'Rahim' },
    ]),
  });
  assert.equal(reviewedProduct.ratingCount, 2);
  assert.equal(reviewedProduct.ratingAverage, 4.5);
});

test('Prompt 5: containsBlockedContactInfo blocks phone, Bengali digits, WhatsApp/Telegram, and email while allowing normal chat', () => {
  assert.equal(containsBlockedContactInfo('Call me 01712345678').blocked, true);
  assert.equal(containsBlockedContactInfo('Number: +880 1812-345678').blocked, true);
  assert.equal(containsBlockedContactInfo('আমার নম্বর ০১৭১২৩৪৫৬৭৮').blocked, true);
  assert.equal(containsBlockedContactInfo('Chat on wa.me/8801712345678').blocked, true);
  assert.equal(containsBlockedContactInfo('whatsapp me please').blocked, true);
  assert.equal(containsBlockedContactInfo('join t.me/myshop').blocked, true);
  assert.equal(containsBlockedContactInfo('email me at buyer@example.com').blocked, true);

  assert.equal(containsBlockedContactInfo('সাইজ L আছে কি?').blocked, false);
  assert.equal(containsBlockedContactInfo('দাম ৫০০ টাকা, ডেলিভারি কবে পাবো?').blocked, false);
  assert.equal(containsBlockedContactInfo('Is this cotton fabric?').blocked, false);
});

test('Prompt 6: Reseller profit, deduplication, safe URLs, gallery parsing, timestamps, and home config sanitization', () => {
  assert.equal(computeResellerProfit(500, 900), 400);
  assert.equal(computeResellerProfit(900, 500), 0);
  assert.equal(computeResellerProfit(undefined, 500), 500);

  assert.equal(sanitizeSafeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeHttpUrl('data:text/html,hi'), '');
  assert.equal(sanitizeSafeHttpUrl('//evil.com/x'), '');
  assert.equal(sanitizeSafeHttpUrl('https://zavora.com/a.jpg'), 'https://zavora.com/a.jpg');
  assert.equal(sanitizeSafeHttpUrl('/assets/banner.jpg'), '/assets/banner.jpg');

  const gallery = parseResellerCatalogGallery(
    'https://example.com/1.jpg',
    JSON.stringify([
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
      'javascript:alert(1)',
      { url: 'https://example.com/3.jpg' },
    ])
  );
  assert.deepEqual(gallery, [
    'https://example.com/1.jpg',
    'https://example.com/2.jpg',
    'https://example.com/3.jpg',
  ]);

  const deduped = deduplicateCatalogItems([
    { catalogKey: 'rp-1', id: 1 },
    { catalogKey: 'rp-1', id: 1 },
    { catalogKey: 'mp-1', id: 1 },
  ]);
  assert.equal(deduped.length, 2);
  assert.deepEqual(
    deduped.map((d) => d.catalogKey),
    ['rp-1', 'mp-1']
  );

  assert.equal(formatTimeAgoBn(new Date(Date.now() - 10 * 1000)), 'এইমাত্র');
  assert.equal(formatTimeAgoBn(new Date(Date.now() - 5 * 60 * 1000)), '5 মিনিট আগে');
  assert.equal(formatTimeAgoBn('invalid-date'), 'এইমাত্র');

  const homeCfg = sanitizeResellerHomeConfig({
    heroBanners: [{ id: 'b1', title: 'Eid Offer', imageUrl: 'javascript:bad', subtitle: 'Save' }],
    noticeText: 'Notice!',
    facebookUrl: 'https://facebook.com/zavora',
    telegramUrl: 'javascript:alert(1)',
  });
  assert.equal(homeCfg.heroBanners[0].imageUrl, '');
  assert.equal(homeCfg.facebookUrl, 'https://facebook.com/zavora');
  assert.equal(homeCfg.telegramUrl, '');
  assert.equal(homeCfg.noticeText, 'Notice!');
});

test('Prompt 7: validateResellerLinkSellingPrice enforces strict bounds and computes profit', () => {
  const equalToReseller = validateResellerLinkSellingPrice({
    sellingPriceBdt: 500,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(equalToReseller.valid, false);
  assert.ok(equalToReseller.error?.includes('রিসেলার প্রাইস'));

  const belowReseller = validateResellerLinkSellingPrice({
    sellingPriceBdt: 400,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(belowReseller.valid, false);

  const aboveMax = validateResellerLinkSellingPrice({
    sellingPriceBdt: 950,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(aboveMax.valid, false);
  assert.ok(aboveMax.error?.includes('সর্বোচ্চ বিক্রয় মূল্য'));

  const zeroPrice = validateResellerLinkSellingPrice({
    sellingPriceBdt: 0,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(zeroPrice.valid, false);

  const validAtMax = validateResellerLinkSellingPrice({
    sellingPriceBdt: 900,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(validAtMax.valid, true);
  assert.equal(validAtMax.sellingPriceBdt, 900);
  assert.equal(validAtMax.profitBdt, 400);

  const validMid = validateResellerLinkSellingPrice({
    sellingPriceBdt: 750,
    resellerPriceBdt: 500,
    maxSellingPriceBdt: 900,
  });
  assert.equal(validMid.valid, true);
  assert.equal(validMid.profitBdt, 250);
});

test('Prompt 7: resolveEffectiveResellPermission handles PUBLISHED, ALLOWED, REVOKED, and global toggle', () => {
  // Unpublished product is never permitted even with global resellEnabled or ALLOWED grant
  assert.deepEqual(
    resolveEffectiveResellPermission({
      product: { publicationStatus: 'DRAFT', resellEnabled: true, resellerPriceBdt: 500, maxSellingPriceBdt: 900 },
      grant: { status: 'ALLOWED', resellerPriceBdt: 450, maxSellingPriceBdt: 850 },
    }),
    { permitted: false, revoked: false, resellerPriceBdt: 0, maxSellingPriceBdt: 0 }
  );

  // Published + global resellEnabled
  assert.deepEqual(
    resolveEffectiveResellPermission({
      product: { publicationStatus: 'PUBLISHED', resellEnabled: true, resellerPriceBdt: 500, maxSellingPriceBdt: 900 },
    }),
    { permitted: true, revoked: false, resellerPriceBdt: 500, maxSellingPriceBdt: 900 }
  );

  // Single reseller ALLOWED grant enables non-permitted product
  assert.deepEqual(
    resolveEffectiveResellPermission({
      product: { publicationStatus: 'PUBLISHED', resellEnabled: false, resellerPriceBdt: 0, maxSellingPriceBdt: 0 },
      grant: { status: 'ALLOWED', resellerPriceBdt: 300, maxSellingPriceBdt: 600 },
    }),
    { permitted: true, revoked: false, resellerPriceBdt: 300, maxSellingPriceBdt: 600 }
  );

  // REVOKED grant overrides global resellEnabled
  assert.deepEqual(
    resolveEffectiveResellPermission({
      product: { publicationStatus: 'PUBLISHED', resellEnabled: true, resellerPriceBdt: 500, maxSellingPriceBdt: 900 },
      grant: { status: 'REVOKED' },
    }),
    { permitted: false, revoked: true, resellerPriceBdt: 0, maxSellingPriceBdt: 0 }
  );

  // Non-permitted with no grant
  assert.deepEqual(
    resolveEffectiveResellPermission({
      product: { publicationStatus: 'PUBLISHED', resellEnabled: false, resellerPriceBdt: 500, maxSellingPriceBdt: 900 },
    }),
    { permitted: false, revoked: false, resellerPriceBdt: 0, maxSellingPriceBdt: 0 }
  );
});

test('Prompt 8: deriveCityZoneFromDistrict maps Dhaka inside and Gazipur/Chattogram outside', () => {
  assert.equal(deriveCityZoneFromDistrict('Dhaka'), 'INSIDE_DHAKA');
  assert.equal(deriveCityZoneFromDistrict('  dhaka '), 'INSIDE_DHAKA');
  assert.equal(deriveCityZoneFromDistrict('Gazipur'), 'OUTSIDE_DHAKA');
  assert.equal(deriveCityZoneFromDistrict('Chattogram'), 'OUTSIDE_DHAKA');
  assert.equal(deriveCityZoneFromDistrict('Narayanganj'), 'OUTSIDE_DHAKA');
});

test('Prompt 8: validateCustomerCouponCode validates real rules and rejects invalid codes honestly', () => {
  const z10 = validateCustomerCouponCode('zavora10', 1000, 130);
  assert.equal(z10.valid, true);
  assert.equal(z10.discountBdt, 100);

  const wLow = validateCustomerCouponCode('WELCOME100', 500, 130);
  assert.equal(wLow.valid, false);
  assert.ok(wLow.errorBn && wLow.errorBn.includes('WELCOME100'));

  const wOk = validateCustomerCouponCode('WELCOME100', 1200, 130);
  assert.equal(wOk.valid, true);
  assert.equal(wOk.discountBdt, 100);

  const fsOk = validateCustomerCouponCode('FREESHIP', 1600, 130);
  assert.equal(fsOk.valid, true);
  assert.equal(fsOk.freeShipping, true);

  const bad = validateCustomerCouponCode('FAKE999', 5000, 130);
  assert.equal(bad.valid, false);
  assert.equal(bad.discountBdt, 0);
  assert.ok(bad.errorBn && bad.errorBn.includes('FAKE999'));
});

test('Prompt 8: computeOrderCustomerReport calculates counts, success rate, risk flag, and duplicate active orders', () => {
  const report = computeOrderCustomerReport(
    [
      { orderNumber: 'ZVR-1', orderStatus: 'DELIVERED', itemsSnapshotJson: JSON.stringify([{ productId: 10 }]) },
      { orderNumber: 'ZVR-2', orderStatus: 'RETURNED', itemsSnapshotJson: JSON.stringify([{ productId: 10 }]) },
      { orderNumber: 'ZVR-3', orderStatus: 'CANCELLED', itemsSnapshotJson: JSON.stringify([{ productId: 11 }]) },
      { orderNumber: 'ZVR-4', orderStatus: 'PLACED', itemsSnapshotJson: JSON.stringify([{ sourceProductId: 99 }]) },
    ],
    [99]
  );
  assert.equal(report.totalOrders, 4);
  assert.equal(report.deliveredCount, 1);
  assert.equal(report.returnedCount, 1);
  assert.equal(report.cancelledCount, 1);
  assert.equal(report.activeCount, 1);
  assert.equal(report.successRatePercent, 33);
  assert.equal(report.isHighRisk, true);
  assert.equal(report.orderLevel, 'RISKY');
  assert.equal(report.duplicateActiveOrders.length, 1);
  assert.equal(report.duplicateActiveOrders[0].orderNumber, 'ZVR-4');
});

test('Prompt 8: routeUnifiedCustomerCheckoutToResellerSuborders preserves Gazipur, splits multi-store delivery, rejects invalid coupon, and omits KenaX text', () => {
  const catalogMap = new Map([
    [
      1,
      {
        id: 1,
        ownerUid: 'seller_a',
        storeId: 101,
        title: 'Shirt A',
        sku: 'SKU-A',
        productType: 'PHYSICAL',
        sellingPriceBdt: 600,
        costPriceBdt: 400,
        stockQuantity: 10,
        commissionRatePercent: 0,
        eligibleForPublicSale: true,
      },
    ],
    [
      2,
      {
        id: 2,
        ownerUid: 'seller_b',
        storeId: 102,
        title: 'Pant B',
        sku: 'SKU-B',
        productType: 'PHYSICAL',
        sellingPriceBdt: 800,
        costPriceBdt: 500,
        stockQuantity: 10,
        commissionRatePercent: 0,
        eligibleForPublicSale: true,
      },
    ],
  ]);

  const invalidCouponResult = routeUnifiedCustomerCheckoutToResellerSuborders({
    customerOrderNumber: 'ZVR-2026-TEST-1',
    cartItems: [{ productId: 1, quantity: 1 }],
    authorizedCatalogMap: catalogMap,
    customerName: 'Test Buyer',
    customerPhone: '01711112222',
    shippingAddress: 'Tongi Station Road',
    district: 'Gazipur',
    thanaArea: 'Tongi',
    cityZone: 'OUTSIDE_DHAKA',
    paymentMethod: 'COD',
    couponCode: 'NOTREAL',
    splitDeliveryPerStore: true,
  });
  assert.equal(invalidCouponResult.ok, false);
  assert.equal(invalidCouponResult.errorCode, 'INVALID_COUPON');

  const multiResult = routeUnifiedCustomerCheckoutToResellerSuborders({
    customerOrderNumber: 'ZVR-2026-TEST-2',
    cartItems: [
      { productId: 1, quantity: 1 },
      { productId: 2, quantity: 1 },
    ],
    authorizedCatalogMap: catalogMap,
    customerName: 'Test Buyer',
    customerPhone: '01711112222',
    shippingAddress: 'Tongi Station Road',
    district: 'Gazipur',
    thanaArea: 'Tongi',
    cityZone: 'INSIDE_DHAKA', // Deliberately wrong client value — must be overridden by Gazipur!
    paymentMethod: 'COD',
    deliveryInsideDhakaBdt: 70,
    deliveryOutsideDhakaBdt: 130,
    splitDeliveryPerStore: true,
  });
  assert.equal(multiResult.ok, true);
  assert.ok(multiResult.customerOrderView);
  assert.ok(multiResult.internalSuborders);
  assert.equal(multiResult.customerOrderView.district, 'Gazipur');
  assert.equal(multiResult.customerOrderView.thanaArea, 'Tongi');
  assert.equal(multiResult.customerOrderView.cityZone, 'OUTSIDE_DHAKA');
  assert.equal(multiResult.internalSuborders.length, 2);
  assert.equal(multiResult.customerOrderView.shippingChargeBdt, 260);
  assert.equal(multiResult.customerOrderView.subtotalBdt, 1400);
  assert.equal(multiResult.customerOrderView.totalAmountBdt, 1660);
  assert.ok(multiResult.customerOrderView.storeParcels && multiResult.customerOrderView.storeParcels.length === 2);
  assert.ok(!JSON.stringify(multiResult.customerOrderView).toLowerCase().includes('kenax'));
});

test('Prompt 9: forward-only status flow, permissions, partial settlement, report, sales dashboard, duplicate check, and customer tracking match', () => {
  // 1. Forward-only progression + Hold/Resume + Redelivery + backward rejection
  assert.equal(normalizeOrderStatusKey('HANDED_TO_COURIER'), 'SHIPPED');
  const flow = [
    'PLACED',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
  ];
  for (let i = 0; i < flow.length - 1; i++) {
    const res = validateOrderStatusTransition({ currentStatus: flow[i], nextStatus: flow[i + 1] });
    assert.equal(res.valid, true, `Expected ${flow[i]} -> ${flow[i + 1]} to succeed`);
  }
  // Backward strictly forbidden
  assert.equal(validateOrderStatusTransition({ currentStatus: 'PROCESSING', nextStatus: 'CONFIRMED' }).valid, false);
  assert.equal(validateOrderStatusTransition({ currentStatus: 'IN_COURIER', nextStatus: 'PROCESSING' }).valid, false);
  assert.equal(validateOrderStatusTransition({ currentStatus: 'DELIVERED', nextStatus: 'OUT_FOR_DELIVERY' }).valid, false);

  // Hold / Resume
  assert.equal(validateOrderStatusTransition({ currentStatus: 'CONFIRMED', nextStatus: 'ON_HOLD' }).valid, true);
  assert.equal(validateOrderStatusTransition({ currentStatus: 'ON_HOLD', nextStatus: 'CONFIRMED', preHoldStatus: 'CONFIRMED' }).valid, true);
  assert.ok(getAllowedNextStatuses('ON_HOLD', 'PROCESSING').includes('PROCESSING'));

  // Redelivery
  assert.equal(validateOrderStatusTransition({ currentStatus: 'RETURNED', nextStatus: 'REDELIVERY' }).valid, true);
  assert.equal(validateOrderStatusTransition({ currentStatus: 'REDELIVERY', nextStatus: 'OUT_FOR_DELIVERY' }).valid, true);

  // 2. Permissions & source badge resolution
  const manualResellOrder = {
    orderType: 'MANUAL_RESELL',
    resellerUid: 'res_1',
    fulfillmentOwnerUid: 'seller_1',
  };
  const resellerView = resolveOrderPermissionsAndSource({
    order: manualResellOrder,
    actorUid: 'res_1',
    actorRole: 'reseller',
  });
  assert.equal(resellerView.orderSourceType, 'RESELL_ORDER');
  assert.equal(resellerView.orderSourceLabelBn, 'রিসেল অর্ডার');
  assert.equal(resellerView.canManageStatus, false);
  assert.equal(resellerView.canEditTracking, false);
  assert.equal(resellerView.isPlacingResellerOnly, true);

  const sellerView = resolveOrderPermissionsAndSource({
    order: manualResellOrder,
    actorUid: 'seller_1',
    actorRole: 'seller',
  });
  assert.equal(sellerView.canManageStatus, true);
  assert.equal(sellerView.canEditTracking, true);
  assert.equal(sellerView.fulfillmentOwnerUid, 'seller_1');

  // 3. Partial settlement calculates on delivered items only
  const partial = computePartialOrderSettlement({
    shippingChargeBdt: 120,
    discountBdt: 0,
    advanceDeliveryPaidBdt: 120,
    items: [
      { productId: 1, title: 'Shirt', quantity: 2, unitPriceBdt: 500, unitResellerPriceBdt: 350 },
    ],
    partialDeliveredQtyMap: { '0': 1 },
  });
  assert.equal(partial.deliveredSubtotalBdt, 500);
  assert.equal(partial.adjustedCodDueBdt, 500);
  assert.equal(partial.deliveredProfitBdt, 150);

  // 4. Order Report + Sales Dashboard strict parity
  const sampleOrders = [
    {
      id: 1,
      orderNumber: 'ZVR-1',
      customerPhone: '01711112222',
      orderStatus: 'DELIVERED',
      subtotalBdt: 900,
      totalAmountBdt: 1000,
      shippingChargeBdt: 100,
      totalResellerProfitBdt: 250,
      createdAt: '2026-12-20T10:00:00.000Z',
    },
    {
      id: 2,
      orderNumber: 'ZVR-2',
      customerPhone: '01711112222',
      orderStatus: 'PLACED',
      subtotalBdt: 700,
      totalAmountBdt: 800,
      shippingChargeBdt: 100,
      totalResellerProfitBdt: 150,
      createdAt: '2026-12-20T11:00:00.000Z',
    },
    {
      id: 3,
      orderNumber: 'ZVR-3',
      customerPhone: '01811112222',
      orderStatus: 'CANCELLED',
      subtotalBdt: 400,
      totalAmountBdt: 500,
      shippingChargeBdt: 100,
      totalResellerProfitBdt: 100,
      createdAt: '2026-12-21T08:00:00.000Z',
    },
  ];
  const report = computeOrderReportRows(sampleOrders, {
    fromDate: '2026-12-20',
    toDate: '2026-12-21',
  });
  assert.equal(report.totals.totalOrders, 3);
  assert.equal(report.totals.deliveredOrders, 1);
  assert.equal(report.totals.cancelledOrders, 1);
  assert.equal(report.totals.profitBdt, 250);

  const dash = computeSalesDashboardSummary(sampleOrders, { period: 'all' });
  assert.equal(dash.totalOrders, 3);
  assert.equal(dash.totalSalesBdt, 1600);
  assert.equal(dash.totalProfitBdt, 250);
  assert.equal(
    dash.dailySeries.reduce((s, pt) => s + pt.salesBdt, 0),
    dash.totalSalesBdt
  );
  assert.equal(
    dash.dailySeries.reduce((s, pt) => s + pt.orders, 0),
    dash.totalOrders
  );

  // 5. Strict customer tracking lookup match (both order number + 11-digit phone required)
  assert.equal(
    verifyCustomerOrderLookupMatch(
      { orderNumber: 'ZVR-1', customerPhone: '01711112222' },
      { orderNumber: 'ZVR-1', phone: '01711112222' }
    ),
    true
  );
  assert.equal(
    verifyCustomerOrderLookupMatch(
      { orderNumber: 'ZVR-1', customerPhone: '01711112222' },
      { orderNumber: 'ZVR-1', phone: '' }
    ),
    false
  );
  assert.equal(
    verifyCustomerOrderLookupMatch(
      { orderNumber: 'ZVR-1', customerPhone: '01711112222' },
      { orderNumber: 'ZVR-1', phone: '01999999999' }
    ),
    false
  );

  // 6. Duplicate active orders by phone
  const dups = findDuplicateActiveOrdersByPhone(sampleOrders, '01711112222', 1);
  assert.equal(dups.length, 1);
  assert.equal(dups[0].orderNumber, 'ZVR-2');
});

test('Prompt 10 Wallet Ledger, Statement Filters, Masking, Statuses, and Settings Governance', async () => {
  const {
    computeWalletSnapshotFromRecords,
    filterWalletStatementRows,
    computeWalletSalesAndProfitByPeriod,
    maskPayoutAccountNumber,
    getPayoutMethodLabelBn,
    normalizeWithdrawalStatus,
    getWithdrawalStatusLabelBn,
    sanitizeWalletSettingsConfig,
    getConfiguredTopupMethods,
    DEFAULT_WALLET_SETTINGS,
  } = await import('./businessRules.ts');

  // 1. Payout account masking & method labels
  assert.equal(maskPayoutAccountNumber('01712345678'), '****678');
  assert.equal(maskPayoutAccountNumber('1234567890123'), '****123');
  assert.equal(maskPayoutAccountNumber(''), '****');
  assert.equal(getPayoutMethodLabelBn('BKASH'), 'বিকাশ');
  assert.equal(getPayoutMethodLabelBn('NAGAD'), 'নগদ');
  assert.equal(getPayoutMethodLabelBn('ROCKET'), 'রকেট');
  assert.equal(getPayoutMethodLabelBn('BANK'), 'ব্যাংক');

  // 2. Withdrawal status normalization
  assert.equal(normalizeWithdrawalStatus('PENDING'), 'PENDING');
  assert.equal(normalizeWithdrawalStatus('SENT'), 'SENT');
  assert.equal(normalizeWithdrawalStatus('APPROVED'), 'SENT');
  assert.equal(normalizeWithdrawalStatus('COMPLETED'), 'COMPLETED');
  assert.equal(normalizeWithdrawalStatus('DISBURSED'), 'COMPLETED');
  assert.equal(normalizeWithdrawalStatus('REJECTED'), 'REJECTED');
  assert.equal(getWithdrawalStatusLabelBn('COMPLETED'), 'সম্পন্ন');
  assert.equal(getWithdrawalStatusLabelBn('SENT'), 'অনুমোদিত/পাঠানো হয়েছে');

  // 3. Settings sanitization & top-up channels (never invent numbers when empty)
  assert.equal(DEFAULT_WALLET_SETTINGS.minWithdrawBdt, 100);
  assert.equal(DEFAULT_WALLET_SETTINGS.sellerCommissionPercent, 0);
  assert.equal(getConfiguredTopupMethods(DEFAULT_WALLET_SETTINGS).length, 0);

  const sanitizedSettings = sanitizeWalletSettingsConfig({
    minWithdrawBdt: 250,
    withdrawTimingTextBn: '১২ ঘণ্টার মধ্যে পেমেন্ট',
    sellerCommissionPercent: 5,
    topupMethods: {
      BKASH: { number: '01700001111', qrUrl: 'https://example.com/qr.png' },
      NAGAD: { number: '', qrUrl: 'https://example.com/ignored.png' },
      ROCKET: { number: '01800002222', qrUrl: 'javascript:alert(1)' },
    },
  });
  assert.equal(sanitizedSettings.minWithdrawBdt, 250);
  assert.equal(sanitizedSettings.sellerCommissionPercent, 5);
  const configuredMethods = getConfiguredTopupMethods(sanitizedSettings);
  assert.equal(configuredMethods.length, 2);
  assert.equal(configuredMethods[0].method, 'BKASH');
  assert.equal(configuredMethods[0].number, '01700001111');
  assert.equal(configuredMethods[1].method, 'ROCKET');
  assert.equal(configuredMethods[1].qrUrl, '');

  // 4. Ledger-authoritative wallet snapshot calculation
  const refNow = new Date('2026-12-23T06:00:00.000Z'); // 12:00 PM Dhaka
  const snapshot = computeWalletSnapshotFromRecords({
    uid: 'res_1',
    role: 'reseller',
    ledgerRows: [
      {
        id: 1,
        transactionCode: 'LED-1',
        entryType: 'OPENING_BALANCE',
        amountBdt: 1000,
        settlementStatus: 'SETTLED',
        description: 'শুরুর ব্যালেন্স',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 2,
        transactionCode: 'LED-2',
        entryType: 'ORDER_PROFIT_PENDING',
        amountBdt: 999,
        settlementStatus: 'PENDING',
        description: 'অপেক্ষমাণ (ব্যালেন্সে যোগ হবে না)',
        createdAt: '2026-12-20T10:00:00.000Z',
      },
      {
        id: 3,
        transactionCode: 'LED-3',
        entryType: 'ADVANCE_DELIVERY_CHARGE',
        amountBdt: -120,
        orderId: 501,
        settlementStatus: 'SETTLED',
        description: 'অগ্রিম ডেলিভারি চার্জ',
        createdAt: '2026-12-22T10:00:00.000Z',
      },
      {
        id: 4,
        transactionCode: 'LED-4',
        entryType: 'PROFIT_CREDIT',
        amountBdt: 400,
        orderId: 501,
        settlementStatus: 'SETTLED',
        description: 'অর্ডার লাভ জমা',
        createdAt: '2026-12-23T04:00:00.000Z',
      },
      {
        id: 5,
        transactionCode: 'LED-5',
        entryType: 'WITHDRAWAL_HOLD',
        amountBdt: -300,
        settlementStatus: 'SETTLED',
        description: 'উত্তোলন হোল্ড',
        createdAt: '2026-12-23T05:00:00.000Z',
      },
    ],
    ordersList: [
      {
        id: 501,
        orderNumber: 'ZVR-501',
        orderType: 'MANUAL_RESELL',
        resellerUid: 'res_1',
        orderStatus: 'DELIVERED',
        subtotalBdt: 1500,
        totalResellerProfitBdt: 400,
        profitCreditedDone: true,
        deliveredAt: '2026-12-23T04:00:00.000Z',
      },
      {
        id: 502,
        orderNumber: 'ZVR-502',
        orderType: 'MANUAL_RESELL',
        resellerUid: 'res_1',
        orderStatus: 'IN_COURIER',
        subtotalBdt: 1200,
        totalResellerProfitBdt: 275,
        profitCreditedDone: false,
        createdAt: '2026-12-23T03:00:00.000Z',
      },
    ],
    withdrawalsList: [
      {
        id: 10,
        amountBdt: 300,
        status: 'COMPLETED',
        ledgerEntryId: 5,
      },
    ],
  });

  // 1000 - 120 + 400 - 300 = 980 (ORDER_PROFIT_PENDING 999 excluded!)
  assert.equal(snapshot.currentBalanceBdt, 980);
  assert.equal(snapshot.withdrawableBalanceBdt, 980);
  assert.equal(snapshot.pendingProfitBdt, 275);
  assert.equal(snapshot.totalProfitBdt, 400);
  assert.equal(snapshot.totalWithdrawnBdt, 300);
  assert.equal(snapshot.statementRows.length, 4);
  assert.equal(snapshot.statementRows[0].runningBalanceAfterBdt, 980);
  assert.equal(snapshot.statementRows[1].orderNumber, 'ZVR-501');

  // 5. Statement category & date filters
  const creditRows = filterWalletStatementRows(snapshot.statementRows, { category: 'CREDIT', dateRange: 'ALL', referenceDate: refNow });
  assert.equal(creditRows.length, 2);
  const profitRows = filterWalletStatementRows(snapshot.statementRows, { category: 'PROFIT', dateRange: 'TODAY', referenceDate: refNow });
  assert.equal(profitRows.length, 1);
  assert.equal(profitRows[0].amountBdt, 400);
  const withdrawRows = filterWalletStatementRows(snapshot.statementRows, { category: 'WITHDRAW', dateRange: 'TODAY', referenceDate: refNow });
  assert.equal(withdrawRows.length, 1);

  // 6. Sales & profit by period
  const todayStats = computeWalletSalesAndProfitByPeriod(
    [
      {
        id: 501,
        orderType: 'MANUAL_RESELL',
        resellerUid: 'res_1',
        orderStatus: 'DELIVERED',
        subtotalBdt: 1500,
        totalResellerProfitBdt: 400,
        deliveredAt: '2026-12-23T04:00:00.000Z',
      },
      {
        id: 503,
        orderType: 'MANUAL_RESELL',
        resellerUid: 'res_1',
        orderStatus: 'RETURN_RECEIVED',
        subtotalBdt: 900,
        totalResellerProfitBdt: 200,
        deliveredAt: '2026-12-23T04:30:00.000Z',
      },
    ],
    { period: 'today', viewerUid: 'res_1', viewerRole: 'reseller', referenceDate: refNow }
  );
  assert.equal(todayStats.deliveredCount, 1);
  assert.equal(todayStats.returnedCount, 1);
  assert.equal(todayStats.totalSalesBdt, 1500);
  assert.equal(todayStats.totalProfitBdt, 400);
});

test('Prompt 11: Default 4-level commission chart matches exact price bands and sanitizePassiveIncomeChart preserves custom edits', () => {
  const bands: Array<[number, [number, number, number, number]]> = [
    [250, [5, 3, 2, 1]],
    [300, [5, 3, 2, 1]],
    [301, [8, 5, 3, 2]],
    [500, [8, 5, 3, 2]],
    [800, [12, 8, 5, 3]],
    [1500, [20, 14, 9, 6]],
    [2500, [35, 25, 18, 12]],
  ];
  for (const [price, expected] of bands) {
    for (let lvl = 1; lvl <= 4; lvl++) {
      const res = lookupPassiveIncomeCommission(DEFAULT_PASSIVE_INCOME_CHART, price, lvl);
      assert.equal(res.amountBdt, expected[lvl - 1], `Price ${price} L${lvl}`);
    }
  }
  const custom = sanitizePassiveIncomeChart({
    bands: [{ id: 'b1', minBdt: 1, maxBdt: null, level1Bdt: 50, level2Bdt: 25, level3Bdt: 10, level4Bdt: 5 }],
  });
  assert.equal(lookupPassiveIncomeCommission(custom, 400, 1).amountBdt, 50);
  assert.equal(lookupPassiveIncomeCommission(custom, 400, 4).amountBdt, 5);
});

test('Prompt 11: Referral activation requires 10 delivered orders and stays activated once code is issued', () => {
  const pre = getReferralActivationProgress(6, null);
  assert.equal(pre.isActivated, false);
  assert.equal(pre.remaining, 4);
  assert.equal(pre.percent, 60);
  assert.equal(pre.statusTextBn, 'আর 4টি ডেলিভারি হলেই আপনার কোড চালু হবে');

  const post = getReferralActivationProgress(10, 'ZVTEST11');
  assert.equal(post.isActivated, true);
  assert.equal(post.remaining, 0);
  assert.equal(post.percent, 100);

  // Even if orders drop below 10 later, existing issued code stays active
  const sticky = getReferralActivationProgress(7, 'ZVTEST11');
  assert.equal(sticky.isActivated, true);

  const count = countDeliveredOrdersForReferral('u1', 'reseller', [
    { resellerUid: 'u1', orderStatus: 'DELIVERED' },
    { resellerUid: 'u1', orderStatus: 'CANCELLED' },
    { resellerUid: 'u1', orderStatus: 'RETURN_RECEIVED' },
    { resellerUid: 'u2', orderStatus: 'DELIVERED' },
  ]);
  assert.equal(count, 1);
});

test('Prompt 11: Anti-fraud blocks self-referral signals and own-order upline commission', () => {
  const referrer = {
    uid: 'ref_1',
    email: 'boss@zavora.test',
    phone: '01711111111',
    signupDeviceId: 'device-abc-12345',
  };
  assert.equal(isSelfReferralSignalMatch({ email: 'boss@zavora.test' }, referrer).blocked, true);
  assert.equal(isSelfReferralSignalMatch({ mobile: '+8801711111111' }, referrer).blocked, true);
  assert.equal(isSelfReferralSignalMatch({ deviceId: 'device-abc-12345' }, referrer).blocked, true);
  assert.equal(isSelfReferralSignalMatch({ uid: 'ref_1' }, referrer).blocked, true);
  assert.equal(
    isSelfReferralSignalMatch({ email: 'new@zavora.test', mobile: '01822222222', deviceId: 'device-xyz-99999' }, referrer).blocked,
    false
  );

  // Own-order checks
  assert.equal(isOwnOrderForUpline({ customerPhone: '01711111111', resellerUid: 'child_1' }, referrer), true);
  assert.equal(isOwnOrderForUpline({ customerEmail: 'BOSS@zavora.test', resellerUid: 'child_1' }, referrer), true);
  assert.equal(isOwnOrderForUpline({ customerUid: 'ref_1', resellerUid: 'child_1' }, referrer), true);
  assert.equal(isOwnOrderForUpline({ customerPhone: '01933333333', customerEmail: 'buyer@ok.test', resellerUid: 'child_1' }, referrer), false);
});

test('Prompt 11: 4-level team tree is cycle-safe, stops at level 4, and leaks zero phone/email fields', () => {
  const allUsers = [
    { uid: 'u0', role: 'reseller', referredByUid: 'u4', resellerStoreName: 'Root Shop', phone: '01700000000', email: 'u0@t.com' },
    { uid: 'u1', role: 'reseller', referredByUid: 'u0', resellerStoreName: 'L1 Shop', phone: '01711111111', email: 'u1@t.com' },
    { uid: 'u2', role: 'reseller', referredByUid: 'u1', resellerStoreName: 'L2 Shop', phone: '01722222222', email: 'u2@t.com' },
    { uid: 'u3', role: 'reseller', referredByUid: 'u2', resellerStoreName: 'L3 Shop', phone: '01733333333', email: 'u3@t.com' },
    { uid: 'u4', role: 'reseller', referredByUid: 'u3', resellerStoreName: 'L4 Shop', phone: '01744444444', email: 'u4@t.com' },
    { uid: 'u5', role: 'reseller', referredByUid: 'u4', resellerStoreName: 'L5 Shop', phone: '01755555555', email: 'u5@t.com' },
  ];
  const usersByUid = new Map(allUsers.map((u) => [u.uid, u]));
  const chain = resolveUplineChainForUser('u5', usersByUid);
  assert.equal(chain.length, 4);
  assert.deepEqual(chain.map((c) => c.user.uid), ['u4', 'u3', 'u2', 'u1']);

  const tree = buildFourLevelTeamTree({
    rootUid: 'u0',
    allUsers,
    allStores: [],
    allOrders: [{ resellerUid: 'u2', orderStatus: 'DELIVERED', deliveredAt: new Date().toISOString() }],
  });
  assert.equal(tree.levelCounts[1], 1);
  assert.equal(tree.levelCounts[2], 1);
  assert.equal(tree.levelCounts[3], 1);
  assert.equal(tree.levelCounts[4], 1);
  assert.equal(tree.totalTeamMembers, 4);
  assert.equal(tree.teamDeliveredOrdersTotal, 1);
  const sampleMember = tree.levels[1][0] as any;
  assert.equal(sampleMember.phone, undefined);
  assert.equal(sampleMember.email, undefined);
  assert.equal(sampleMember.shopName, 'L1 Shop');
});

test('Prompt 11: PASSIVE_INCOME_COMMISSION and REVERSAL integrate into authoritative wallet balance & profit', async () => {
  const { computeWalletSnapshotFromRecords: snapFn } = await import('./businessRules.ts');
  const snap = snapFn({
    uid: 'u0',
    role: 'reseller',
    ledgerRows: [
      { id: 1, transactionCode: 'PIC-1', entryType: 'PASSIVE_INCOME_COMMISSION', amountBdt: 35, settlementStatus: 'SETTLED', description: 'L1' },
      { id: 2, transactionCode: 'PIC-2', entryType: 'PASSIVE_INCOME_COMMISSION', amountBdt: 25, settlementStatus: 'SETTLED', description: 'L2' },
      { id: 3, transactionCode: 'PIR-1', entryType: 'PASSIVE_INCOME_REVERSAL', amountBdt: -25, settlementStatus: 'REVERSED', description: 'Rev' },
    ],
    ordersList: [],
    withdrawalsList: [],
  });
  assert.equal(snap.currentBalanceBdt, 35);
  assert.equal(snap.withdrawableBalanceBdt, 35);
  assert.equal(snap.totalProfitBdt, 35);
});







