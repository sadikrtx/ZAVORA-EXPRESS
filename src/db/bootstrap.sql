CREATE TABLE IF NOT EXISTS "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor_uid" text NOT NULL,
	"actor_email" text NOT NULL,
	"actor_role" text NOT NULL,
	"action" text NOT NULL,
	"target_entity" text NOT NULL,
	"target_id" text NOT NULL,
	"details" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "blocked_ips" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"store_id" integer,
	"ip_address" text NOT NULL,
	"reason" text NOT NULL,
	"blocked_by" text DEFAULT 'Reseller Admin' NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "brand_settings" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"brand_name" text DEFAULT 'ZAVORA Express' NOT NULL,
	"brand_name_bn" text DEFAULT 'জাভোরা এক্সপ্রেস' NOT NULL,
	"tagline_en" text DEFAULT 'Multi-Vendor E-Commerce Marketplace & Partner Hub' NOT NULL,
	"tagline_bn" text DEFAULT 'মাল্টি-ভেন্ডর ই-কমার্স মার্কেটপ্লেস ও পার্টনার হাব' NOT NULL,
	"logo_url" text DEFAULT '' NOT NULL,
	"favicon_url" text DEFAULT '' NOT NULL,
	"hotline" text DEFAULT '' NOT NULL,
	"whatsapp" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"facebook_url" text DEFAULT '' NOT NULL,
	"youtube_url" text DEFAULT '' NOT NULL,
	"telegram_url" text DEFAULT '' NOT NULL,
	"sms_sender_id" text DEFAULT 'ZAVORA' NOT NULL,
	"updated_by_uid" text,
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "cart_activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"reseller_uid" text NOT NULL,
	"product_id" integer NOT NULL,
	"product_title" text NOT NULL,
	"product_image" text,
	"selected_variant" text DEFAULT 'Standard' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"unit_price_bdt" integer NOT NULL,
	"session_id" text NOT NULL,
	"customer_name" text,
	"customer_phone" text,
	"action_type" text DEFAULT 'ADD_TO_CART' NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "category_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"reseller_name" text NOT NULL,
	"reseller_email" text NOT NULL,
	"store_id" integer,
	"store_name" text,
	"request_type" text DEFAULT 'CATEGORY' NOT NULL,
	"suggested_name_en" text NOT NULL,
	"suggested_name_bn" text NOT NULL,
	"parent_category_id" integer,
	"parent_category_name" text,
	"reason" text NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"admin_notes" text,
	"created_category_id" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "chat_conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"product_title" text NOT NULL,
	"product_image_url" text,
	"customer_uid" text NOT NULL,
	"customer_name" text NOT NULL,
	"owner_uid" text NOT NULL,
	"last_message_text" text,
	"last_message_at" timestamp DEFAULT now(),
	"customer_unread_count" integer DEFAULT 0 NOT NULL,
	"owner_unread_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversation_id" integer NOT NULL,
	"sender_uid" text NOT NULL,
	"sender_role" text NOT NULL,
	"sender_display_name" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "cleanup_review_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"label" text NOT NULL,
	"reason_bn" text NOT NULL,
	"tag" text DEFAULT 'REVIEW' NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"decided_by_uid" text,
	"decided_at" timestamp,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "cod_settlements" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"order_id" integer NOT NULL,
	"order_number" text NOT NULL,
	"customer_name" text NOT NULL,
	"courier_name" text NOT NULL,
	"tracking_code" text,
	"order_total_bdt" integer NOT NULL,
	"advance_paid_bdt" integer DEFAULT 0 NOT NULL,
	"cod_amount_bdt" integer NOT NULL,
	"courier_fee_bdt" integer DEFAULT 100 NOT NULL,
	"net_settled_bdt" integer NOT NULL,
	"settlement_status" text DEFAULT 'PENDING_COLLECTION' NOT NULL,
	"collected_at" timestamp,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "copyright_claims" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"store_id" integer NOT NULL,
	"reporter_name" text NOT NULL,
	"reason" text NOT NULL,
	"evidence_url" text,
	"status" text DEFAULT 'OPEN_REVIEW' NOT NULL,
	"admin_resolution_note" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "courier_integrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"courier_code" text NOT NULL,
	"api_key" text,
	"api_secret" text,
	"merchant_id" text,
	"store_id" text,
	"pickup_address" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_test_status" text DEFAULT 'CONNECTED' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "custom_print_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_number" text NOT NULL,
	"requester_uid" text NOT NULL,
	"requester_role" text DEFAULT 'reseller' NOT NULL,
	"requester_name" text NOT NULL,
	"shop_name" text,
	"product_type" text NOT NULL,
	"design_image_url" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"size_or_color" text DEFAULT 'Standard' NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"customer_address" text NOT NULL,
	"unit_price_bdt" integer NOT NULL,
	"selling_price_bdt" integer DEFAULT 0 NOT NULL,
	"profit_bdt" integer DEFAULT 0 NOT NULL,
	"advance_delivery_bdt" integer DEFAULT 0 NOT NULL,
	"total_amount_bdt" integer NOT NULL,
	"ledger_entry_id" integer,
	"refund_ledger_entry_id" integer,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"admin_note" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "custom_print_orders_order_number_unique" UNIQUE("order_number")
);

CREATE TABLE IF NOT EXISTS "customer_support_tickets" (
	"id" serial PRIMARY KEY NOT NULL,
	"ticket_number" text NOT NULL,
	"customer_uid" text,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"customer_email" text,
	"customer_order_number" text,
	"request_type" text DEFAULT 'GENERAL_SUPPORT' NOT NULL,
	"subject" text NOT NULL,
	"message" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"subject_category" text,
	"unread_by_admin" boolean DEFAULT true NOT NULL,
	"unread_by_user" boolean DEFAULT false NOT NULL,
	"closed_at" timestamp,
	"updated_at" timestamp DEFAULT now(),
	"resolution_note" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "customer_support_tickets_ticket_number_unique" UNIQUE("ticket_number")
);

CREATE TABLE IF NOT EXISTS "dealer_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"dealer_id" integer,
	"action" text NOT NULL,
	"performed_by" text DEFAULT 'Super Admin' NOT NULL,
	"details" text NOT NULL,
	"before_state_json" text,
	"after_state_json" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "dealer_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_number" text NOT NULL,
	"dealer_id" integer NOT NULL,
	"purchase_order_id" integer,
	"payment_id" integer,
	"document_type" text DEFAULT 'INVOICE' NOT NULL,
	"original_file_name" text NOT NULL,
	"file_url" text NOT NULL,
	"file_size" integer DEFAULT 0,
	"uploaded_by" text DEFAULT 'Super Admin' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "dealer_documents_document_number_unique" UNIQUE("document_number")
);

CREATE TABLE IF NOT EXISTS "dealer_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"entry_number" text NOT NULL,
	"dealer_id" integer NOT NULL,
	"transaction_date" timestamp DEFAULT now() NOT NULL,
	"transaction_type" text NOT NULL,
	"description" text NOT NULL,
	"debit_bdt" integer DEFAULT 0 NOT NULL,
	"credit_bdt" integer DEFAULT 0 NOT NULL,
	"running_balance_bdt" integer DEFAULT 0 NOT NULL,
	"reference_document_url" text,
	"reference_id" text,
	"recorded_by" text DEFAULT 'Super Admin' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "dealer_ledger_entry_number_unique" UNIQUE("entry_number")
);

CREATE TABLE IF NOT EXISTS "dealer_payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"payment_number" text NOT NULL,
	"dealer_id" integer NOT NULL,
	"purchase_order_id" integer,
	"payment_date" timestamp DEFAULT now() NOT NULL,
	"payment_amount_bdt" integer NOT NULL,
	"payment_method" text DEFAULT 'BANK_TRANSFER' NOT NULL,
	"transaction_reference" text,
	"payment_receipt_url" text,
	"payment_notes" text,
	"recorded_by" text DEFAULT 'Super Admin' NOT NULL,
	"payment_status" text DEFAULT 'COMPLETED' NOT NULL,
	"reversal_reason" text,
	"reversed_at" timestamp,
	"reversed_by" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "dealer_payments_payment_number_unique" UNIQUE("payment_number")
);

CREATE TABLE IF NOT EXISTS "dealer_returns" (
	"id" serial PRIMARY KEY NOT NULL,
	"return_number" text NOT NULL,
	"dealer_id" integer NOT NULL,
	"purchase_order_id" integer,
	"product_id" integer,
	"product_name" text NOT NULL,
	"sku" text,
	"quantity" integer DEFAULT 1 NOT NULL,
	"return_reason" text NOT NULL,
	"defect_description" text,
	"supporting_document_url" text,
	"requested_refund_bdt" integer DEFAULT 0 NOT NULL,
	"return_status" text DEFAULT 'REQUESTED' NOT NULL,
	"approved_adjustment_bdt" integer DEFAULT 0 NOT NULL,
	"resolution_notes" text,
	"approved_by" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "dealer_returns_return_number_unique" UNIQUE("return_number")
);

CREATE TABLE IF NOT EXISTS "dealers" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text DEFAULT 'PLATFORM_ADMIN' NOT NULL,
	"dealer_code" text,
	"name" text NOT NULL,
	"contact_person" text,
	"phone" text NOT NULL,
	"alt_phone" text,
	"whatsapp" text,
	"email" text,
	"business_address" text,
	"area_city" text DEFAULT 'Dhaka' NOT NULL,
	"territory" text DEFAULT 'Dhaka North' NOT NULL,
	"business_type" text DEFAULT 'WHOLESALER' NOT NULL,
	"category" text DEFAULT 'GENERAL' NOT NULL,
	"tier" text DEFAULT 'BRONZE' NOT NULL,
	"commission_rate_percent" integer DEFAULT 10 NOT NULL,
	"payment_terms" text DEFAULT 'NET_30' NOT NULL,
	"default_due_days" integer DEFAULT 30 NOT NULL,
	"opening_balance_bdt" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"notes" text,
	"last_transaction_date" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "external_brands" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"official_website" text NOT NULL,
	"verification_status" text DEFAULT 'PENDING_VERIFICATION' NOT NULL,
	"connection_status" text DEFAULT 'CONNECTED' NOT NULL,
	"marketplace_visibility" text DEFAULT 'PRIVATE_RESELLERS' NOT NULL,
	"permitted_plans_json" text DEFAULT '["plan_starter","plan_pro","plan_vip"]' NOT NULL,
	"approval_policy" text DEFAULT 'MANUAL_ADMIN_APPROVAL' NOT NULL,
	"min_margin_percent" integer DEFAULT 15 NOT NULL,
	"brand_policy_notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "external_brands_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "external_order_pushes" (
	"id" serial PRIMARY KEY NOT NULL,
	"connection_id" integer NOT NULL,
	"owner_uid" text NOT NULL,
	"order_id" integer NOT NULL,
	"order_number" text NOT NULL,
	"external_order_id" text,
	"external_order_status" text,
	"payload_json" text NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"last_attempt_at" timestamp,
	"last_status_sync_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "external_product_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"connection_id" integer NOT NULL,
	"owner_uid" text NOT NULL,
	"zavora_product_id" integer NOT NULL,
	"external_product_id" text NOT NULL,
	"external_sku" text,
	"last_synced_hash" text,
	"external_status" text DEFAULT 'ACTIVE' NOT NULL,
	"connection_disconnected" boolean DEFAULT false NOT NULL,
	"last_synced_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "external_sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"brand_id" integer NOT NULL,
	"display_name" text NOT NULL,
	"base_url" text NOT NULL,
	"integration_type" text NOT NULL,
	"auth_method" text NOT NULL,
	"has_configured_secret" boolean DEFAULT false NOT NULL,
	"secret_key_masked" text,
	"sync_schedule" text DEFAULT 'EVERY_6_HOURS' NOT NULL,
	"pricing_rule_type" text DEFAULT 'FIXED_RESELLER_MARGIN' NOT NULL,
	"pricing_rule_value" integer DEFAULT 20 NOT NULL,
	"stock_sync_enabled" boolean DEFAULT true NOT NULL,
	"reseller_eligibility" text DEFAULT 'APPROVED_RESELLERS' NOT NULL,
	"verification_status" text DEFAULT 'VERIFIED' NOT NULL,
	"last_sync_at" timestamp,
	"last_sync_status" text DEFAULT 'IDLE' NOT NULL,
	"last_error_log" text,
	"field_mapping_json" text DEFAULT '{"id":"external_id","title":"product_name","sku":"sku_code","cost":"wholesale_bdt","mrp":"retail_bdt","stock":"inventory_qty"}' NOT NULL,
	"sync_history_json" text DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "external_sync_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"connection_id" integer NOT NULL,
	"owner_uid" text NOT NULL,
	"shop_name" text NOT NULL,
	"trigger_type" text DEFAULT 'MANUAL' NOT NULL,
	"added_count" integer DEFAULT 0 NOT NULL,
	"updated_count" integer DEFAULT 0 NOT NULL,
	"hidden_count" integer DEFAULT 0 NOT NULL,
	"skipped_count" integer DEFAULT 0 NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'SUCCESS' NOT NULL,
	"error_summary_bn" text,
	"details_json" text DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "feature_registry" (
	"key" text PRIMARY KEY NOT NULL,
	"name_en" text NOT NULL,
	"name_bn" text NOT NULL,
	"description_en" text NOT NULL,
	"description_bn" text NOT NULL,
	"global_enabled" boolean DEFAULT true NOT NULL,
	"allowed_plans" text DEFAULT '["plan_free","plan_starter","plan_pro","plan_vip"]' NOT NULL,
	"allowed_roles" text DEFAULT '["SUPER_ADMIN","RESELLER"]' NOT NULL,
	"user_overrides" text DEFAULT '{}' NOT NULL,
	"store_overrides" text DEFAULT '{}' NOT NULL,
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "financial_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_code" text NOT NULL,
	"reseller_uid" text NOT NULL,
	"order_id" integer,
	"entry_type" text NOT NULL,
	"amount_bdt" integer NOT NULL,
	"balance_after_bdt" integer NOT NULL,
	"settlement_status" text DEFAULT 'SETTLED' NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "financial_ledger_transaction_code_unique" UNIQUE("transaction_code")
);

CREATE TABLE IF NOT EXISTS "fraud_check_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"phone" text NOT NULL,
	"customer_name" text,
	"total_orders_count" integer DEFAULT 0 NOT NULL,
	"delivered_count" integer DEFAULT 0 NOT NULL,
	"returned_count" integer DEFAULT 0 NOT NULL,
	"cancelled_count" integer DEFAULT 0 NOT NULL,
	"success_rate_percent" integer DEFAULT 100 NOT NULL,
	"risk_level" text DEFAULT 'LOW' NOT NULL,
	"courier_breakdown_json" text DEFAULT '{}' NOT NULL,
	"crowd_notes_json" text DEFAULT '[]' NOT NULL,
	"reported_by_uid" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "freelance_service_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_number" text NOT NULL,
	"service_id" integer NOT NULL,
	"service_title_bn" text NOT NULL,
	"seller_uid" text NOT NULL,
	"buyer_uid" text NOT NULL,
	"buyer_name" text NOT NULL,
	"buyer_role" text DEFAULT 'reseller' NOT NULL,
	"price_bdt" integer NOT NULL,
	"payment_method" text DEFAULT 'COD_REQUEST' NOT NULL,
	"brief_note" text DEFAULT '' NOT NULL,
	"ledger_entry_id" integer,
	"refund_ledger_entry_id" integer,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"admin_note" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "freelance_service_orders_order_number_unique" UNIQUE("order_number")
);

CREATE TABLE IF NOT EXISTS "freelance_services" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_uid" text NOT NULL,
	"owner_role" text DEFAULT 'reseller' NOT NULL,
	"shop_name" text NOT NULL,
	"category" text DEFAULT 'ডিজাইন' NOT NULL,
	"title_bn" text NOT NULL,
	"description_bn" text NOT NULL,
	"price_bdt" integer NOT NULL,
	"delivery_days" integer DEFAULT 3 NOT NULL,
	"approval_status" text DEFAULT 'PENDING' NOT NULL,
	"rejection_reason" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "guideline_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title_bn" text NOT NULL,
	"category" text DEFAULT 'HOW_TO_SELL' NOT NULL,
	"content_bn" text NOT NULL,
	"video_url" text,
	"display_order" integer DEFAULT 1 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "landing_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_uid" text NOT NULL,
	"store_id" integer NOT NULL,
	"store_slug" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"template_type" text DEFAULT 'HIGH_CONVERSION_FLASH_SALE' NOT NULL,
	"linked_product_id" integer NOT NULL,
	"headline_en" text NOT NULL,
	"headline_bn" text NOT NULL,
	"subheadline_en" text NOT NULL,
	"subheadline_bn" text NOT NULL,
	"offer_badge_en" text DEFAULT 'LIMITED TIME OFFER — FREE DELIVERY AVAILABLE' NOT NULL,
	"offer_badge_bn" text DEFAULT 'সীমিত সময়ের বিশেষ অফার — ক্যাশ অন ডেলিভারি সুবিধা' NOT NULL,
	"bullet_points_json" text DEFAULT '[]' NOT NULL,
	"testimonial_quote_en" text DEFAULT 'Authentic quality and fast doorstep delivery in Dhaka!' NOT NULL,
	"testimonial_quote_bn" text DEFAULT 'অসাধারণ কোয়ালিটি এবং খুব দ্রুত ডেলিভারি পেয়েছি!' NOT NULL,
	"testimonial_author" text DEFAULT 'Verified Buyer, Dhanmondi' NOT NULL,
	"guarantee_text_en" text DEFAULT '100% Quality Checked • 7-Day Easy Replacement • Pay Cash on Delivery' NOT NULL,
	"guarantee_text_bn" text DEFAULT '১০০% কোয়ালিটি গ্যারান্টি • ৭ দিনের রিপ্লেসমেন্ট সুবিধা • পণ্য হাতে পেয়ে মূল্য পরিশোধ' NOT NULL,
	"cta_button_text_en" text DEFAULT 'Confirm Order Now — Cash on Delivery' NOT NULL,
	"cta_button_text_bn" text DEFAULT 'অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি' NOT NULL,
	"promo_price_bdt" integer NOT NULL,
	"compare_at_price_bdt" integer,
	"primary_color" text DEFAULT '#1E1B4B' NOT NULL,
	"accent_color" text DEFAULT '#E11D48' NOT NULL,
	"countdown_hours" integer DEFAULT 12 NOT NULL,
	"video_url" text,
	"video_source" text DEFAULT 'NONE' NOT NULL,
	"features_list_json" text DEFAULT '[]' NOT NULL,
	"status" text DEFAULT 'PUBLISHED' NOT NULL,
	"views_count" integer DEFAULT 142 NOT NULL,
	"orders_count" integer DEFAULT 18 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "landing_pages_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "learning_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"title_bn" text NOT NULL,
	"category" text DEFAULT 'সেলস' NOT NULL,
	"item_type" text DEFAULT 'VIDEO' NOT NULL,
	"description_bn" text NOT NULL,
	"video_url" text,
	"duration_text" text,
	"display_order" integer DEFAULT 1 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "learning_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_uid" text NOT NULL,
	"learning_item_id" integer NOT NULL,
	"watched_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "marketplace_catalog_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"external_product_id" text NOT NULL,
	"brand_id" integer NOT NULL,
	"source_id" integer NOT NULL,
	"title" text NOT NULL,
	"title_bn" text,
	"brand_name" text NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"image_url" text NOT NULL,
	"gallery_json" text DEFAULT '[]' NOT NULL,
	"sku" text NOT NULL,
	"variants_json" text DEFAULT '[]' NOT NULL,
	"wholesale_cost_bdt" integer NOT NULL,
	"suggested_retail_price_bdt" integer NOT NULL,
	"min_reseller_price_bdt" integer NOT NULL,
	"stock_quantity" integer DEFAULT 0 NOT NULL,
	"source_verified" boolean DEFAULT true NOT NULL,
	"eligible_plans_json" text DEFAULT '["plan_starter","plan_pro","plan_vip"]' NOT NULL,
	"publication_status" text DEFAULT 'ACTIVE' NOT NULL,
	"normalized_hash" text NOT NULL,
	"last_synced_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "marketplace_catalog_products_external_product_id_unique" UNIQUE("external_product_id"),
	CONSTRAINT "marketplace_catalog_products_sku_unique" UNIQUE("sku")
);

CREATE TABLE IF NOT EXISTS "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipient_uid" text NOT NULL,
	"title_en" text NOT NULL,
	"title_bn" text NOT NULL,
	"message_en" text NOT NULL,
	"message_bn" text NOT NULL,
	"category" text DEFAULT 'SYSTEM' NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_number" text NOT NULL,
	"store_id" integer NOT NULL,
	"reseller_uid" text NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"customer_email" text,
	"shipping_address" text NOT NULL,
	"city_zone" text DEFAULT 'INSIDE_DHAKA' NOT NULL,
	"postal_code" text,
	"items_snapshot_json" text NOT NULL,
	"subtotal_bdt" integer NOT NULL,
	"shipping_charge_bdt" integer NOT NULL,
	"discount_bdt" integer DEFAULT 0 NOT NULL,
	"total_amount_bdt" integer NOT NULL,
	"total_reseller_profit_bdt" integer NOT NULL,
	"platform_commission_bdt" integer NOT NULL,
	"payment_method" text DEFAULT 'COD' NOT NULL,
	"payment_status" text DEFAULT 'PENDING' NOT NULL,
	"order_status" text DEFAULT 'PLACED' NOT NULL,
	"delivery_status" text DEFAULT 'PENDING_DISPATCH' NOT NULL,
	"refund_amount_bdt" integer DEFAULT 0 NOT NULL,
	"is_test_order" boolean DEFAULT false NOT NULL,
	"fulfillment_records_json" text DEFAULT '[]' NOT NULL,
	"timeline_json" text DEFAULT '[]' NOT NULL,
	"customer_notes" text,
	"customer_uid" text,
	"customer_order_number" text,
	"alt_customer_phone" text,
	"district" text DEFAULT 'Dhaka' NOT NULL,
	"delivery_instructions" text,
	"coupon_code" text,
	"order_type" text DEFAULT 'STOREFRONT' NOT NULL,
	"fulfillment_owner_uid" text,
	"seller_uid" text,
	"thana_area" text,
	"advance_delivery_paid_bdt" integer DEFAULT 0 NOT NULL,
	"idempotency_key" text,
	"courier_partner" text,
	"courier_tracking_id" text,
	"courier_dispatched_at" timestamp,
	"pre_hold_status" text,
	"stock_reserved" boolean DEFAULT false NOT NULL,
	"stock_released_done" boolean DEFAULT false NOT NULL,
	"profit_credited_done" boolean DEFAULT false NOT NULL,
	"profit_reversed_done" boolean DEFAULT false NOT NULL,
	"advance_refunded_done" boolean DEFAULT false NOT NULL,
	"seller_payable_recorded" boolean DEFAULT false NOT NULL,
	"seller_commission_bdt" integer DEFAULT 0 NOT NULL,
	"seller_payable_reversed_done" boolean DEFAULT false NOT NULL,
	"passive_commission_credited_done" boolean DEFAULT false NOT NULL,
	"partial_items_json" text,
	"delivered_at" timestamp,
	"customer_request_json" text DEFAULT '{}' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "orders_order_number_unique" UNIQUE("order_number")
);

CREATE TABLE IF NOT EXISTS "passive_income_commissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"order_number" text NOT NULL,
	"order_owner_uid" text NOT NULL,
	"beneficiary_uid" text NOT NULL,
	"level" integer NOT NULL,
	"order_subtotal_bdt" integer NOT NULL,
	"band_label" text NOT NULL,
	"amount_bdt" integer NOT NULL,
	"status" text DEFAULT 'CREDITED' NOT NULL,
	"ledger_entry_id" integer,
	"reversal_ledger_entry_id" integer,
	"cancel_reason" text,
	"cancelled_by_uid" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "payout_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_uid" text NOT NULL,
	"method" text NOT NULL,
	"account_number" text NOT NULL,
	"account_name" text,
	"bank_name" text,
	"branch_name" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "payverify_settings" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"api_base_url" text DEFAULT 'https://payverify.bd' NOT NULL,
	"store_api_key_encrypted" text,
	"store_api_key_masked" text,
	"webhook_secret_encrypted" text,
	"webhook_secret_masked" text,
	"is_enabled" boolean DEFAULT false NOT NULL,
	"sandbox_mode" boolean DEFAULT false NOT NULL,
	"last_test_at" timestamp,
	"last_test_ok" boolean,
	"last_test_message" text,
	"updated_by_uid" text,
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "plan_payment_webhook_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"purchase_id" integer,
	"invoice_number" text,
	"event_type" text DEFAULT 'PAYMENT_WEBHOOK' NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"reason" text,
	"payload_hash" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "plan_purchases" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_number" text NOT NULL,
	"user_uid" text NOT NULL,
	"user_role" text DEFAULT 'reseller' NOT NULL,
	"plan_id" text NOT NULL,
	"plan_name_en" text NOT NULL,
	"plan_name_bn" text NOT NULL,
	"amount_bdt" integer NOT NULL,
	"duration_days" integer DEFAULT 30 NOT NULL,
	"purchase_type" text DEFAULT 'BUY' NOT NULL,
	"payment_method" text DEFAULT 'PAYVERIFY' NOT NULL,
	"payment_provider" text,
	"payverify_session_id" text,
	"payverify_invoice_id" text,
	"payverify_trx_id" text,
	"checkout_url" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"manual_reason" text,
	"activated_by_uid" text,
	"previous_expires_at" timestamp,
	"new_expires_at" timestamp,
	"paid_at" timestamp,
	"webhook_payload_json" text,
	"receipt_json" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "plan_purchases_invoice_number_unique" UNIQUE("invoice_number")
);

CREATE TABLE IF NOT EXISTS "plans" (
	"id" text PRIMARY KEY NOT NULL,
	"name_en" text NOT NULL,
	"name_bn" text NOT NULL,
	"tagline_en" text NOT NULL,
	"tagline_bn" text NOT NULL,
	"monthly_price_bdt" integer NOT NULL,
	"yearly_price_bdt" integer NOT NULL,
	"max_own_products" integer NOT NULL,
	"max_stores" integer NOT NULL,
	"max_imported_products" integer NOT NULL,
	"allow_custom_domain" boolean DEFAULT false NOT NULL,
	"allow_marketplace_access" boolean DEFAULT true NOT NULL,
	"allow_branding_customization" boolean DEFAULT true NOT NULL,
	"allow_analytics" boolean DEFAULT false NOT NULL,
	"allow_bulk_actions" boolean DEFAULT false NOT NULL,
	"allow_exports" boolean DEFAULT false NOT NULL,
	"allow_api_access" boolean DEFAULT false NOT NULL,
	"allow_ai_advisor" boolean DEFAULT false NOT NULL,
	"commission_rate_percent" integer DEFAULT 5 NOT NULL,
	"grace_period_days" integer DEFAULT 3 NOT NULL,
	"duration_days" integer DEFAULT 30 NOT NULL,
	"features_json" text DEFAULT '[]' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"target_role" text DEFAULT 'ALL' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "policy_pages" (
	"slug" text PRIMARY KEY NOT NULL,
	"title_bn" text NOT NULL,
	"title_en" text NOT NULL,
	"content_bn" text NOT NULL,
	"updated_by_uid" text,
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "product_brands" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_bn" text,
	"logo_url" text,
	"origin" text DEFAULT 'Bangladesh' NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "product_brands_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "product_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_bn" text NOT NULL,
	"level" text DEFAULT 'CATEGORY' NOT NULL,
	"parent_id" integer,
	"grand_parent_id" integer,
	"icon_name" text DEFAULT 'Tag' NOT NULL,
	"description_en" text,
	"description_bn" text,
	"display_order" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "product_categories_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "purchase_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"po_number" text NOT NULL,
	"dealer_id" integer NOT NULL,
	"order_date" timestamp DEFAULT now() NOT NULL,
	"expected_delivery_date" timestamp,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"items_json" text DEFAULT '[]' NOT NULL,
	"subtotal_bdt" integer DEFAULT 0 NOT NULL,
	"discount_bdt" integer DEFAULT 0 NOT NULL,
	"additional_charges_bdt" integer DEFAULT 0 NOT NULL,
	"tax_bdt" integer DEFAULT 0 NOT NULL,
	"grand_total_bdt" integer DEFAULT 0 NOT NULL,
	"paid_amount_bdt" integer DEFAULT 0 NOT NULL,
	"due_amount_bdt" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"invoice_attachment_url" text,
	"created_by" text DEFAULT 'Super Admin' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_orders_po_number_unique" UNIQUE("po_number")
);

CREATE TABLE IF NOT EXISTS "purchase_receivings" (
	"id" serial PRIMARY KEY NOT NULL,
	"receiving_number" text NOT NULL,
	"purchase_order_id" integer NOT NULL,
	"dealer_id" integer NOT NULL,
	"product_id" integer,
	"product_name" text NOT NULL,
	"sku" text,
	"ordered_quantity" integer DEFAULT 0 NOT NULL,
	"previously_received_quantity" integer DEFAULT 0 NOT NULL,
	"newly_received_quantity" integer DEFAULT 0 NOT NULL,
	"damaged_quantity" integer DEFAULT 0 NOT NULL,
	"accepted_quantity" integer DEFAULT 0 NOT NULL,
	"receiving_date" timestamp DEFAULT now() NOT NULL,
	"received_by" text DEFAULT 'Super Admin' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_receivings_receiving_number_unique" UNIQUE("receiving_number")
);

CREATE TABLE IF NOT EXISTS "reseller_home_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"config_key" text DEFAULT 'default' NOT NULL,
	"hero_banners_json" text DEFAULT '[]' NOT NULL,
	"notice_text" text DEFAULT '' NOT NULL,
	"call_center_url" text DEFAULT '' NOT NULL,
	"facebook_url" text DEFAULT '' NOT NULL,
	"youtube_url" text DEFAULT '' NOT NULL,
	"telegram_url" text DEFAULT '' NOT NULL,
	"campaign_banner_title" text DEFAULT '' NOT NULL,
	"campaign_banner_subtitle" text DEFAULT '' NOT NULL,
	"campaign_banner_image_url" text DEFAULT '' NOT NULL,
	"campaign_banner_link_url" text DEFAULT '' NOT NULL,
	"updated_by" text,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "reseller_home_config_config_key_unique" UNIQUE("config_key")
);

CREATE TABLE IF NOT EXISTS "reseller_manual_cart_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"source_product_id" integer NOT NULL,
	"seller_uid" text NOT NULL,
	"selected_variant" text DEFAULT 'Standard' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"selling_price_bdt" integer NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "reseller_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"owner_uid" text NOT NULL,
	"ownership_type" text DEFAULT 'RESELLER_OWNED' NOT NULL,
	"marketplace_product_id" integer,
	"permission_id" integer,
	"original_brand_name" text,
	"title" text NOT NULL,
	"title_bn" text,
	"brand_name" text NOT NULL,
	"category" text NOT NULL,
	"sub_category" text,
	"child_category" text,
	"video_url" text,
	"video_source" text DEFAULT 'NONE' NOT NULL,
	"image_source_type" text DEFAULT 'DIRECT' NOT NULL,
	"description" text NOT NULL,
	"image_url" text NOT NULL,
	"gallery_json" text DEFAULT '[]' NOT NULL,
	"sku" text NOT NULL,
	"variants_json" text DEFAULT '[]' NOT NULL,
	"private_purchase_cost_bdt" integer DEFAULT 0 NOT NULL,
	"selling_price_bdt" integer NOT NULL,
	"compare_at_price_bdt" integer,
	"stock_quantity" integer DEFAULT 0 NOT NULL,
	"shipping_details" text DEFAULT 'Inside Dhaka 2-3 days, Outside Dhaka 3-5 days' NOT NULL,
	"return_policy" text DEFAULT '7-day replacement guarantee' NOT NULL,
	"publication_status" text DEFAULT 'PUBLISHED' NOT NULL,
	"show_on_marketplace" boolean DEFAULT false NOT NULL,
	"resell_enabled" boolean DEFAULT false NOT NULL,
	"reseller_price_bdt" integer,
	"max_selling_price_bdt" integer,
	"marketplace_approval_status" text DEFAULT 'NOT_SUBMITTED' NOT NULL,
	"marketplace_rejection_reason" text,
	"marketplace_submitted_at" timestamp,
	"marketplace_reviewed_at" timestamp,
	"marketplace_reviewed_by" text,
	"seo_title" text,
	"seo_description" text,
	"duplicate_flagged" boolean DEFAULT false NOT NULL,
	"duplicate_reason" text,
	"supplier_id" integer,
	"supplier_name" text,
	"supplier_source_url" text,
	"unlimited_stock" boolean DEFAULT false NOT NULL,
	"stock_movements_json" text DEFAULT '[]' NOT NULL,
	"reviews_json" text DEFAULT '[]' NOT NULL,
	"rating_average" text DEFAULT '4.8' NOT NULL,
	"rating_count" integer DEFAULT 14 NOT NULL,
	"stockout_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "reseller_store_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"reseller_store_id" integer NOT NULL,
	"source_product_id" integer NOT NULL,
	"seller_uid" text NOT NULL,
	"selling_price_bdt" integer NOT NULL,
	"is_visible" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "reselling_permissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"reseller_name" text NOT NULL,
	"reseller_email" text NOT NULL,
	"marketplace_product_id" integer NOT NULL,
	"brand_id" integer NOT NULL,
	"status" text DEFAULT 'REQUEST_PENDING' NOT NULL,
	"request_note" text,
	"admin_review_note" text,
	"reviewed_by_uid" text,
	"reviewed_at" timestamp,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "restock_subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"source_type" text DEFAULT 'PARTNER_RESELL' NOT NULL,
	"product_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "seller_external_connections" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_uid" text NOT NULL,
	"store_id" integer NOT NULL,
	"shop_name" text NOT NULL,
	"shop_url" text NOT NULL,
	"api_key_encrypted" text NOT NULL,
	"api_key_masked" text NOT NULL,
	"status" text DEFAULT 'CONNECTED' NOT NULL,
	"last_test_at" timestamp,
	"last_test_message" text,
	"last_sync_at" timestamp,
	"last_sync_status" text DEFAULT 'IDLE' NOT NULL,
	"last_sync_error" text,
	"product_count" integer DEFAULT 0 NOT NULL,
	"auto_sync_enabled" boolean DEFAULT true NOT NULL,
	"sync_interval_minutes" integer DEFAULT 360 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "seller_follows" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"store_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "seller_product_resell_grants" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_product_id" integer NOT NULL,
	"seller_uid" text NOT NULL,
	"reseller_uid" text NOT NULL,
	"status" text NOT NULL,
	"reseller_price_bdt" integer,
	"max_selling_price_bdt" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "seller_resell_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_product_id" integer NOT NULL,
	"seller_uid" text NOT NULL,
	"reseller_uid" text NOT NULL,
	"reseller_store_id" integer NOT NULL,
	"reseller_store_name" text NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"approval_scope" text,
	"rejection_reason" text,
	"decided_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "service_catalog" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"category_id" integer NOT NULL,
	"category_slug" text NOT NULL,
	"title_en" text NOT NULL,
	"title_bn" text NOT NULL,
	"short_summary_en" text NOT NULL,
	"short_summary_bn" text NOT NULL,
	"description_en" text NOT NULL,
	"description_bn" text NOT NULL,
	"starting_price_bdt" integer NOT NULL,
	"compare_at_price_bdt" integer,
	"delivery_days" integer DEFAULT 3 NOT NULL,
	"revisions_allowed" integer DEFAULT 2 NOT NULL,
	"packages_json" text DEFAULT '[]' NOT NULL,
	"deliverables_json" text DEFAULT '[]' NOT NULL,
	"intake_fields_json" text DEFAULT '[]' NOT NULL,
	"faqs_json" text DEFAULT '[]' NOT NULL,
	"badge_en" text,
	"badge_bn" text,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"total_orders_count" integer DEFAULT 14 NOT NULL,
	"rating_score" text DEFAULT '4.9' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "service_catalog_code_unique" UNIQUE("code")
);

CREATE TABLE IF NOT EXISTS "service_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_bn" text NOT NULL,
	"description_en" text NOT NULL,
	"description_bn" text NOT NULL,
	"icon_name" text DEFAULT 'Megaphone' NOT NULL,
	"badge_text" text DEFAULT 'MARKETING' NOT NULL,
	"display_order" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "service_categories_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "service_order_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"service_order_id" integer NOT NULL,
	"order_number" text NOT NULL,
	"reseller_uid" text NOT NULL,
	"sender_uid" text NOT NULL,
	"sender_name" text NOT NULL,
	"sender_role" text NOT NULL,
	"message" text NOT NULL,
	"attachment_url" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "service_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_number" text NOT NULL,
	"reseller_uid" text NOT NULL,
	"reseller_name" text NOT NULL,
	"reseller_email" text NOT NULL,
	"reseller_phone" text NOT NULL,
	"store_id" integer,
	"store_name" text,
	"service_id" integer NOT NULL,
	"service_code" text NOT NULL,
	"service_title_en" text NOT NULL,
	"service_title_bn" text NOT NULL,
	"category_slug" text NOT NULL,
	"selected_tier" text DEFAULT 'STANDARD' NOT NULL,
	"package_name_en" text NOT NULL,
	"package_name_bn" text NOT NULL,
	"service_fee_bdt" integer NOT NULL,
	"ad_budget_bdt" integer DEFAULT 0 NOT NULL,
	"total_payable_bdt" integer NOT NULL,
	"payment_method" text DEFAULT 'BKASH' NOT NULL,
	"payment_status" text DEFAULT 'PENDING_VERIFICATION' NOT NULL,
	"transaction_id" text,
	"sender_phone" text,
	"order_status" text DEFAULT 'QUEUED' NOT NULL,
	"intake_responses_json" text DEFAULT '{}' NOT NULL,
	"deliverables_report_json" text DEFAULT '[]' NOT NULL,
	"assigned_specialist" text DEFAULT 'Xig Growth & Meta Ads Team' NOT NULL,
	"admin_notes" text,
	"timeline_json" text DEFAULT '[]' NOT NULL,
	"estimated_delivery_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "service_orders_order_number_unique" UNIQUE("order_number")
);

CREATE TABLE IF NOT EXISTS "stores" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_uid" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_bn" text,
	"tagline" text,
	"tagline_bn" text,
	"logo_url" text,
	"cover_url" text,
	"primary_color" text DEFAULT '#1E1B4B' NOT NULL,
	"accent_color" text DEFAULT '#4F46E5' NOT NULL,
	"template_id" text DEFAULT 'fashion_minimal' NOT NULL,
	"homepage_layout" text DEFAULT 'split_hero_grid' NOT NULL,
	"categories_json" text DEFAULT '["Apparel","Accessories","Electronics","Lifestyle"]' NOT NULL,
	"contact_email" text,
	"contact_phone" text,
	"whatsapp_number" text,
	"district" text,
	"store_address" text,
	"store_description" text,
	"slug_edit_count" integer DEFAULT 0 NOT NULL,
	"custom_domain" text,
	"domain_verified" boolean DEFAULT false NOT NULL,
	"delivery_inside_dhaka_bdt" integer DEFAULT 70 NOT NULL,
	"delivery_outside_dhaka_bdt" integer DEFAULT 130 NOT NULL,
	"free_delivery_min_bdt" integer DEFAULT 2500 NOT NULL,
	"cod_enabled" boolean DEFAULT true NOT NULL,
	"bkash_merchant" text,
	"nagad_merchant" text,
	"advance_payment_required" boolean DEFAULT false NOT NULL,
	"advance_amount_bdt" integer DEFAULT 100 NOT NULL,
	"advance_bkash_number" text,
	"advance_nagad_number" text,
	"min_order_value_bdt" integer DEFAULT 0 NOT NULL,
	"auto_confirm_sms" boolean DEFAULT true NOT NULL,
	"order_settings_notes" text,
	"landing_page_config_json" text DEFAULT '{}' NOT NULL,
	"status" text DEFAULT 'PUBLISHED' NOT NULL,
	"public_discovery_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "stores_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "supplier_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer,
	"action" text NOT NULL,
	"performed_by" text DEFAULT 'Super Admin' NOT NULL,
	"details" text NOT NULL,
	"before_state_json" text,
	"after_state_json" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "supplier_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_number" text NOT NULL,
	"supplier_id" integer NOT NULL,
	"supplier_purchase_order_id" integer,
	"payment_id" integer,
	"document_type" text DEFAULT 'INVOICE' NOT NULL,
	"original_file_name" text NOT NULL,
	"file_url" text NOT NULL,
	"file_size" integer DEFAULT 0,
	"uploaded_by" text DEFAULT 'Super Admin' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "supplier_documents_document_number_unique" UNIQUE("document_number")
);

CREATE TABLE IF NOT EXISTS "supplier_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"entry_number" text NOT NULL,
	"supplier_id" integer NOT NULL,
	"transaction_date" timestamp DEFAULT now() NOT NULL,
	"transaction_type" text NOT NULL,
	"description" text NOT NULL,
	"debit_bdt" integer DEFAULT 0 NOT NULL,
	"credit_bdt" integer DEFAULT 0 NOT NULL,
	"running_balance_bdt" integer DEFAULT 0 NOT NULL,
	"reference_document_url" text,
	"reference_id" text,
	"recorded_by" text DEFAULT 'Super Admin' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "supplier_ledger_entry_number_unique" UNIQUE("entry_number")
);

CREATE TABLE IF NOT EXISTS "supplier_payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"payment_number" text NOT NULL,
	"supplier_id" integer NOT NULL,
	"supplier_purchase_order_id" integer,
	"payment_date" timestamp DEFAULT now() NOT NULL,
	"payment_amount_bdt" integer NOT NULL,
	"payment_method" text DEFAULT 'BANK_TRANSFER' NOT NULL,
	"transaction_reference" text,
	"payment_receipt_url" text,
	"payment_notes" text,
	"recorded_by" text DEFAULT 'Super Admin' NOT NULL,
	"payment_status" text DEFAULT 'COMPLETED' NOT NULL,
	"reversal_reason" text,
	"reversed_at" timestamp,
	"reversed_by" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "supplier_payments_payment_number_unique" UNIQUE("payment_number")
);

CREATE TABLE IF NOT EXISTS "supplier_purchase_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"po_number" text NOT NULL,
	"supplier_id" integer NOT NULL,
	"order_date" timestamp DEFAULT now() NOT NULL,
	"expected_delivery_date" timestamp,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"items_json" text DEFAULT '[]' NOT NULL,
	"subtotal_bdt" integer DEFAULT 0 NOT NULL,
	"discount_bdt" integer DEFAULT 0 NOT NULL,
	"additional_charges_bdt" integer DEFAULT 0 NOT NULL,
	"tax_bdt" integer DEFAULT 0 NOT NULL,
	"grand_total_bdt" integer DEFAULT 0 NOT NULL,
	"paid_amount_bdt" integer DEFAULT 0 NOT NULL,
	"due_amount_bdt" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"invoice_attachment_url" text,
	"created_by" text DEFAULT 'Super Admin' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "supplier_purchase_orders_po_number_unique" UNIQUE("po_number")
);

CREATE TABLE IF NOT EXISTS "supplier_purchase_receivings" (
	"id" serial PRIMARY KEY NOT NULL,
	"receiving_number" text NOT NULL,
	"supplier_purchase_order_id" integer NOT NULL,
	"supplier_id" integer NOT NULL,
	"product_id" integer,
	"product_name" text NOT NULL,
	"sku" text,
	"ordered_quantity" integer DEFAULT 0 NOT NULL,
	"previously_received_quantity" integer DEFAULT 0 NOT NULL,
	"newly_received_quantity" integer DEFAULT 0 NOT NULL,
	"damaged_quantity" integer DEFAULT 0 NOT NULL,
	"accepted_quantity" integer DEFAULT 0 NOT NULL,
	"receiving_date" timestamp DEFAULT now() NOT NULL,
	"received_by" text DEFAULT 'Super Admin' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "supplier_purchase_receivings_receiving_number_unique" UNIQUE("receiving_number")
);

CREATE TABLE IF NOT EXISTS "supplier_returns" (
	"id" serial PRIMARY KEY NOT NULL,
	"return_number" text NOT NULL,
	"supplier_id" integer NOT NULL,
	"supplier_purchase_order_id" integer,
	"product_id" integer,
	"product_name" text NOT NULL,
	"sku" text,
	"quantity" integer DEFAULT 1 NOT NULL,
	"return_reason" text NOT NULL,
	"defect_description" text,
	"supporting_document_url" text,
	"requested_refund_bdt" integer DEFAULT 0 NOT NULL,
	"return_status" text DEFAULT 'REQUESTED' NOT NULL,
	"approved_adjustment_bdt" integer DEFAULT 0 NOT NULL,
	"resolution_notes" text,
	"approved_by" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "supplier_returns_return_number_unique" UNIQUE("return_number")
);

CREATE TABLE IF NOT EXISTS "suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text DEFAULT 'PLATFORM_ADMIN' NOT NULL,
	"supplier_code" text,
	"name" text NOT NULL,
	"contact_person" text,
	"phone" text NOT NULL,
	"alt_phone" text,
	"whatsapp" text,
	"email" text,
	"facebook_page_url" text,
	"website_url" text,
	"address" text,
	"city_hub" text DEFAULT 'Dhaka' NOT NULL,
	"supplier_type" text DEFAULT 'MANUFACTURER' NOT NULL,
	"category" text DEFAULT 'GENERAL' NOT NULL,
	"payment_terms" text DEFAULT 'NET_30' NOT NULL,
	"min_order_quantity" integer DEFAULT 1 NOT NULL,
	"expected_delivery_days" integer DEFAULT 7 NOT NULL,
	"opening_balance_bdt" integer DEFAULT 0 NOT NULL,
	"rating" text DEFAULT '5.0' NOT NULL,
	"notes" text,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"last_transaction_date" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "support_ticket_replies" (
	"id" serial PRIMARY KEY NOT NULL,
	"ticket_id" integer NOT NULL,
	"sender_uid" text NOT NULL,
	"sender_name" text NOT NULL,
	"sender_role" text DEFAULT 'USER' NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "tenant_domains" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"owner_uid" text NOT NULL,
	"domain" text NOT NULL,
	"normalized_domain" text NOT NULL,
	"domain_type" text DEFAULT 'root' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"verification_status" text DEFAULT 'pending' NOT NULL,
	"verification_token" text NOT NULL,
	"verification_method" text DEFAULT 'txt' NOT NULL,
	"dns_status" text DEFAULT 'pending' NOT NULL,
	"ssl_status" text DEFAULT 'pending' NOT NULL,
	"routing_status" text DEFAULT 'inactive' NOT NULL,
	"error_message" text,
	"verified_at" timestamp,
	"ssl_issued_at" timestamp,
	"last_checked_at" timestamp,
	"history_json" text DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "tenant_domains_normalized_domain_unique" UNIQUE("normalized_domain")
);

CREATE TABLE IF NOT EXISTS "tenant_theme_assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"reseller_uid" text NOT NULL,
	"active_theme_id" text NOT NULL,
	"active_version" text DEFAULT '1.0.0' NOT NULL,
	"customizations_json" text DEFAULT '{}' NOT NULL,
	"custom_css" text,
	"applied_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "tenant_theme_assignments_store_id_unique" UNIQUE("store_id")
);

CREATE TABLE IF NOT EXISTS "theme_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"theme_id" text NOT NULL,
	"theme_name" text NOT NULL,
	"action" text NOT NULL,
	"actor_uid" text NOT NULL,
	"actor_email" text NOT NULL,
	"actor_role" text NOT NULL,
	"details" text NOT NULL,
	"snapshot_before_json" text,
	"snapshot_after_json" text,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "theme_masters" (
	"id" serial PRIMARY KEY NOT NULL,
	"theme_id" text NOT NULL,
	"name" text NOT NULL,
	"name_bn" text,
	"description" text NOT NULL,
	"description_bn" text,
	"cover_image_url" text,
	"category" text DEFAULT 'FASHION' NOT NULL,
	"layout_type" text DEFAULT 'MODERN' NOT NULL,
	"status" text DEFAULT 'PUBLISHED' NOT NULL,
	"availability" text DEFAULT 'ALL_RESELLERS' NOT NULL,
	"allowed_plans_json" text DEFAULT '["plan_free","plan_starter","plan_pro","plan_vip"]' NOT NULL,
	"allowed_resellers_json" text DEFAULT '[]' NOT NULL,
	"current_version" text DEFAULT '1.0.0' NOT NULL,
	"design_tokens_json" text DEFAULT '{}' NOT NULL,
	"header_config_json" text DEFAULT '{}' NOT NULL,
	"homepage_sections_json" text DEFAULT '[]' NOT NULL,
	"product_card_config_json" text DEFAULT '{}' NOT NULL,
	"page_templates_json" text DEFAULT '{}' NOT NULL,
	"footer_config_json" text DEFAULT '{}' NOT NULL,
	"custom_css" text,
	"created_by" text DEFAULT 'Super Admin' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "theme_masters_theme_id_unique" UNIQUE("theme_id")
);

CREATE TABLE IF NOT EXISTS "theme_permissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"theme_id" text NOT NULL,
	"plan_id" text,
	"allow_logo_edit" boolean DEFAULT true NOT NULL,
	"allow_store_name_edit" boolean DEFAULT true NOT NULL,
	"allow_brand_colors_edit" boolean DEFAULT true NOT NULL,
	"allow_typography_edit" boolean DEFAULT false NOT NULL,
	"allow_homepage_sections_edit" boolean DEFAULT true NOT NULL,
	"allow_section_reorder" boolean DEFAULT false NOT NULL,
	"allow_product_card_style_edit" boolean DEFAULT false NOT NULL,
	"allow_header_layout_edit" boolean DEFAULT false NOT NULL,
	"allow_footer_layout_edit" boolean DEFAULT false NOT NULL,
	"allow_custom_css" boolean DEFAULT false NOT NULL,
	"allow_advanced_code" boolean DEFAULT false NOT NULL,
	"preset_tier" text DEFAULT 'STANDARD' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "theme_versions" (
	"id" serial PRIMARY KEY NOT NULL,
	"theme_master_id" integer NOT NULL,
	"theme_id" text NOT NULL,
	"version_number" text NOT NULL,
	"change_summary" text NOT NULL,
	"config_snapshot_json" text NOT NULL,
	"custom_css_snapshot" text,
	"edited_by_uid" text NOT NULL,
	"edited_by_email" text NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"uid" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"full_name" text NOT NULL,
	"phone" text,
	"phone_verified" boolean DEFAULT false NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"role" text DEFAULT 'customer' NOT NULL,
	"account_status" text DEFAULT 'PENDING' NOT NULL,
	"plan_id" text DEFAULT 'plan_free' NOT NULL,
	"business_name" text,
	"nid_number" text,
	"address" text,
	"wallet_balance_bdt" integer DEFAULT 0 NOT NULL,
	"pending_settlement_bdt" integer DEFAULT 0 NOT NULL,
	"custom_permissions_json" text DEFAULT '[]' NOT NULL,
	"internal_notes" text,
	"plan_expires_at" timestamp,
	"plan_grace_ends_at" timestamp,
	"plan_last_reminder_days" integer,
	"plan_downgraded_at" timestamp,
	"addresses_json" text DEFAULT '[]' NOT NULL,
	"wishlist_json" text DEFAULT '[]' NOT NULL,
	"cart_json" text DEFAULT '[]' NOT NULL,
	"district" text,
	"seller_application_status" text,
	"seller_application_date" timestamp,
	"seller_store_name" text,
	"seller_district" text,
	"seller_address" text,
	"seller_mobile" text,
	"reseller_application_status" text,
	"reseller_application_date" timestamp,
	"reseller_store_name" text,
	"reseller_district" text,
	"reseller_address" text,
	"reseller_mobile" text,
	"referral_code" text,
	"referral_code_issued_at" timestamp,
	"referred_by_uid" text,
	"referral_code_used" text,
	"referred_at" timestamp,
	"signup_device_id" text,
	"signup_ip_hash" text,
	"passive_fraud_note" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_uid_unique" UNIQUE("uid"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE TABLE IF NOT EXISTS "utility_transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"tx_number" text NOT NULL,
	"user_uid" text NOT NULL,
	"user_role" text DEFAULT 'reseller' NOT NULL,
	"tx_type" text NOT NULL,
	"provider_or_operator" text NOT NULL,
	"sub_type" text NOT NULL,
	"account_or_mobile" text NOT NULL,
	"amount_bdt" integer NOT NULL,
	"commission_rate_pct" text DEFAULT '0' NOT NULL,
	"commission_bdt" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"external_ref" text,
	"note" text,
	"debit_ledger_entry_id" integer,
	"refund_ledger_entry_id" integer,
	"commission_ledger_entry_id" integer,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "utility_transactions_tx_number_unique" UNIQUE("tx_number")
);

CREATE TABLE IF NOT EXISTS "wallet_topup_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_uid" text NOT NULL,
	"user_role" text DEFAULT 'reseller' NOT NULL,
	"amount_bdt" integer NOT NULL,
	"method" text NOT NULL,
	"sender_number" text NOT NULL,
	"trx_id" text NOT NULL,
	"idempotency_key" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"rejection_reason" text,
	"ledger_entry_id" integer,
	"reviewed_by_uid" text,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "wishlist_activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"reseller_uid" text NOT NULL,
	"product_id" integer NOT NULL,
	"product_title" text NOT NULL,
	"product_image" text,
	"selected_variant" text DEFAULT 'Standard' NOT NULL,
	"unit_price_bdt" integer NOT NULL,
	"session_id" text NOT NULL,
	"customer_name" text,
	"customer_phone" text,
	"action_type" text DEFAULT 'ADD_TO_WISHLIST' NOT NULL,
	"created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "withdrawals" (
	"id" serial PRIMARY KEY NOT NULL,
	"reseller_uid" text NOT NULL,
	"reseller_name" text NOT NULL,
	"amount_bdt" integer NOT NULL,
	"payout_method" text NOT NULL,
	"account_details" text NOT NULL,
	"payout_account_id" integer,
	"masked_account" text,
	"account_snapshot_json" text,
	"trx_id" text,
	"rejection_reason" text,
	"idempotency_key" text,
	"ledger_entry_id" integer,
	"refund_ledger_entry_id" integer,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"admin_note" text,
	"processed_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "zavora_api_keys" (
	"id" serial PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"shop_name" text NOT NULL,
	"owner_uid" text,
	"key_prefix" text NOT NULL,
	"key_hash" text NOT NULL,
	"key_masked" text NOT NULL,
	"rate_limit_per_minute" integer DEFAULT 60 NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"last_used_at" timestamp,
	"created_by_uid" text NOT NULL,
	"revoked_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "zavora_api_keys_key_hash_unique" UNIQUE("key_hash")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ext_order_pushes_conn_ord_uidx" ON "external_order_pushes" USING btree ("connection_id","order_id");
CREATE UNIQUE INDEX IF NOT EXISTS "ext_prod_links_conn_ext_uidx" ON "external_product_links" USING btree ("connection_id","external_product_id");
CREATE UNIQUE INDEX IF NOT EXISTS "learning_progress_user_item_uidx" ON "learning_progress" USING btree ("user_uid","learning_item_id");
CREATE UNIQUE INDEX IF NOT EXISTS "passive_comm_order_beneficiary_uidx" ON "passive_income_commissions" USING btree ("order_id","beneficiary_uid");
