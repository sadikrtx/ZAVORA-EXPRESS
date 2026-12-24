import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

// 1. Users & Reseller Accounts
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  phoneVerified: boolean('phone_verified').notNull().default(false),
  emailVerified: boolean('email_verified').notNull().default(false),
  role: text('role').notNull().default('customer'), // 'customer' | 'seller' | 'reseller' | 'admin'
  accountStatus: text('account_status').notNull().default('PENDING'), // 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'DISABLED'
  planId: text('plan_id').notNull().default('plan_free'),
  businessName: text('business_name'),
  nidNumber: text('nid_number'),
  address: text('address'),
  walletBalanceBdt: integer('wallet_balance_bdt').notNull().default(0),
  pendingSettlementBdt: integer('pending_settlement_bdt').notNull().default(0),
  customPermissionsJson: text('custom_permissions_json').notNull().default('[]'),
  internalNotes: text('internal_notes'),
  planExpiresAt: timestamp('plan_expires_at'),
  planGraceEndsAt: timestamp('plan_grace_ends_at'),
  planLastReminderDays: integer('plan_last_reminder_days'),
  planDowngradedAt: timestamp('plan_downgraded_at'),
  addressesJson: text('addresses_json').notNull().default('[]'),
  wishlistJson: text('wishlist_json').notNull().default('[]'),
  cartJson: text('cart_json').notNull().default('[]'),
  district: text('district'),
  sellerApplicationStatus: text('seller_application_status'), // 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  sellerApplicationDate: timestamp('seller_application_date'),
  sellerStoreName: text('seller_store_name'),
  sellerDistrict: text('seller_district'),
  sellerAddress: text('seller_address'),
  sellerMobile: text('seller_mobile'),
  resellerApplicationStatus: text('reseller_application_status'), // 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  resellerApplicationDate: timestamp('reseller_application_date'),
  resellerStoreName: text('reseller_store_name'),
  resellerDistrict: text('reseller_district'),
  resellerAddress: text('reseller_address'),
  resellerMobile: text('reseller_mobile'),
  // Prompt 11: Referral & Passive Income (immutable once issued / attached)
  referralCode: text('referral_code'),
  referralCodeIssuedAt: timestamp('referral_code_issued_at'),
  referredByUid: text('referred_by_uid'),
  referralCodeUsed: text('referral_code_used'),
  referredAt: timestamp('referred_at'),
  signupDeviceId: text('signup_device_id'),
  signupIpHash: text('signup_ip_hash'),
  passiveFraudNote: text('passive_fraud_note'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 2. Plans & Subscriptions
export const plans = pgTable('plans', {
  id: text('id').primaryKey(), // 'plan_free' | 'plan_starter' | 'plan_pro' | 'plan_vip'
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  taglineEn: text('tagline_en').notNull(),
  taglineBn: text('tagline_bn').notNull(),
  monthlyPriceBdt: integer('monthly_price_bdt').notNull(),
  yearlyPriceBdt: integer('yearly_price_bdt').notNull(),
  maxOwnProducts: integer('max_own_products').notNull(),
  maxStores: integer('max_stores').notNull(),
  maxImportedProducts: integer('max_imported_products').notNull(),
  allowCustomDomain: boolean('allow_custom_domain').notNull().default(false),
  allowMarketplaceAccess: boolean('allow_marketplace_access').notNull().default(true),
  allowBrandingCustomization: boolean('allow_branding_customization').notNull().default(true),
  allowAnalytics: boolean('allow_analytics').notNull().default(false),
  allowBulkActions: boolean('allow_bulk_actions').notNull().default(false),
  allowExports: boolean('allow_exports').notNull().default(false),
  allowApiAccess: boolean('allow_api_access').notNull().default(false),
  allowAiAdvisor: boolean('allow_ai_advisor').notNull().default(false),
  commissionRatePercent: integer('commission_rate_percent').notNull().default(5),
  gracePeriodDays: integer('grace_period_days').notNull().default(3),
  durationDays: integer('duration_days').notNull().default(30),
  featuresJson: text('features_json').notNull().default('[]'),
  sortOrder: integer('sort_order').notNull().default(0),
  targetRole: text('target_role').notNull().default('ALL'), // 'ALL' | 'SELLER' | 'RESELLER'
  isArchived: boolean('is_archived').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. Central Feature Registry & Deterministic Entitlements
export const featureRegistry = pgTable('feature_registry', {
  key: text('key').primaryKey(),
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionBn: text('description_bn').notNull(),
  globalEnabled: boolean('global_enabled').notNull().default(true),
  allowedPlans: text('allowed_plans').notNull().default('["plan_free","plan_starter","plan_pro","plan_vip"]'),
  allowedRoles: text('allowed_roles').notNull().default('["SUPER_ADMIN","RESELLER"]'),
  userOverrides: text('user_overrides').notNull().default('{}'),
  storeOverrides: text('store_overrides').notNull().default('{}'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 4. Independent Reseller Storefronts
export const stores = pgTable('stores', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameBn: text('name_bn'),
  tagline: text('tagline'),
  taglineBn: text('tagline_bn'),
  logoUrl: text('logo_url'),
  coverUrl: text('cover_url'),
  primaryColor: text('primary_color').notNull().default('#1E1B4B'),
  accentColor: text('accent_color').notNull().default('#4F46E5'),
  templateId: text('template_id').notNull().default('fashion_minimal'),
  homepageLayout: text('homepage_layout').notNull().default('split_hero_grid'),
  categoriesJson: text('categories_json').notNull().default('["Apparel","Accessories","Electronics","Lifestyle"]'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  whatsappNumber: text('whatsapp_number'),
  district: text('district'),
  storeAddress: text('store_address'),
  storeDescription: text('store_description'),
  slugEditCount: integer('slug_edit_count').notNull().default(0),
  customDomain: text('custom_domain'),
  domainVerified: boolean('domain_verified').notNull().default(false),
  deliveryInsideDhakaBdt: integer('delivery_inside_dhaka_bdt').notNull().default(70),
  deliveryOutsideDhakaBdt: integer('delivery_outside_dhaka_bdt').notNull().default(130),
  freeDeliveryMinBdt: integer('free_delivery_min_bdt').notNull().default(2500),
  codEnabled: boolean('cod_enabled').notNull().default(true),
  bkashMerchant: text('bkash_merchant'),
  nagadMerchant: text('nagad_merchant'),
  advancePaymentRequired: boolean('advance_payment_required').notNull().default(false),
  advanceAmountBdt: integer('advance_amount_bdt').notNull().default(100),
  advanceBkashNumber: text('advance_bkash_number'),
  advanceNagadNumber: text('advance_nagad_number'),
  minOrderValueBdt: integer('min_order_value_bdt').notNull().default(0),
  autoConfirmSms: boolean('auto_confirm_sms').notNull().default(true),
  orderSettingsNotes: text('order_settings_notes'),
  landingPageConfigJson: text('landing_page_config_json').notNull().default('{}'),
  status: text('status').notNull().default('PUBLISHED'), // 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'SUSPENDED'
  publicDiscoveryEnabled: boolean('public_discovery_enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 5. External Brands (KenaX BD & Verified Partner Brands)
export const externalBrands = pgTable('external_brands', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
  officialWebsite: text('official_website').notNull(),
  verificationStatus: text('verification_status').notNull().default('PENDING_VERIFICATION'), // 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'
  connectionStatus: text('connection_status').notNull().default('CONNECTED'), // 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'UNCONFIGURED'
  marketplaceVisibility: text('marketplace_visibility').notNull().default('PRIVATE_RESELLERS'),
  permittedPlansJson: text('permitted_plans_json').notNull().default('["plan_starter","plan_pro","plan_vip"]'),
  approvalPolicy: text('approval_policy').notNull().default('MANUAL_ADMIN_APPROVAL'),
  minMarginPercent: integer('min_margin_percent').notNull().default(15),
  brandPolicyNotes: text('brand_policy_notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 6. External Product Sources & Integrations
export const externalSources = pgTable('external_sources', {
  id: serial('id').primaryKey(),
  brandId: integer('brand_id').notNull(),
  displayName: text('display_name').notNull(),
  baseUrl: text('base_url').notNull(),
  integrationType: text('integration_type').notNull(), // 'AUTHENTICATED_API' | 'WEBHOOK' | 'SCHEDULED_FEED' | 'SECURE_CSV'
  authMethod: text('auth_method').notNull(), // 'BEARER_TOKEN' | 'HMAC_SIGNATURE' | 'BASIC_AUTH' | 'NONE_CSV'
  hasConfiguredSecret: boolean('has_configured_secret').notNull().default(false),
  secretKeyMasked: text('secret_key_masked'),
  syncSchedule: text('sync_schedule').notNull().default('EVERY_6_HOURS'),
  pricingRuleType: text('pricing_rule_type').notNull().default('FIXED_RESELLER_MARGIN'),
  pricingRuleValue: integer('pricing_rule_value').notNull().default(20),
  stockSyncEnabled: boolean('stock_sync_enabled').notNull().default(true),
  resellerEligibility: text('reseller_eligibility').notNull().default('APPROVED_RESELLERS'),
  verificationStatus: text('verification_status').notNull().default('VERIFIED'),
  lastSyncAt: timestamp('last_sync_at'),
  lastSyncStatus: text('last_sync_status').notNull().default('IDLE'),
  lastErrorLog: text('last_error_log'),
  fieldMappingJson: text('field_mapping_json').notNull().default('{"id":"external_id","title":"product_name","sku":"sku_code","cost":"wholesale_bdt","mrp":"retail_bdt","stock":"inventory_qty"}'),
  syncHistoryJson: text('sync_history_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Private Marketplace Catalog Products (TYPE B — External Sourced)
export const marketplaceCatalogProducts = pgTable('marketplace_catalog_products', {
  id: serial('id').primaryKey(),
  externalProductId: text('external_product_id').notNull().unique(),
  brandId: integer('brand_id').notNull(),
  sourceId: integer('source_id').notNull(),
  title: text('title').notNull(),
  titleBn: text('title_bn'),
  brandName: text('brand_name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull(),
  galleryJson: text('gallery_json').notNull().default('[]'),
  sku: text('sku').notNull().unique(),
  variantsJson: text('variants_json').notNull().default('[]'),
  wholesaleCostBdt: integer('wholesale_cost_bdt').notNull(),
  suggestedRetailPriceBdt: integer('suggested_retail_price_bdt').notNull(),
  minResellerPriceBdt: integer('min_reseller_price_bdt').notNull(),
  stockQuantity: integer('stock_quantity').notNull().default(0),
  sourceVerified: boolean('source_verified').notNull().default(true),
  eligiblePlansJson: text('eligible_plans_json').notNull().default('["plan_starter","plan_pro","plan_vip"]'),
  publicationStatus: text('publication_status').notNull().default('ACTIVE'),
  normalizedHash: text('normalized_hash').notNull(),
  lastSyncedAt: timestamp('last_synced_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 8. Reselling Permission Requests
export const resellingPermissions = pgTable('reselling_permissions', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  resellerName: text('reseller_name').notNull(),
  resellerEmail: text('reseller_email').notNull(),
  marketplaceProductId: integer('marketplace_product_id').notNull(),
  brandId: integer('brand_id').notNull(),
  status: text('status').notNull().default('REQUEST_PENDING'), // 'PERMISSION_REQUIRED' | 'REQUEST_PENDING' | 'APPROVED' | 'DENIED' | 'REVOKED' | 'EXPIRED'
  requestNote: text('request_note'),
  adminReviewNote: text('admin_review_note'),
  reviewedByUid: text('reviewed_by_uid'),
  reviewedAt: timestamp('reviewed_at'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 9. Reseller Store Products (TYPE A: Reseller-Owned & TYPE B: Permitted Marketplace Listings)
export const resellerProducts = pgTable('reseller_products', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id').notNull(),
  ownerUid: text('owner_uid').notNull(),
  ownershipType: text('ownership_type').notNull().default('RESELLER_OWNED'), // 'RESELLER_OWNED' | 'MARKETPLACE_IMPORTED'
  marketplaceProductId: integer('marketplace_product_id'),
  permissionId: integer('permission_id'),
  originalBrandName: text('original_brand_name'),
  title: text('title').notNull(),
  titleBn: text('title_bn'),
  brandName: text('brand_name').notNull(),
  category: text('category').notNull(),
  subCategory: text('sub_category'),
  childCategory: text('child_category'),
  videoUrl: text('video_url'),
  videoSource: text('video_source').notNull().default('NONE'), // 'NONE' | 'YOUTUBE' | 'GOOGLE_DRIVE' | 'TIKTOK' | 'FACEBOOK' | 'DIRECT'
  imageSourceType: text('image_source_type').notNull().default('DIRECT'), // 'DIRECT' | 'GOOGLE_DRIVE' | 'UPLOAD' | 'PRESET'
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull(),
  galleryJson: text('gallery_json').notNull().default('[]'),
  sku: text('sku').notNull(),
  variantsJson: text('variants_json').notNull().default('[]'),
  privatePurchaseCostBdt: integer('private_purchase_cost_bdt').notNull().default(0),
  sellingPriceBdt: integer('selling_price_bdt').notNull(),
  compareAtPriceBdt: integer('compare_at_price_bdt'),
  stockQuantity: integer('stock_quantity').notNull().default(0),
  shippingDetails: text('shipping_details').notNull().default('Inside Dhaka 2-3 days, Outside Dhaka 3-5 days'),
  returnPolicy: text('return_policy').notNull().default('7-day replacement guarantee'),
  publicationStatus: text('publication_status').notNull().default('PUBLISHED'), // 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED'
  showOnMarketplace: boolean('show_on_marketplace').notNull().default(false),
  resellEnabled: boolean('resell_enabled').notNull().default(false),
  resellerPriceBdt: integer('reseller_price_bdt'),
  maxSellingPriceBdt: integer('max_selling_price_bdt'),
  marketplaceApprovalStatus: text('marketplace_approval_status').notNull().default('NOT_SUBMITTED'), // 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  marketplaceRejectionReason: text('marketplace_rejection_reason'),
  marketplaceSubmittedAt: timestamp('marketplace_submitted_at'),
  marketplaceReviewedAt: timestamp('marketplace_reviewed_at'),
  marketplaceReviewedBy: text('marketplace_reviewed_by'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  duplicateFlagged: boolean('duplicate_flagged').notNull().default(false),
  duplicateReason: text('duplicate_reason'),
  supplierId: integer('supplier_id'),
  supplierName: text('supplier_name'),
  supplierSourceUrl: text('supplier_source_url'),
  unlimitedStock: boolean('unlimited_stock').notNull().default(false),
  stockMovementsJson: text('stock_movements_json').notNull().default('[]'),
  reviewsJson: text('reviews_json').notNull().default('[]'),
  ratingAverage: text('rating_average').notNull().default('4.8'),
  ratingCount: integer('rating_count').notNull().default(14),
  stockoutAt: timestamp('stockout_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 10. Storefront Orders
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  storeId: integer('store_id').notNull(),
  resellerUid: text('reseller_uid').notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  shippingAddress: text('shipping_address').notNull(),
  cityZone: text('city_zone').notNull().default('INSIDE_DHAKA'),
  postalCode: text('postal_code'),
  itemsSnapshotJson: text('items_snapshot_json').notNull(),
  subtotalBdt: integer('subtotal_bdt').notNull(),
  shippingChargeBdt: integer('shipping_charge_bdt').notNull(),
  discountBdt: integer('discount_bdt').notNull().default(0),
  totalAmountBdt: integer('total_amount_bdt').notNull(),
  totalResellerProfitBdt: integer('total_reseller_profit_bdt').notNull(),
  platformCommissionBdt: integer('platform_commission_bdt').notNull(),
  paymentMethod: text('payment_method').notNull().default('COD'),
  paymentStatus: text('payment_status').notNull().default('PENDING'),
  orderStatus: text('order_status').notNull().default('PLACED'),
  deliveryStatus: text('delivery_status').notNull().default('PENDING_DISPATCH'),
  refundAmountBdt: integer('refund_amount_bdt').notNull().default(0),
  isTestOrder: boolean('is_test_order').notNull().default(false),
  fulfillmentRecordsJson: text('fulfillment_records_json').notNull().default('[]'),
  timelineJson: text('timeline_json').notNull().default('[]'),
  customerNotes: text('customer_notes'),
  customerUid: text('customer_uid'),
  customerOrderNumber: text('customer_order_number'),
  altCustomerPhone: text('alt_customer_phone'),
  district: text('district').notNull().default('Dhaka'),
  deliveryInstructions: text('delivery_instructions'),
  couponCode: text('coupon_code'),
  orderType: text('order_type').notNull().default('STOREFRONT'), // 'MANUAL_RESELL' | 'STOREFRONT' | 'MARKETPLACE' | 'OWN'
  fulfillmentOwnerUid: text('fulfillment_owner_uid'),
  sellerUid: text('seller_uid'),
  thanaArea: text('thana_area'),
  advanceDeliveryPaidBdt: integer('advance_delivery_paid_bdt').notNull().default(0),
  idempotencyKey: text('idempotency_key'),
  courierPartner: text('courier_partner'),
  courierTrackingId: text('courier_tracking_id'),
  courierDispatchedAt: timestamp('courier_dispatched_at'),
  preHoldStatus: text('pre_hold_status'),
  stockReserved: boolean('stock_reserved').notNull().default(false),
  stockReleasedDone: boolean('stock_released_done').notNull().default(false),
  profitCreditedDone: boolean('profit_credited_done').notNull().default(false),
  profitReversedDone: boolean('profit_reversed_done').notNull().default(false),
  advanceRefundedDone: boolean('advance_refunded_done').notNull().default(false),
  sellerPayableRecorded: boolean('seller_payable_recorded').notNull().default(false),
  sellerCommissionBdt: integer('seller_commission_bdt').notNull().default(0),
  sellerPayableReversedDone: boolean('seller_payable_reversed_done').notNull().default(false),
  passiveCommissionCreditedDone: boolean('passive_commission_credited_done').notNull().default(false),
  partialItemsJson: text('partial_items_json'),
  deliveredAt: timestamp('delivered_at'),
  customerRequestJson: text('customer_request_json').notNull().default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 11. Auditable Financial Ledger
export const financialLedger = pgTable('financial_ledger', {
  id: serial('id').primaryKey(),
  transactionCode: text('transaction_code').notNull().unique(),
  resellerUid: text('reseller_uid').notNull(),
  orderId: integer('order_id'),
  entryType: text('entry_type').notNull(),
  amountBdt: integer('amount_bdt').notNull(),
  balanceAfterBdt: integer('balance_after_bdt').notNull(),
  settlementStatus: text('settlement_status').notNull().default('SETTLED'),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 12. Withdrawals
export const withdrawals = pgTable('withdrawals', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  resellerName: text('reseller_name').notNull(),
  amountBdt: integer('amount_bdt').notNull(),
  payoutMethod: text('payout_method').notNull(),
  accountDetails: text('account_details').notNull(),
  payoutAccountId: integer('payout_account_id'),
  maskedAccount: text('masked_account'),
  accountSnapshotJson: text('account_snapshot_json'),
  trxId: text('trx_id'),
  rejectionReason: text('rejection_reason'),
  idempotencyKey: text('idempotency_key'),
  ledgerEntryId: integer('ledger_entry_id'),
  refundLedgerEntryId: integer('refund_ledger_entry_id'),
  status: text('status').notNull().default('PENDING'),
  adminNote: text('admin_note'),
  processedAt: timestamp('processed_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 48. Seller & Reseller Saved Payout Accounts (Prompt 10)
export const payoutAccounts = pgTable('payout_accounts', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  method: text('method').notNull(), // 'BKASH' | 'NAGAD' | 'ROCKET' | 'BANK'
  accountNumber: text('account_number').notNull(),
  accountName: text('account_name'),
  bankName: text('bank_name'),
  branchName: text('branch_name'),
  isDefault: boolean('is_default').notNull().default(false),
  isDeleted: boolean('is_deleted').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 49. Wallet Top-Up Requests (Prompt 10 — Manual verification by Admin)
export const walletTopupRequests = pgTable('wallet_topup_requests', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  userRole: text('user_role').notNull().default('reseller'),
  amountBdt: integer('amount_bdt').notNull(),
  method: text('method').notNull(), // 'BKASH' | 'NAGAD' | 'ROCKET'
  senderNumber: text('sender_number').notNull(),
  trxId: text('trx_id').notNull(),
  idempotencyKey: text('idempotency_key'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'APPROVED' | 'REJECTED'
  rejectionReason: text('rejection_reason'),
  ledgerEntryId: integer('ledger_entry_id'),
  reviewedByUid: text('reviewed_by_uid'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 50. Passive Income Commissions (Prompt 11 — 4-level referral commissions, one row per order+beneficiary)
export const passiveIncomeCommissions = pgTable(
  'passive_income_commissions',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id').notNull(),
    orderNumber: text('order_number').notNull(),
    orderOwnerUid: text('order_owner_uid').notNull(),
    beneficiaryUid: text('beneficiary_uid').notNull(),
    level: integer('level').notNull(), // 1 | 2 | 3 | 4
    orderSubtotalBdt: integer('order_subtotal_bdt').notNull(),
    bandLabel: text('band_label').notNull(),
    amountBdt: integer('amount_bdt').notNull(),
    status: text('status').notNull().default('CREDITED'), // 'CREDITED' | 'REVERSED' | 'CANCELLED_FRAUD'
    ledgerEntryId: integer('ledger_entry_id'),
    reversalLedgerEntryId: integer('reversal_ledger_entry_id'),
    cancelReason: text('cancel_reason'),
    cancelledByUid: text('cancelled_by_uid'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    orderBeneficiaryUnique: uniqueIndex('passive_comm_order_beneficiary_uidx').on(
      table.orderId,
      table.beneficiaryUid
    ),
  })
);

// 13. Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  recipientUid: text('recipient_uid').notNull(),
  titleEn: text('title_en').notNull(),
  titleBn: text('title_bn').notNull(),
  messageEn: text('message_en').notNull(),
  messageBn: text('message_bn').notNull(),
  category: text('category').notNull().default('SYSTEM'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// 14. Security & Audit Logs
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetEntity: text('target_entity').notNull(),
  targetId: text('target_id').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 15. Copyright & Duplicate Review Claims
export const copyrightClaims = pgTable('copyright_claims', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  storeId: integer('store_id').notNull(),
  reporterName: text('reporter_name').notNull(),
  reason: text('reason').notNull(),
  evidenceUrl: text('evidence_url'),
  status: text('status').notNull().default('OPEN_REVIEW'),
  adminResolutionNote: text('admin_resolution_note'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 16. Multi-Template Reseller Landing Pages (Editable Campaign & Product Landing Pages)
export const landingPages = pgTable('landing_pages', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  storeId: integer('store_id').notNull(),
  storeSlug: text('store_slug').notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  templateType: text('template_type').notNull().default('HIGH_CONVERSION_FLASH_SALE'), // 'HIGH_CONVERSION_FLASH_SALE' | 'LUXURY_STORY_EDITORIAL' | 'VIDEO_VSL_SHOWCASE' | 'BUNDLE_COMBO_SAVER'
  linkedProductId: integer('linked_product_id').notNull(),
  headlineEn: text('headline_en').notNull(),
  headlineBn: text('headline_bn').notNull(),
  subheadlineEn: text('subheadline_en').notNull(),
  subheadlineBn: text('subheadline_bn').notNull(),
  offerBadgeEn: text('offer_badge_en').notNull().default('LIMITED TIME OFFER — FREE DELIVERY AVAILABLE'),
  offerBadgeBn: text('offer_badge_bn').notNull().default('সীমিত সময়ের বিশেষ অফার — ক্যাশ অন ডেলিভারি সুবিধা'),
  bulletPointsJson: text('bullet_points_json').notNull().default('[]'),
  testimonialQuoteEn: text('testimonial_quote_en').notNull().default('Authentic quality and fast doorstep delivery in Dhaka!'),
  testimonialQuoteBn: text('testimonial_quote_bn').notNull().default('অসাধারণ কোয়ালিটি এবং খুব দ্রুত ডেলিভারি পেয়েছি!'),
  testimonialAuthor: text('testimonial_author').notNull().default('Verified Buyer, Dhanmondi'),
  guaranteeTextEn: text('guarantee_text_en').notNull().default('100% Quality Checked • 7-Day Easy Replacement • Pay Cash on Delivery'),
  guaranteeTextBn: text('guarantee_text_bn').notNull().default('১০০% কোয়ালিটি গ্যারান্টি • ৭ দিনের রিপ্লেসমেন্ট সুবিধা • পণ্য হাতে পেয়ে মূল্য পরিশোধ'),
  ctaButtonTextEn: text('cta_button_text_en').notNull().default('Confirm Order Now — Cash on Delivery'),
  ctaButtonTextBn: text('cta_button_text_bn').notNull().default('অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি'),
  promoPriceBdt: integer('promo_price_bdt').notNull(),
  compareAtPriceBdt: integer('compare_at_price_bdt'),
  primaryColor: text('primary_color').notNull().default('#1E1B4B'),
  accentColor: text('accent_color').notNull().default('#E11D48'),
  countdownHours: integer('countdown_hours').notNull().default(12),
  videoUrl: text('video_url'),
  videoSource: text('video_source').notNull().default('NONE'),
  featuresListJson: text('features_list_json').notNull().default('[]'),
  status: text('status').notNull().default('PUBLISHED'), // 'PUBLISHED' | 'DRAFT' | 'PAUSED'
  viewsCount: integer('views_count').notNull().default(142),
  ordersCount: integer('orders_count').notNull().default(18),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 17. Customer Support Tickets & Post-Order Requests
export const customerSupportTickets = pgTable('customer_support_tickets', {
  id: serial('id').primaryKey(),
  ticketNumber: text('ticket_number').notNull().unique(),
  customerUid: text('customer_uid'),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  customerOrderNumber: text('customer_order_number'),
  requestType: text('request_type').notNull().default('GENERAL_SUPPORT'), // 'CANCEL_REQUEST' | 'RETURN_REQUEST' | 'REFUND_REQUEST' | 'GENERAL_SUPPORT'
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('OPEN'), // 'OPEN' | 'IN_REVIEW' | 'ANSWERED' | 'RESOLVED' | 'CLOSED'
  subjectCategory: text('subject_category'),
  unreadByAdmin: boolean('unread_by_admin').notNull().default(true),
  unreadByUser: boolean('unread_by_user').notNull().default(false),
  closedAt: timestamp('closed_at'),
  updatedAt: timestamp('updated_at').defaultNow(),
  resolutionNote: text('resolution_note'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 18. XIG Services Hub — Dynamic Service Categories (Super Admin Controlled)
export const serviceCategories = pgTable('service_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionBn: text('description_bn').notNull(),
  iconName: text('icon_name').notNull().default('Megaphone'),
  badgeText: text('badge_text').notNull().default('MARKETING'),
  displayOrder: integer('display_order').notNull().default(1),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 19. XIG Services Hub — Dynamic Service Catalog Offerings
export const serviceCatalog = pgTable('service_catalog', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  categoryId: integer('category_id').notNull(),
  categorySlug: text('category_slug').notNull(),
  titleEn: text('title_en').notNull(),
  titleBn: text('title_bn').notNull(),
  shortSummaryEn: text('short_summary_en').notNull(),
  shortSummaryBn: text('short_summary_bn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionBn: text('description_bn').notNull(),
  startingPriceBdt: integer('starting_price_bdt').notNull(),
  compareAtPriceBdt: integer('compare_at_price_bdt'),
  deliveryDays: integer('delivery_days').notNull().default(3),
  revisionsAllowed: integer('revisions_allowed').notNull().default(2),
  packagesJson: text('packages_json').notNull().default('[]'),
  deliverablesJson: text('deliverables_json').notNull().default('[]'),
  intakeFieldsJson: text('intake_fields_json').notNull().default('[]'),
  faqsJson: text('faqs_json').notNull().default('[]'),
  badgeEn: text('badge_en'),
  badgeBn: text('badge_bn'),
  isFeatured: boolean('is_featured').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  totalOrdersCount: integer('total_orders_count').notNull().default(14),
  ratingScore: text('rating_score').notNull().default('4.9'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 20. XIG Services Hub — Reseller Service Orders & Payments (Strictly Isolated from Product Orders)
export const serviceOrders = pgTable('service_orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  resellerUid: text('reseller_uid').notNull(),
  resellerName: text('reseller_name').notNull(),
  resellerEmail: text('reseller_email').notNull(),
  resellerPhone: text('reseller_phone').notNull(),
  storeId: integer('store_id'),
  storeName: text('store_name'),
  serviceId: integer('service_id').notNull(),
  serviceCode: text('service_code').notNull(),
  serviceTitleEn: text('service_title_en').notNull(),
  serviceTitleBn: text('service_title_bn').notNull(),
  categorySlug: text('category_slug').notNull(),
  selectedTier: text('selected_tier').notNull().default('STANDARD'), // 'BASIC' | 'STANDARD' | 'PREMIUM' | 'CUSTOM'
  packageNameEn: text('package_name_en').notNull(),
  packageNameBn: text('package_name_bn').notNull(),
  serviceFeeBdt: integer('service_fee_bdt').notNull(),
  adBudgetBdt: integer('ad_budget_bdt').notNull().default(0),
  totalPayableBdt: integer('total_payable_bdt').notNull(),
  paymentMethod: text('payment_method').notNull().default('BKASH'), // 'BKASH' | 'NAGAD' | 'ROCKET' | 'WALLET' | 'BANK_TRANSFER'
  paymentStatus: text('payment_status').notNull().default('PENDING_VERIFICATION'), // 'UNPAID' | 'PENDING_VERIFICATION' | 'VERIFIED_PAID' | 'REFUNDED' | 'REJECTED'
  transactionId: text('transaction_id'),
  senderPhone: text('sender_phone'),
  orderStatus: text('order_status').notNull().default('QUEUED'), // 'PENDING_PAYMENT' | 'QUEUED' | 'IN_PROGRESS' | 'WAITING_FOR_RESELLER_INPUT' | 'IN_REVIEW' | 'DELIVERED' | 'REVISION_REQUESTED' | 'COMPLETED' | 'CANCELLED'
  intakeResponsesJson: text('intake_responses_json').notNull().default('{}'),
  deliverablesReportJson: text('deliverables_report_json').notNull().default('[]'),
  assignedSpecialist: text('assigned_specialist').notNull().default('Xig Growth & Meta Ads Team'),
  adminNotes: text('admin_notes'),
  timelineJson: text('timeline_json').notNull().default('[]'),
  estimatedDeliveryAt: timestamp('estimated_delivery_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 21. XIG Services Hub — Service Order & Support Chat Messages
export const serviceOrderMessages = pgTable('service_order_messages', {
  id: serial('id').primaryKey(),
  serviceOrderId: integer('service_order_id').notNull(),
  orderNumber: text('order_number').notNull(),
  resellerUid: text('reseller_uid').notNull(),
  senderUid: text('sender_uid').notNull(),
  senderName: text('sender_name').notNull(),
  senderRole: text('sender_role').notNull(), // 'RESELLER' | 'ADMIN_SPECIALIST'
  message: text('message').notNull(),
  attachmentUrl: text('attachment_url'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 22. Customer Cart Activity Logs for Reseller Analytics
export const cartActivities = pgTable('cart_activities', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id').notNull(),
  resellerUid: text('reseller_uid').notNull(),
  productId: integer('product_id').notNull(),
  productTitle: text('product_title').notNull(),
  productImage: text('product_image'),
  selectedVariant: text('selected_variant').notNull().default('Standard'),
  quantity: integer('quantity').notNull().default(1),
  unitPriceBdt: integer('unit_price_bdt').notNull(),
  sessionId: text('session_id').notNull(),
  customerName: text('customer_name'),
  customerPhone: text('customer_phone'),
  actionType: text('action_type').notNull().default('ADD_TO_CART'), // 'ADD_TO_CART' | 'REMOVE_FROM_CART' | 'CHECKOUT_STARTED'
  createdAt: timestamp('created_at').defaultNow(),
});

// 23. Customer Wishlist & Favorite Activity Logs for Reseller Analytics
export const wishlistActivities = pgTable('wishlist_activities', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id').notNull(),
  resellerUid: text('reseller_uid').notNull(),
  productId: integer('product_id').notNull(),
  productTitle: text('product_title').notNull(),
  productImage: text('product_image'),
  selectedVariant: text('selected_variant').notNull().default('Standard'),
  unitPriceBdt: integer('unit_price_bdt').notNull(),
  sessionId: text('session_id').notNull(),
  customerName: text('customer_name'),
  customerPhone: text('customer_phone'),
  actionType: text('action_type').notNull().default('ADD_TO_WISHLIST'), // 'ADD_TO_WISHLIST' | 'FAVORITED' | 'REMOVED_FROM_WISHLIST'
  createdAt: timestamp('created_at').defaultNow(),
});

// 24. Product Categories, Subcategories & Child Categories (Hierarchical & Super Admin Controlled)
export const productCategories = pgTable('product_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  level: text('level').notNull().default('CATEGORY'), // 'CATEGORY' | 'SUBCATEGORY' | 'CHILD_CATEGORY'
  parentId: integer('parent_id'), // For Subcategory or Child Category
  grandParentId: integer('grand_parent_id'), // Optional root Category reference for Child Category
  iconName: text('icon_name').notNull().default('Tag'),
  descriptionEn: text('description_en'),
  descriptionBn: text('description_bn'),
  displayOrder: integer('display_order').notNull().default(1),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 25. Verified Product Brands Catalog
export const productBrands = pgTable('product_brands', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameBn: text('name_bn'),
  logoUrl: text('logo_url'),
  origin: text('origin').notNull().default('Bangladesh'),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 26. Reseller Category & Subcategory Add Requests
export const categoryRequests = pgTable('category_requests', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  resellerName: text('reseller_name').notNull(),
  resellerEmail: text('reseller_email').notNull(),
  storeId: integer('store_id'),
  storeName: text('store_name'),
  requestType: text('request_type').notNull().default('CATEGORY'), // 'CATEGORY' | 'SUBCATEGORY' | 'CHILD_CATEGORY'
  suggestedNameEn: text('suggested_name_en').notNull(),
  suggestedNameBn: text('suggested_name_bn').notNull(),
  parentCategoryId: integer('parent_category_id'),
  parentCategoryName: text('parent_category_name'),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'APPROVED' | 'REJECTED'
  adminNotes: text('admin_notes'),
  createdCategoryId: integer('created_category_id'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 27. Platform Sourcing Suppliers Registry
export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull().default('PLATFORM_ADMIN'),
  supplierCode: text('supplier_code'),
  name: text('name').notNull(),
  contactPerson: text('contact_person'),
  phone: text('phone').notNull(),
  altPhone: text('alt_phone'),
  whatsapp: text('whatsapp'),
  email: text('email'),
  facebookPageUrl: text('facebook_page_url'),
  websiteUrl: text('website_url'),
  address: text('address'),
  cityHub: text('city_hub').notNull().default('Dhaka'),
  supplierType: text('supplier_type').notNull().default('MANUFACTURER'), // 'MANUFACTURER' | 'DIRECT_IMPORTER' | 'DISTRIBUTOR' | 'WHOLESALER'
  category: text('category').notNull().default('GENERAL'),
  paymentTerms: text('payment_terms').notNull().default('NET_30'),
  minOrderQuantity: integer('min_order_quantity').notNull().default(1),
  expectedDeliveryDays: integer('expected_delivery_days').notNull().default(7),
  openingBalanceBdt: integer('opening_balance_bdt').notNull().default(0),
  rating: text('rating').notNull().default('5.0'),
  notes: text('notes'),
  status: text('status').notNull().default('ACTIVE'), // 'ACTIVE' | 'INACTIVE'
  isArchived: boolean('is_archived').notNull().default(false),
  lastTransactionDate: timestamp('last_transaction_date'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});


// 28. Drop Shopper / Wholesale Dealer Network Registry
export const dealers = pgTable('dealers', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull().default('PLATFORM_ADMIN'),
  dealerCode: text('dealer_code'),
  name: text('name').notNull(),
  contactPerson: text('contact_person'),
  phone: text('phone').notNull(),
  altPhone: text('alt_phone'),
  whatsapp: text('whatsapp'),
  email: text('email'),
  businessAddress: text('business_address'),
  areaCity: text('area_city').notNull().default('Dhaka'),
  territory: text('territory').notNull().default('Dhaka North'),
  businessType: text('business_type').notNull().default('WHOLESALER'), // 'WHOLESALER' | 'DISTRIBUTOR' | 'MANUFACTURER' | 'DIRECT_IMPORTER'
  category: text('category').notNull().default('GENERAL'), // 'ELECTRONICS' | 'FASHION' | 'COSMETICS' | 'GROCERIES' | 'GENERAL'
  tier: text('tier').notNull().default('BRONZE'), // 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM'
  commissionRatePercent: integer('commission_rate_percent').notNull().default(10),
  paymentTerms: text('payment_terms').notNull().default('NET_30'), // 'NET_15' | 'NET_30' | 'COD' | 'ADVANCE' | 'PARTIAL'
  defaultDueDays: integer('default_due_days').notNull().default(30),
  openingBalanceBdt: integer('opening_balance_bdt').notNull().default(0),
  status: text('status').notNull().default('ACTIVE'), // 'ACTIVE' | 'INACTIVE'
  isArchived: boolean('is_archived').notNull().default(false),
  notes: text('notes'),
  lastTransactionDate: timestamp('last_transaction_date'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 32. Purchase Orders (Dealer Purchases)
export const purchaseOrders = pgTable('purchase_orders', {
  id: serial('id').primaryKey(),
  poNumber: text('po_number').notNull().unique(), // e.g. PO-2026-0001
  dealerId: integer('dealer_id').notNull(),
  orderDate: timestamp('order_date').notNull().defaultNow(),
  expectedDeliveryDate: timestamp('expected_delivery_date'),
  status: text('status').notNull().default('DRAFT'), // 'DRAFT' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED'
  itemsJson: text('items_json').notNull().default('[]'),
  subtotalBdt: integer('subtotal_bdt').notNull().default(0),
  discountBdt: integer('discount_bdt').notNull().default(0),
  additionalChargesBdt: integer('additional_charges_bdt').notNull().default(0),
  taxBdt: integer('tax_bdt').notNull().default(0),
  grandTotalBdt: integer('grand_total_bdt').notNull().default(0),
  paidAmountBdt: integer('paid_amount_bdt').notNull().default(0),
  dueAmountBdt: integer('due_amount_bdt').notNull().default(0),
  notes: text('notes'),
  invoiceAttachmentUrl: text('invoice_attachment_url'),
  createdBy: text('created_by').notNull().default('Super Admin'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 33. Purchase Receivings & Product Receiving Audit
export const purchaseReceivings = pgTable('purchase_receivings', {
  id: serial('id').primaryKey(),
  receivingNumber: text('receiving_number').notNull().unique(), // e.g. RCV-2026-0001
  purchaseOrderId: integer('purchase_order_id').notNull(),
  dealerId: integer('dealer_id').notNull(),
  productId: integer('product_id'),
  productName: text('product_name').notNull(),
  sku: text('sku'),
  orderedQuantity: integer('ordered_quantity').notNull().default(0),
  previouslyReceivedQuantity: integer('previously_received_quantity').notNull().default(0),
  newlyReceivedQuantity: integer('newly_received_quantity').notNull().default(0),
  damagedQuantity: integer('damaged_quantity').notNull().default(0),
  acceptedQuantity: integer('accepted_quantity').notNull().default(0),
  receivingDate: timestamp('receiving_date').notNull().defaultNow(),
  receivedBy: text('received_by').notNull().default('Super Admin'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 34. Dealer Payments & Due Settlements
export const dealerPayments = pgTable('dealer_payments', {
  id: serial('id').primaryKey(),
  paymentNumber: text('payment_number').notNull().unique(), // e.g. PAY-2026-0001
  dealerId: integer('dealer_id').notNull(),
  purchaseOrderId: integer('purchase_order_id'),
  paymentDate: timestamp('payment_date').notNull().defaultNow(),
  paymentAmountBdt: integer('payment_amount_bdt').notNull(),
  paymentMethod: text('payment_method').notNull().default('BANK_TRANSFER'), // 'CASH' | 'BANK_TRANSFER' | 'BKASH' | 'NAGAD' | 'ROCKET' | 'OTHER'
  transactionReference: text('transaction_reference'),
  paymentReceiptUrl: text('payment_receipt_url'),
  paymentNotes: text('payment_notes'),
  recordedBy: text('recorded_by').notNull().default('Super Admin'),
  paymentStatus: text('payment_status').notNull().default('COMPLETED'), // 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERSED'
  reversalReason: text('reversal_reason'),
  reversedAt: timestamp('reversed_at'),
  reversedBy: text('reversed_by'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 35. Dealer Due Ledger (Double-Entry Debit/Credit Ledger)
export const dealerLedger = pgTable('dealer_ledger', {
  id: serial('id').primaryKey(),
  entryNumber: text('entry_number').notNull().unique(), // e.g. LED-2026-0001
  dealerId: integer('dealer_id').notNull(),
  transactionDate: timestamp('transaction_date').notNull().defaultNow(),
  transactionType: text('transaction_type').notNull(), // 'OPENING_BALANCE' | 'PURCHASE' | 'PAYMENT' | 'RETURN_ADJUSTMENT' | 'CORRECTION' | 'REVERSAL'
  description: text('description').notNull(),
  debitBdt: integer('debit_bdt').notNull().default(0), // increases liability/payable to dealer
  creditBdt: integer('credit_bdt').notNull().default(0), // decreases liability/payable to dealer
  runningBalanceBdt: integer('running_balance_bdt').notNull().default(0),
  referenceDocumentUrl: text('reference_document_url'),
  referenceId: text('reference_id'),
  recordedBy: text('recorded_by').notNull().default('Super Admin'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 36. Dealer Invoices & Documents Management
export const dealerDocuments = pgTable('dealer_documents', {
  id: serial('id').primaryKey(),
  documentNumber: text('document_number').notNull().unique(), // e.g. DOC-2026-0001
  dealerId: integer('dealer_id').notNull(),
  purchaseOrderId: integer('purchase_order_id'),
  paymentId: integer('payment_id'),
  documentType: text('document_type').notNull().default('INVOICE'), // 'INVOICE' | 'PURCHASE_BILL' | 'PAYMENT_RECEIPT' | 'BANK_PROOF' | 'RETURN_DOC' | 'WARRANTY_CLAIM' | 'OTHER'
  originalFileName: text('original_file_name').notNull(),
  fileUrl: text('file_url').notNull(),
  fileSize: integer('file_size').default(0),
  uploadedBy: text('uploaded_by').notNull().default('Super Admin'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 37. Dealer Returns & Claims
export const dealerReturns = pgTable('dealer_returns', {
  id: serial('id').primaryKey(),
  returnNumber: text('return_number').notNull().unique(), // e.g. RET-2026-0001
  dealerId: integer('dealer_id').notNull(),
  purchaseOrderId: integer('purchase_order_id'),
  productId: integer('product_id'),
  productName: text('product_name').notNull(),
  sku: text('sku'),
  quantity: integer('quantity').notNull().default(1),
  returnReason: text('return_reason').notNull(),
  defectDescription: text('defect_description'),
  supportingDocumentUrl: text('supporting_document_url'),
  requestedRefundBdt: integer('requested_refund_bdt').notNull().default(0),
  returnStatus: text('return_status').notNull().default('REQUESTED'), // 'REQUESTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESOLVED'
  approvedAdjustmentBdt: integer('approved_adjustment_bdt').notNull().default(0),
  resolutionNotes: text('resolution_notes'),
  approvedBy: text('approved_by'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 38. Dealer Activity & Audit Logs
export const dealerAuditLogs = pgTable('dealer_audit_logs', {
  id: serial('id').primaryKey(),
  dealerId: integer('dealer_id'),
  action: text('action').notNull(),
  performedBy: text('performed_by').notNull().default('Super Admin'),
  details: text('details').notNull(),
  beforeStateJson: text('before_state_json'),
  afterStateJson: text('after_state_json'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 39. Supplier Purchase Orders (Supplier Procurement)
export const supplierPurchaseOrders = pgTable('supplier_purchase_orders', {
  id: serial('id').primaryKey(),
  poNumber: text('po_number').notNull().unique(), // e.g. SPO-2026-0001
  supplierId: integer('supplier_id').notNull(),
  orderDate: timestamp('order_date').notNull().defaultNow(),
  expectedDeliveryDate: timestamp('expected_delivery_date'),
  status: text('status').notNull().default('DRAFT'), // 'DRAFT' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED'
  itemsJson: text('items_json').notNull().default('[]'),
  subtotalBdt: integer('subtotal_bdt').notNull().default(0),
  discountBdt: integer('discount_bdt').notNull().default(0),
  additionalChargesBdt: integer('additional_charges_bdt').notNull().default(0),
  taxBdt: integer('tax_bdt').notNull().default(0),
  grandTotalBdt: integer('grand_total_bdt').notNull().default(0),
  paidAmountBdt: integer('paid_amount_bdt').notNull().default(0),
  dueAmountBdt: integer('due_amount_bdt').notNull().default(0),
  notes: text('notes'),
  invoiceAttachmentUrl: text('invoice_attachment_url'),
  createdBy: text('created_by').notNull().default('Super Admin'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 40. Supplier Purchase Receivings & Goods Inflow Audit
export const supplierPurchaseReceivings = pgTable('supplier_purchase_receivings', {
  id: serial('id').primaryKey(),
  receivingNumber: text('receiving_number').notNull().unique(), // e.g. SRCV-2026-0001
  supplierPurchaseOrderId: integer('supplier_purchase_order_id').notNull(),
  supplierId: integer('supplier_id').notNull(),
  productId: integer('product_id'),
  productName: text('product_name').notNull(),
  sku: text('sku'),
  orderedQuantity: integer('ordered_quantity').notNull().default(0),
  previouslyReceivedQuantity: integer('previously_received_quantity').notNull().default(0),
  newlyReceivedQuantity: integer('newly_received_quantity').notNull().default(0),
  damagedQuantity: integer('damaged_quantity').notNull().default(0),
  acceptedQuantity: integer('accepted_quantity').notNull().default(0),
  receivingDate: timestamp('receiving_date').notNull().defaultNow(),
  receivedBy: text('received_by').notNull().default('Super Admin'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 41. Supplier Payments & Payables Settlement
export const supplierPayments = pgTable('supplier_payments', {
  id: serial('id').primaryKey(),
  paymentNumber: text('payment_number').notNull().unique(), // e.g. SPAY-2026-0001
  supplierId: integer('supplier_id').notNull(),
  supplierPurchaseOrderId: integer('supplier_purchase_order_id'),
  paymentDate: timestamp('payment_date').notNull().defaultNow(),
  paymentAmountBdt: integer('payment_amount_bdt').notNull(),
  paymentMethod: text('payment_method').notNull().default('BANK_TRANSFER'), // 'CASH' | 'BANK_TRANSFER' | 'BKASH' | 'NAGAD' | 'ROCKET' | 'OTHER'
  transactionReference: text('transaction_reference'),
  paymentReceiptUrl: text('payment_receipt_url'),
  paymentNotes: text('payment_notes'),
  recordedBy: text('recorded_by').notNull().default('Super Admin'),
  paymentStatus: text('payment_status').notNull().default('COMPLETED'), // 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERSED'
  reversalReason: text('reversal_reason'),
  reversedAt: timestamp('reversed_at'),
  reversedBy: text('reversed_by'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 42. Supplier Payables Ledger
export const supplierLedger = pgTable('supplier_ledger', {
  id: serial('id').primaryKey(),
  entryNumber: text('entry_number').notNull().unique(), // e.g. SLED-2026-0001
  supplierId: integer('supplier_id').notNull(),
  transactionDate: timestamp('transaction_date').notNull().defaultNow(),
  transactionType: text('transaction_type').notNull(), // 'OPENING_BALANCE' | 'PURCHASE' | 'PAYMENT' | 'RETURN_ADJUSTMENT' | 'CORRECTION' | 'REVERSAL'
  description: text('description').notNull(),
  debitBdt: integer('debit_bdt').notNull().default(0),
  creditBdt: integer('credit_bdt').notNull().default(0),
  runningBalanceBdt: integer('running_balance_bdt').notNull().default(0),
  referenceDocumentUrl: text('reference_document_url'),
  referenceId: text('reference_id'),
  recordedBy: text('recorded_by').notNull().default('Super Admin'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 43. Supplier Invoices & Documents Management
export const supplierDocuments = pgTable('supplier_documents', {
  id: serial('id').primaryKey(),
  documentNumber: text('document_number').notNull().unique(), // e.g. SDOC-2026-0001
  supplierId: integer('supplier_id').notNull(),
  supplierPurchaseOrderId: integer('supplier_purchase_order_id'),
  paymentId: integer('payment_id'),
  documentType: text('document_type').notNull().default('INVOICE'), // 'INVOICE' | 'PURCHASE_BILL' | 'PAYMENT_RECEIPT' | 'BANK_PROOF' | 'RETURN_DOC' | 'WARRANTY_CLAIM' | 'OTHER'
  originalFileName: text('original_file_name').notNull(),
  fileUrl: text('file_url').notNull(),
  fileSize: integer('file_size').default(0),
  uploadedBy: text('uploaded_by').notNull().default('Super Admin'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 44. Supplier Returns & Claims
export const supplierReturns = pgTable('supplier_returns', {
  id: serial('id').primaryKey(),
  returnNumber: text('return_number').notNull().unique(), // e.g. SRET-2026-0001
  supplierId: integer('supplier_id').notNull(),
  supplierPurchaseOrderId: integer('supplier_purchase_order_id'),
  productId: integer('product_id'),
  productName: text('product_name').notNull(),
  sku: text('sku'),
  quantity: integer('quantity').notNull().default(1),
  returnReason: text('return_reason').notNull(),
  defectDescription: text('defect_description'),
  supportingDocumentUrl: text('supporting_document_url'),
  requestedRefundBdt: integer('requested_refund_bdt').notNull().default(0),
  returnStatus: text('return_status').notNull().default('REQUESTED'), // 'REQUESTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESOLVED'
  approvedAdjustmentBdt: integer('approved_adjustment_bdt').notNull().default(0),
  resolutionNotes: text('resolution_notes'),
  approvedBy: text('approved_by'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 45. Supplier Activity & Audit Logs
export const supplierAuditLogs = pgTable('supplier_audit_logs', {
  id: serial('id').primaryKey(),
  supplierId: integer('supplier_id'),
  action: text('action').notNull(),
  performedBy: text('performed_by').notNull().default('Super Admin'),
  details: text('details').notNull(),
  beforeStateJson: text('before_state_json'),
  afterStateJson: text('after_state_json'),
  createdAt: timestamp('created_at').defaultNow(),
});


// 29. Courier Integrations & API Credentials (Steadfast, Pathao, RedX, Sundarban, Paperfly)
export const courierIntegrations = pgTable('courier_integrations', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  courierCode: text('courier_code').notNull(), // 'steadfast' | 'pathao' | 'redx' | 'sundarban' | 'paperfly'
  apiKey: text('api_key'),
  apiSecret: text('api_secret'),
  merchantId: text('merchant_id'),
  storeId: text('store_id'),
  pickupAddress: text('pickup_address'),
  isActive: boolean('is_active').notNull().default(true),
  lastTestStatus: text('last_test_status').notNull().default('CONNECTED'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 30. Cash On Delivery (COD) Settlements & Payments Ledger
export const codSettlements = pgTable('cod_settlements', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  orderId: integer('order_id').notNull(),
  orderNumber: text('order_number').notNull(),
  customerName: text('customer_name').notNull(),
  courierName: text('courier_name').notNull(), // 'Steadfast' | 'Pathao' | 'RedX' | 'Sundarban' | 'Paperfly'
  trackingCode: text('tracking_code'),
  orderTotalBdt: integer('order_total_bdt').notNull(),
  advancePaidBdt: integer('advance_paid_bdt').notNull().default(0),
  codAmountBdt: integer('cod_amount_bdt').notNull(),
  courierFeeBdt: integer('courier_fee_bdt').notNull().default(100),
  netSettledBdt: integer('net_settled_bdt').notNull(),
  settlementStatus: text('settlement_status').notNull().default('PENDING_COLLECTION'), // 'PENDING_COLLECTION' | 'IN_COURIER_TRANSIT' | 'SETTLED_TO_WALLET' | 'DISPUTED'
  collectedAt: timestamp('collected_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 31. Crowd-Sourced Fraud Checker Reports & Phone Delivery Risk Logs
export const fraudCheckLogs = pgTable('fraud_check_logs', {
  id: serial('id').primaryKey(),
  phone: text('phone').notNull(),
  customerName: text('customer_name'),
  totalOrdersCount: integer('total_orders_count').notNull().default(0),
  deliveredCount: integer('delivered_count').notNull().default(0),
  returnedCount: integer('returned_count').notNull().default(0),
  cancelledCount: integer('cancelled_count').notNull().default(0),
  successRatePercent: integer('success_rate_percent').notNull().default(100),
  riskLevel: text('risk_level').notNull().default('LOW'), // 'LOW' | 'MEDIUM' | 'HIGH'
  courierBreakdownJson: text('courier_breakdown_json').notNull().default('{}'),
  crowdNotesJson: text('crowd_notes_json').notNull().default('[]'),
  reportedByUid: text('reported_by_uid'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 32. Reseller Blocked IPs & Security Filter
export const blockedIps = pgTable('blocked_ips', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  storeId: integer('store_id'),
  ipAddress: text('ip_address').notNull(),
  reason: text('reason').notNull(),
  blockedBy: text('blocked_by').notNull().default('Reseller Admin'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 33. Reseller & Tenant Custom Domains
export const tenantDomains = pgTable('tenant_domains', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id').notNull(),
  ownerUid: text('owner_uid').notNull(),
  domain: text('domain').notNull(),
  normalizedDomain: text('normalized_domain').notNull().unique(),
  domainType: text('domain_type').notNull().default('root'), // 'root' | 'www' | 'subdomain'
  isPrimary: boolean('is_primary').notNull().default(false),
  verificationStatus: text('verification_status').notNull().default('pending'), // 'pending' | 'verified' | 'failed'
  verificationToken: text('verification_token').notNull(),
  verificationMethod: text('verification_method').notNull().default('txt'), // 'txt' | 'cname'
  dnsStatus: text('dns_status').notNull().default('pending'), // 'pending' | 'configured' | 'error'
  sslStatus: text('ssl_status').notNull().default('pending'), // 'pending' | 'provisioning' | 'active' | 'failed'
  routingStatus: text('routing_status').notNull().default('inactive'), // 'active' | 'inactive' | 'suspended'
  errorMessage: text('error_message'),
  verifiedAt: timestamp('verified_at'),
  sslIssuedAt: timestamp('ssl_issued_at'),
  lastCheckedAt: timestamp('last_checked_at'),
  historyJson: text('history_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 34. Super Admin Master Theme Registry
export const themeMasters = pgTable('theme_masters', {
  id: serial('id').primaryKey(),
  themeId: text('theme_id').notNull().unique(), // e.g. 'fashion_minimal', 'luxury_boutique', 'gadget_pro'
  name: text('name').notNull(),
  nameBn: text('name_bn'),
  description: text('description').notNull(),
  descriptionBn: text('description_bn'),
  coverImageUrl: text('cover_image_url'),
  category: text('category').notNull().default('FASHION'), // 'FASHION' | 'ELECTRONICS' | 'BEAUTY' | 'GENERAL' | 'GROCERY' | 'LUXURY' | 'ARTISAN'
  layoutType: text('layout_type').notNull().default('MODERN'), // 'MINIMAL' | 'GRID' | 'SPLIT' | 'CAROUSEL' | 'MAGAZINE' | 'SINGLE_PRODUCT'
  status: text('status').notNull().default('PUBLISHED'), // 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED'
  availability: text('availability').notNull().default('ALL_RESELLERS'), // 'ALL_RESELLERS' | 'SELECTED_PLANS' | 'SELECTED_RESELLERS' | 'SUPER_ADMIN_ONLY'
  allowedPlansJson: text('allowed_plans_json').notNull().default('["plan_free","plan_starter","plan_pro","plan_vip"]'),
  allowedResellersJson: text('allowed_resellers_json').notNull().default('[]'),
  currentVersion: text('current_version').notNull().default('1.0.0'),
  designTokensJson: text('design_tokens_json').notNull().default('{}'),
  headerConfigJson: text('header_config_json').notNull().default('{}'),
  homepageSectionsJson: text('homepage_sections_json').notNull().default('[]'),
  productCardConfigJson: text('product_card_config_json').notNull().default('{}'),
  pageTemplatesJson: text('page_templates_json').notNull().default('{}'),
  footerConfigJson: text('footer_config_json').notNull().default('{}'),
  customCss: text('custom_css'),
  createdBy: text('created_by').notNull().default('Super Admin'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 35. Theme Version History & Snapshots
export const themeVersions = pgTable('theme_versions', {
  id: serial('id').primaryKey(),
  themeMasterId: integer('theme_master_id').notNull(),
  themeId: text('theme_id').notNull(),
  versionNumber: text('version_number').notNull(),
  changeSummary: text('change_summary').notNull(),
  configSnapshotJson: text('config_snapshot_json').notNull(),
  customCssSnapshot: text('custom_css_snapshot'),
  editedByUid: text('edited_by_uid').notNull(),
  editedByEmail: text('edited_by_email').notNull(),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

// 36. Reseller Theme Customization Permissions
export const themePermissions = pgTable('theme_permissions', {
  id: serial('id').primaryKey(),
  themeId: text('theme_id').notNull(),
  planId: text('plan_id'), // if null, applies to all plans
  allowLogoEdit: boolean('allow_logo_edit').notNull().default(true),
  allowStoreNameEdit: boolean('allow_store_name_edit').notNull().default(true),
  allowBrandColorsEdit: boolean('allow_brand_colors_edit').notNull().default(true),
  allowTypographyEdit: boolean('allow_typography_edit').notNull().default(false),
  allowHomepageSectionsEdit: boolean('allow_homepage_sections_edit').notNull().default(true),
  allowSectionReorder: boolean('allow_section_reorder').notNull().default(false),
  allowProductCardStyleEdit: boolean('allow_product_card_style_edit').notNull().default(false),
  allowHeaderLayoutEdit: boolean('allow_header_layout_edit').notNull().default(false),
  allowFooterLayoutEdit: boolean('allow_footer_layout_edit').notNull().default(false),
  allowCustomCss: boolean('allow_custom_css').notNull().default(false),
  allowAdvancedCode: boolean('allow_advanced_code').notNull().default(false),
  presetTier: text('preset_tier').notNull().default('STANDARD'), // 'BASIC' | 'STANDARD' | 'ADVANCED'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 37. Theme Governance Audit Trail
export const themeAuditLogs = pgTable('theme_audit_logs', {
  id: serial('id').primaryKey(),
  themeId: text('theme_id').notNull(),
  themeName: text('theme_name').notNull(),
  action: text('action').notNull(), // 'CREATED' | 'EDITED' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED' | 'PERMISSIONS_UPDATED' | 'VERSION_RESTORED' | 'DUPLICATED'
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  details: text('details').notNull(),
  snapshotBeforeJson: text('snapshot_before_json'),
  snapshotAfterJson: text('snapshot_after_json'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 38. Reseller Store Theme Assignments
export const tenantThemeAssignments = pgTable('tenant_theme_assignments', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id').notNull().unique(),
  resellerUid: text('reseller_uid').notNull(),
  activeThemeId: text('active_theme_id').notNull(),
  activeVersion: text('active_version').notNull().default('1.0.0'),
  customizationsJson: text('customizations_json').notNull().default('{}'),
  customCss: text('custom_css'),
  appliedAt: timestamp('applied_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 39. In-Platform Marketplace Seller Chat Conversations (Identity Hidden)
export const chatConversations = pgTable('chat_conversations', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  productTitle: text('product_title').notNull(),
  productImageUrl: text('product_image_url'),
  customerUid: text('customer_uid').notNull(),
  customerName: text('customer_name').notNull(),
  ownerUid: text('owner_uid').notNull(),
  lastMessageText: text('last_message_text'),
  lastMessageAt: timestamp('last_message_at').defaultNow(),
  customerUnreadCount: integer('customer_unread_count').notNull().default(0),
  ownerUnreadCount: integer('owner_unread_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 40. In-Platform Marketplace Seller Chat Messages
export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id').notNull(),
  senderUid: text('sender_uid').notNull(),
  senderRole: text('sender_role').notNull(), // 'customer' | 'owner'
  senderDisplayName: text('sender_display_name').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 41. Reseller Restock Notification Subscriptions (Prompt 6)
export const restockSubscriptions = pgTable('restock_subscriptions', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  sourceType: text('source_type').notNull().default('PARTNER_RESELL'), // 'MARKETPLACE' | 'PARTNER_RESELL'
  productId: integer('product_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 42. Reseller -> Seller Shop Follows (Prompt 6)
export const sellerFollows = pgTable('seller_follows', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  storeId: integer('store_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 43. Admin-Managed Reseller Home Banners, Notices & Links (Prompt 6)
export const resellerHomeConfig = pgTable('reseller_home_config', {
  id: serial('id').primaryKey(),
  configKey: text('config_key').notNull().unique().default('default'),
  heroBannersJson: text('hero_banners_json').notNull().default('[]'),
  noticeText: text('notice_text').notNull().default(''),
  callCenterUrl: text('call_center_url').notNull().default(''),
  facebookUrl: text('facebook_url').notNull().default(''),
  youtubeUrl: text('youtube_url').notNull().default(''),
  telegramUrl: text('telegram_url').notNull().default(''),
  campaignBannerTitle: text('campaign_banner_title').notNull().default(''),
  campaignBannerSubtitle: text('campaign_banner_subtitle').notNull().default(''),
  campaignBannerImageUrl: text('campaign_banner_image_url').notNull().default(''),
  campaignBannerLinkUrl: text('campaign_banner_link_url').notNull().default(''),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 44. Linked Reseller Store Products — One Product, Linked, Never Copied (Prompt 7)
export const resellerStoreLinks = pgTable('reseller_store_links', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  resellerStoreId: integer('reseller_store_id').notNull(),
  sourceProductId: integer('source_product_id').notNull(),
  sellerUid: text('seller_uid').notNull(),
  sellingPriceBdt: integer('selling_price_bdt').notNull(),
  isVisible: boolean('is_visible').notNull().default(true),
  status: text('status').notNull().default('ACTIVE'), // 'ACTIVE' | 'REMOVED_BY_RESELLER' | 'REMOVED_BY_SELLER' | 'REVOKED_RESELL_OFF' | 'SOURCE_DELETED'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 45. Reseller -> Seller Product Resell Requests (Prompt 7)
export const sellerResellRequests = pgTable('seller_resell_requests', {
  id: serial('id').primaryKey(),
  sourceProductId: integer('source_product_id').notNull(),
  sellerUid: text('seller_uid').notNull(),
  resellerUid: text('reseller_uid').notNull(),
  resellerStoreId: integer('reseller_store_id').notNull(),
  resellerStoreName: text('reseller_store_name').notNull(),
  message: text('message').notNull().default(''),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'APPROVED' | 'REJECTED'
  approvalScope: text('approval_scope'), // 'SINGLE' | 'ALL' | null
  rejectionReason: text('rejection_reason'),
  decidedAt: timestamp('decided_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 46. Per-Reseller Product Permission Grants / Revocations (Prompt 7)
export const sellerProductResellGrants = pgTable('seller_product_resell_grants', {
  id: serial('id').primaryKey(),
  sourceProductId: integer('source_product_id').notNull(),
  sellerUid: text('seller_uid').notNull(),
  resellerUid: text('reseller_uid').notNull(),
  status: text('status').notNull(), // 'ALLOWED' | 'REVOKED'
  resellerPriceBdt: integer('reseller_price_bdt'),
  maxSellingPriceBdt: integer('max_selling_price_bdt'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 47. Reseller Manual Order Cart (Server-persisted, Prompt 8)
export const resellerManualCartItems = pgTable('reseller_manual_cart_items', {
  id: serial('id').primaryKey(),
  resellerUid: text('reseller_uid').notNull(),
  sourceProductId: integer('source_product_id').notNull(),
  sellerUid: text('seller_uid').notNull(),
  selectedVariant: text('selected_variant').notNull().default('Standard'),
  quantity: integer('quantity').notNull().default(1),
  sellingPriceBdt: integer('selling_price_bdt').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 51. Support Ticket Thread Replies (Prompt 12)
export const supportTicketReplies = pgTable('support_ticket_replies', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id').notNull(),
  senderUid: text('sender_uid').notNull(),
  senderName: text('sender_name').notNull(),
  senderRole: text('sender_role').notNull().default('USER'), // 'USER' | 'ADMIN'
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 52. Sales Guidelines Pages (Prompt 12 — Admin Managed)
export const guidelinePages = pgTable('guideline_pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull(),
  titleBn: text('title_bn').notNull(),
  category: text('category').notNull().default('HOW_TO_SELL'), // 'HOW_TO_SELL' | 'DELIVERY_RULES' | 'RETURN_RULES' | 'PROFIT_TIPS' | 'GENERAL'
  contentBn: text('content_bn').notNull(),
  videoUrl: text('video_url'),
  displayOrder: integer('display_order').notNull().default(1),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 53. Learning Items (Prompt 12 — Video/Article Library)
export const learningItems = pgTable('learning_items', {
  id: serial('id').primaryKey(),
  titleBn: text('title_bn').notNull(),
  category: text('category').notNull().default('সেলস'),
  itemType: text('item_type').notNull().default('VIDEO'), // 'VIDEO' | 'ARTICLE'
  descriptionBn: text('description_bn').notNull(),
  videoUrl: text('video_url'),
  durationText: text('duration_text'),
  displayOrder: integer('display_order').notNull().default(1),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 54. Learning Progress per User (Prompt 12)
export const learningProgress = pgTable(
  'learning_progress',
  {
    id: serial('id').primaryKey(),
    userUid: text('user_uid').notNull(),
    learningItemId: integer('learning_item_id').notNull(),
    watchedAt: timestamp('watched_at').defaultNow(),
  },
  (table) => ({
    userItemUnique: uniqueIndex('learning_progress_user_item_uidx').on(
      table.userUid,
      table.learningItemId
    ),
  })
);

// 55. Custom Print Orders (Prompt 12)
export const customPrintOrders = pgTable('custom_print_orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  requesterUid: text('requester_uid').notNull(),
  requesterRole: text('requester_role').notNull().default('reseller'), // 'seller' | 'reseller'
  requesterName: text('requester_name').notNull(),
  shopName: text('shop_name'),
  productType: text('product_type').notNull(), // 'TSHIRT' | 'MUG' | 'CAP' | 'BAG'
  designImageUrl: text('design_image_url').notNull(),
  quantity: integer('quantity').notNull().default(1),
  sizeOrColor: text('size_or_color').notNull().default('Standard'),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerAddress: text('customer_address').notNull(),
  unitPriceBdt: integer('unit_price_bdt').notNull(),
  sellingPriceBdt: integer('selling_price_bdt').notNull().default(0),
  profitBdt: integer('profit_bdt').notNull().default(0),
  advanceDeliveryBdt: integer('advance_delivery_bdt').notNull().default(0),
  totalAmountBdt: integer('total_amount_bdt').notNull(),
  ledgerEntryId: integer('ledger_entry_id'),
  refundLedgerEntryId: integer('refund_ledger_entry_id'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'PRINTING' | 'COURIER' | 'DELIVERED' | 'CANCELLED'
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 56. Mobile Recharge & Bill Pay Transactions (Prompt 12 — Real records only)
export const utilityTransactions = pgTable('utility_transactions', {
  id: serial('id').primaryKey(),
  txNumber: text('tx_number').notNull().unique(),
  userUid: text('user_uid').notNull(),
  userRole: text('user_role').notNull().default('reseller'),
  txType: text('tx_type').notNull(), // 'RECHARGE' | 'BILL_PAY'
  providerOrOperator: text('provider_or_operator').notNull(),
  subType: text('sub_type').notNull(), // 'PREPAID' | 'POSTPAID' | 'ELECTRICITY' | 'GAS' | 'WATER' | 'INTERNET' | 'TV' | 'OTHER'
  accountOrMobile: text('account_or_mobile').notNull(),
  amountBdt: integer('amount_bdt').notNull(),
  commissionRatePct: text('commission_rate_pct').notNull().default('0'),
  commissionBdt: integer('commission_bdt').notNull().default(0),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'SUCCESS' | 'FAILED'
  externalRef: text('external_ref'),
  note: text('note'),
  debitLedgerEntryId: integer('debit_ledger_entry_id'),
  refundLedgerEntryId: integer('refund_ledger_entry_id'),
  commissionLedgerEntryId: integer('commission_ledger_entry_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 57. Freelancing Marketplace Services (Prompt 12 — No fake gigs seeded)
export const freelanceServices = pgTable('freelance_services', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  ownerRole: text('owner_role').notNull().default('reseller'),
  shopName: text('shop_name').notNull(),
  category: text('category').notNull().default('ডিজাইন'), // 'ডিজাইন' | 'মার্কেটিং' | 'ওয়েবসাইট' | 'ভিডিও' | 'অন্যান্য'
  titleBn: text('title_bn').notNull(),
  descriptionBn: text('description_bn').notNull(),
  priceBdt: integer('price_bdt').notNull(),
  deliveryDays: integer('delivery_days').notNull().default(3),
  approvalStatus: text('approval_status').notNull().default('PENDING'), // 'PENDING' | 'APPROVED' | 'REJECTED'
  rejectionReason: text('rejection_reason'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 58. Freelancing Service Orders (Prompt 12 — Admin Queue with Status Tracking)
export const freelanceServiceOrders = pgTable('freelance_service_orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  serviceId: integer('service_id').notNull(),
  serviceTitleBn: text('service_title_bn').notNull(),
  sellerUid: text('seller_uid').notNull(),
  buyerUid: text('buyer_uid').notNull(),
  buyerName: text('buyer_name').notNull(),
  buyerRole: text('buyer_role').notNull().default('reseller'),
  priceBdt: integer('price_bdt').notNull(),
  paymentMethod: text('payment_method').notNull().default('COD_REQUEST'), // 'WALLET' | 'COD_REQUEST'
  briefNote: text('brief_note').notNull().default(''),
  ledgerEntryId: integer('ledger_entry_id'),
  refundLedgerEntryId: integer('refund_ledger_entry_id'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'IN_PROGRESS' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED'
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 59. Seller External Shop Connections (Prompt 13 — Multiple shops per seller, encrypted key)
export const sellerExternalConnections = pgTable('seller_external_connections', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  storeId: integer('store_id').notNull(),
  shopName: text('shop_name').notNull(),
  shopUrl: text('shop_url').notNull(),
  apiKeyEncrypted: text('api_key_encrypted').notNull(),
  apiKeyMasked: text('api_key_masked').notNull(),
  status: text('status').notNull().default('CONNECTED'), // 'CONNECTED' | 'DISCONNECTED' | 'ERROR'
  lastTestAt: timestamp('last_test_at'),
  lastTestMessage: text('last_test_message'),
  lastSyncAt: timestamp('last_sync_at'),
  lastSyncStatus: text('last_sync_status').notNull().default('IDLE'), // 'IDLE' | 'SUCCESS' | 'PARTIAL' | 'ERROR'
  lastSyncError: text('last_sync_error'),
  productCount: integer('product_count').notNull().default(0),
  autoSyncEnabled: boolean('auto_sync_enabled').notNull().default(true),
  syncIntervalMinutes: integer('sync_interval_minutes').notNull().default(360),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 60. External Product Links (Prompt 13 — Prevents duplicates & keeps order history safe)
export const externalProductLinks = pgTable(
  'external_product_links',
  {
    id: serial('id').primaryKey(),
    connectionId: integer('connection_id').notNull(),
    ownerUid: text('owner_uid').notNull(),
    zavoraProductId: integer('zavora_product_id').notNull(),
    externalProductId: text('external_product_id').notNull(),
    externalSku: text('external_sku'),
    lastSyncedHash: text('last_synced_hash'),
    externalStatus: text('external_status').notNull().default('ACTIVE'), // 'ACTIVE' | 'HIDDEN' | 'DELETED'
    connectionDisconnected: boolean('connection_disconnected').notNull().default(false),
    lastSyncedAt: timestamp('last_synced_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    connExternalProductUnique: uniqueIndex('ext_prod_links_conn_ext_uidx').on(
      table.connectionId,
      table.externalProductId
    ),
  })
);

// 61. External Shop Sync Logs (Prompt 13)
export const externalSyncLogs = pgTable('external_sync_logs', {
  id: serial('id').primaryKey(),
  connectionId: integer('connection_id').notNull(),
  ownerUid: text('owner_uid').notNull(),
  shopName: text('shop_name').notNull(),
  triggerType: text('trigger_type').notNull().default('MANUAL'), // 'IMPORT' | 'MANUAL' | 'SCHEDULED'
  addedCount: integer('added_count').notNull().default(0),
  updatedCount: integer('updated_count').notNull().default(0),
  hiddenCount: integer('hidden_count').notNull().default(0),
  skippedCount: integer('skipped_count').notNull().default(0),
  failedCount: integer('failed_count').notNull().default(0),
  status: text('status').notNull().default('SUCCESS'), // 'SUCCESS' | 'PARTIAL' | 'ERROR'
  errorSummaryBn: text('error_summary_bn'),
  detailsJson: text('details_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 62. Outbound External Order Push Queue (Prompt 13 — Retryable, never loses an order)
export const externalOrderPushes = pgTable(
  'external_order_pushes',
  {
    id: serial('id').primaryKey(),
    connectionId: integer('connection_id').notNull(),
    ownerUid: text('owner_uid').notNull(),
    orderId: integer('order_id').notNull(),
    orderNumber: text('order_number').notNull(),
    externalOrderId: text('external_order_id'),
    externalOrderStatus: text('external_order_status'),
    payloadJson: text('payload_json').notNull(),
    status: text('status').notNull().default('PENDING'), // 'PENDING' | 'PUSHED' | 'FAILED'
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    lastAttemptAt: timestamp('last_attempt_at'),
    lastStatusSyncAt: timestamp('last_status_sync_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    connOrderUnique: uniqueIndex('ext_order_pushes_conn_ord_uidx').on(
      table.connectionId,
      table.orderId
    ),
  })
);

// 63. Zavora Integration API Keys (Prompt 13 — SHA-256 hashed, revocable, rate-limited)
export const zavoraApiKeys = pgTable('zavora_api_keys', {
  id: serial('id').primaryKey(),
  label: text('label').notNull(),
  shopName: text('shop_name').notNull(),
  ownerUid: text('owner_uid'), // optional seller scope; null = admin/global
  keyPrefix: text('key_prefix').notNull(),
  keyHash: text('key_hash').notNull().unique(),
  keyMasked: text('key_masked').notNull(),
  rateLimitPerMinute: integer('rate_limit_per_minute').notNull().default(60),
  status: text('status').notNull().default('ACTIVE'), // 'ACTIVE' | 'REVOKED'
  lastUsedAt: timestamp('last_used_at'),
  createdByUid: text('created_by_uid').notNull(),
  revokedAt: timestamp('revoked_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Prompt 14: PayVerify Gateway Configuration (singleton, secrets AES-256-GCM encrypted)
export const payverifySettings = pgTable('payverify_settings', {
  id: text('id').primaryKey().default('default'),
  apiBaseUrl: text('api_base_url').notNull().default('https://payverify.bd'),
  storeApiKeyEncrypted: text('store_api_key_encrypted'),
  storeApiKeyMasked: text('store_api_key_masked'),
  webhookSecretEncrypted: text('webhook_secret_encrypted'),
  webhookSecretMasked: text('webhook_secret_masked'),
  isEnabled: boolean('is_enabled').notNull().default(false),
  sandboxMode: boolean('sandbox_mode').notNull().default(false),
  lastTestAt: timestamp('last_test_at'),
  lastTestOk: boolean('last_test_ok'),
  lastTestMessage: text('last_test_message'),
  updatedByUid: text('updated_by_uid'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Prompt 14: Plan Purchases, PayVerify Checkout Sessions & Invoices/Receipts
export const planPurchases = pgTable('plan_purchases', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  userUid: text('user_uid').notNull(),
  userRole: text('user_role').notNull().default('reseller'),
  planId: text('plan_id').notNull(),
  planNameEn: text('plan_name_en').notNull(),
  planNameBn: text('plan_name_bn').notNull(),
  amountBdt: integer('amount_bdt').notNull(),
  durationDays: integer('duration_days').notNull().default(30),
  purchaseType: text('purchase_type').notNull().default('BUY'), // 'BUY' | 'UPGRADE' | 'RENEW' | 'MANUAL'
  paymentMethod: text('payment_method').notNull().default('PAYVERIFY'), // 'PAYVERIFY' | 'ADMIN_MANUAL'
  paymentProvider: text('payment_provider'), // populated from PayVerify webhook (e.g., bKash, Nagad)
  payverifySessionId: text('payverify_session_id'),
  payverifyInvoiceId: text('payverify_invoice_id'),
  payverifyTrxId: text('payverify_trx_id'),
  checkoutUrl: text('checkout_url'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'PAID' | 'CANCELLED' | 'FAILED' | 'EXPIRED'
  manualReason: text('manual_reason'),
  activatedByUid: text('activated_by_uid'),
  previousExpiresAt: timestamp('previous_expires_at'),
  newExpiresAt: timestamp('new_expires_at'),
  paidAt: timestamp('paid_at'),
  webhookPayloadJson: text('webhook_payload_json'),
  receiptJson: text('receipt_json'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Prompt 14: Webhook Verification Audit Log
export const planPaymentWebhookLogs = pgTable('plan_payment_webhook_logs', {
  id: serial('id').primaryKey(),
  purchaseId: integer('purchase_id'),
  invoiceNumber: text('invoice_number'),
  eventType: text('event_type').notNull().default('PAYMENT_WEBHOOK'),
  verified: boolean('verified').notNull().default(false),
  reason: text('reason'),
  payloadHash: text('payload_hash'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Prompt 15: Global Brand Settings (single source of truth across app, invoices, emails, SEO)
export const brandSettings = pgTable('brand_settings', {
  id: text('id').primaryKey().default('default'),
  brandName: text('brand_name').notNull().default('ZAVORA Express'),
  brandNameBn: text('brand_name_bn').notNull().default('জাভোরা এক্সপ্রেস'),
  taglineEn: text('tagline_en').notNull().default('Multi-Vendor E-Commerce Marketplace & Partner Hub'),
  taglineBn: text('tagline_bn').notNull().default('মাল্টি-ভেন্ডর ই-কমার্স মার্কেটপ্লেস ও পার্টনার হাব'),
  logoUrl: text('logo_url').notNull().default(''),
  faviconUrl: text('favicon_url').notNull().default(''),
  hotline: text('hotline').notNull().default(''),
  whatsapp: text('whatsapp').notNull().default(''),
  email: text('email').notNull().default(''),
  address: text('address').notNull().default(''),
  facebookUrl: text('facebook_url').notNull().default(''),
  youtubeUrl: text('youtube_url').notNull().default(''),
  telegramUrl: text('telegram_url').notNull().default(''),
  smsSenderId: text('sms_sender_id').notNull().default('ZAVORA'),
  updatedByUid: text('updated_by_uid'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Prompt 15: Admin-Editable Real Policy Pages (Bangla-first)
export const policyPages = pgTable('policy_pages', {
  slug: text('slug').primaryKey(), // 'privacy' | 'terms' | 'return-refund' | 'delivery' | 'faq'
  titleBn: text('title_bn').notNull(),
  titleEn: text('title_en').notNull(),
  contentBn: text('content_bn').notNull(),
  updatedByUid: text('updated_by_uid'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Prompt 15: Admin Cleanup Review Queue ("পরিষ্কার পর্যালোচনা") — keeps ambiguous/TEST data for owner decision
export const cleanupReviewItems = pgTable('cleanup_review_items', {
  id: serial('id').primaryKey(),
  entityType: text('entity_type').notNull(), // 'order' | 'user' | 'product' | 'external_source'
  entityId: text('entity_id').notNull(),
  label: text('label').notNull(),
  reasonBn: text('reason_bn').notNull(),
  tag: text('tag').notNull().default('REVIEW'), // 'TEST' | 'REVIEW'
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'KEEP' | 'DELETED'
  decidedByUid: text('decided_by_uid'),
  decidedAt: timestamp('decided_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  stores: many(stores),
  products: many(resellerProducts),
  orders: many(orders),
}));

export const storesRelations = relations(stores, ({ one, many }) => ({
  owner: one(users, {
    fields: [stores.ownerUid],
    references: [users.uid],
  }),
  products: many(resellerProducts),
  orders: many(orders),
}));

export const resellerProductsRelations = relations(resellerProducts, ({ one }) => ({
  store: one(stores, {
    fields: [resellerProducts.storeId],
    references: [stores.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  store: one(stores, {
    fields: [orders.storeId],
    references: [stores.id],
  }),
}));

