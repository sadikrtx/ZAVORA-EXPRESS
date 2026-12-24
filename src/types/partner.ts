export type PartnerSubTabKey =
  | 'partnersOverview'
  | 'partnersAll'
  | 'partnersAdd'
  | 'partnersProducts'
  | 'partnersOrders'
  | 'partnersFulfillment'
  | 'partnersSettlements'
  | 'partnersReturns'
  | 'partnersDocuments'
  | 'partnersNotes'
  | 'partnersReports';

export type PartnerCategoryType =
  | 'Facebook Seller'
  | 'TikTok Seller'
  | 'WhatsApp Seller'
  | 'Telegram Seller'
  | 'Website-Based Seller'
  | 'Wholesaler'
  | 'Manufacturer'
  | 'Importer'
  | 'Individual Product Owner'
  | 'Other';

export type PartnerRelationshipType =
  | 'Dropshipping / Direct Fulfillment'
  | 'Product Supply Only'
  | 'Order Forwarding'
  | 'Wholesale Supply'
  | 'Mixed Arrangement'
  | 'Other';

export type PartnerStatusType =
  | 'Active'
  | 'Inactive'
  | 'Pending Verification'
  | 'Archived'
  | 'Draft';

export type PartnerVerificationStatus =
  | 'Verified'
  | 'Pending Verification'
  | 'Unverified';

export type SocialPlatformType =
  | 'Facebook Profile'
  | 'Facebook Page'
  | 'TikTok'
  | 'Instagram'
  | 'WhatsApp Business'
  | 'WhatsApp Group/Channel'
  | 'Telegram'
  | 'Telegram Channel/Group'
  | 'YouTube'
  | 'Website'
  | 'Other';

export interface PartnerSocialLink {
  id: string;
  platform: SocialPlatformType;
  accountName: string;
  url: string;
  isPrimary?: boolean;
}

export interface PartnerFulfillmentResponsibilities {
  confirmsIncomingOrders: boolean;
  maintainsProductStock: boolean;
  packsProducts: boolean;
  arrangesCourierPickup: boolean;
  providesCourierTrackingNumber: boolean;
  deliversOrdersDirectlyToCustomers: boolean;
  handlesCodOrders: boolean;
  collectsCodMoney: boolean;
  settlesCodCollectionsWithKenax: boolean;
  handlesReturns: boolean;
  handlesReplacementRequests: boolean;
  providesWarrantySupport: boolean;
  providesCustomerSupport: boolean;
  sendsProductPhotosAndUpdatedPrices: boolean;
  preferredCourierService: string;
  alternativeCourierService: string;
  fulfillmentContact: string;
  orderSubmissionMethod: string;
  typicalDispatchTime: string;
  orderCutOffTime: string;
  fulfillmentInstructions: string;
}

export interface PartnerCommercialTerms {
  agreedPurchaseCostBdt: number;
  commissionOrMarginArrangement: string;
  packingFeeBdt: number;
  shippingFeeBdt: number;
  codHandlingFeeBdt: number;
  paymentMethod: string;
  paymentFrequency: string;
  settlementTerms: string;
  creditTerms: string;
  returnRefundResponsibility: string;
  cancellationFeeRules: string;
  agreementStartDate: string;
  agreementEndDate: string;
  internalCommercialNotes: string;
}

export interface PartnerProductArrangement {
  relationshipType: PartnerRelationshipType;
  productCategoriesSupplied: string;
  productSourcingMethod: string;
  productCatalogLink: string;
  productPhotoSource: string;
  productInformationSource: string;
  partnerProductCodeSku: string;
  defaultProductCostBdt: number;
  defaultResellingPriceBdt: number;
  defaultHandlingPackingChargeBdt: number;
  defaultShippingChargeBdt: number;
  estimatedProcessingTime: string;
  minimumOrderQuantity: number;
  stockAvailabilityMethod: string;
  typicalDeliveryTime: string;
  returnPolicy: string;
  warrantyPolicy: string;
  productQualityNotes: string;
}

export interface PartnerRecord {
  id: string;
  partnerId: string; // e.g., PTN-1001
  resellerId: string;
  businessName: string;
  contactPersonName: string;
  businessType: string;
  partnerCategory: PartnerCategoryType;
  primaryMobile: string;
  alternativeMobile: string;
  whatsappNumber: string;
  email: string;
  businessAddress: string;
  district: string;
  upazilaArea: string;
  postalCode: string;
  businessDescription: string;
  status: PartnerStatusType;
  verificationStatus: PartnerVerificationStatus;
  dateAdded: string;
  lastActivityAt: string;

  // Social Presence Quick Fields & Structured Array
  facebookProfileUrl: string;
  facebookPageName: string;
  facebookPageUrl: string;
  additionalFacebookPageUrls: string;
  tiktokUsername: string;
  tiktokProfileUrl: string;
  instagramUsername: string;
  instagramProfileUrl: string;
  whatsappBusinessNumber: string;
  whatsappGroupChannelLink: string;
  telegramUsername: string;
  telegramChannelGroupLink: string;
  youtubeChannelUrl: string;
  businessWebsiteUrl: string;
  otherSocialPlatform: string;
  otherProfilePageUrl: string;
  socialLinks: PartnerSocialLink[];

  // Operational Sections
  productArrangement: PartnerProductArrangement;
  fulfillmentResponsibilities: PartnerFulfillmentResponsibilities;
  commercialTerms: PartnerCommercialTerms;
}

export interface PartnerProductRecord {
  id: string;
  resellerId: string;
  partnerId: string;
  partnerBusinessName: string;
  partnerSku: string;
  marketplaceSku: string;
  title: string;
  category: string;
  partnerCostBdt: number;
  resellingPriceBdt: number;
  packingFeeBdt: number;
  shippingFeeBdt: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Made to Order';
  stockQuantity: number;
  photoSourceUrl: string;
  catalogUrl: string;
  returnPolicyOverride?: string;
  warrantyOverride?: string;
  status: 'Active' | 'Inactive';
  notes: string;
  createdAt: string;
}

export type PartnerOrderStatus =
  | 'Awaiting Acceptance'
  | 'Being Prepared'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Failed'
  | 'Returned'
  | 'Cancelled';

export interface PartnerOrderRecord {
  id: string;
  partnerOrderNumber: string;
  storeOrderNumber: string;
  resellerId: string;
  partnerId: string;
  partnerBusinessName: string;
  partnerProductId: string;
  productTitle: string;
  partnerSku: string;
  quantity: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerDistrict: string;
  unitPartnerCostBdt: number;
  unitSellingPriceBdt: number;
  packingChargeBdt: number;
  shippingChargeBdt: number;
  codHandlingFeeBdt: number;
  totalCustomerCollectableBdt: number;
  totalPartnerPayableBdt: number;
  netResellerProfitBdt: number;
  codCollectedBy: 'ZAVORA / Reseller' | 'Partner Direct';
  orderStatus: PartnerOrderStatus;
  courierName: string;
  trackingNumber: string;
  submissionMethod: string;
  sentToPartnerAt: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  fulfillmentNotes: string;
}

export interface PartnerSettlementRecord {
  id: string;
  settlementCode: string;
  resellerId: string;
  partnerId: string;
  partnerBusinessName: string;
  transactionType:
    | 'Payment to Partner'
    | 'COD Remittance from Partner'
    | 'Return Adjustment'
    | 'Packing/Shipping Fee Adjustment';
  amountBdt: number;
  paymentMethod: string;
  referenceNumber: string;
  linkedOrderNumbers: string;
  status: 'Completed' | 'Pending' | 'Partial';
  date: string;
  recordedBy: string;
  notes: string;
}

export interface PartnerReturnComplaintRecord {
  id: string;
  caseNumber: string;
  resellerId: string;
  partnerId: string;
  partnerBusinessName: string;
  partnerOrderNumber: string;
  productTitle: string;
  issueType:
    | 'Product Return'
    | 'Replacement Request'
    | 'Damaged / Defective Item'
    | 'Wrong Product Sent'
    | 'Delayed Dispatch'
    | 'Customer Complaint';
  costResponsibility: 'Partner' | 'ZAVORA / Reseller' | 'Customer' | 'Shared';
  financialImpactBdt: number;
  status: 'Open' | 'Under Review' | 'Replacement Sent' | 'Resolved' | 'Closed';
  reportedDate: string;
  resolutionNotes: string;
}

export interface PartnerDocumentRecord {
  id: string;
  resellerId: string;
  partnerId: string;
  partnerBusinessName: string;
  title: string;
  documentType:
    | 'Business Document'
    | 'Trade License'
    | 'Agreement / Contract'
    | 'Product Catalog'
    | 'Price List'
    | 'Return Policy Document'
    | 'Payment Instructions'
    | 'Other';
  fileName: string;
  fileSizeLabel: string;
  fileDataUrl?: string;
  externalPrivateReference?: string;
  uploadDate: string;
  uploadedBy: string;
  expiryDate?: string;
  notes: string;
}

export interface PartnerNoteActivityRecord {
  id: string;
  resellerId: string;
  partnerId: string;
  partnerBusinessName: string;
  entryKind: 'MANUAL_NOTE' | 'SYSTEM_ACTIVITY';
  category:
    | 'Discussion Summary'
    | 'Agreed Terms'
    | 'Product Quality Feedback'
    | 'Delivery Performance'
    | 'Payment Discussion'
    | 'Complaint'
    | 'Internal Remark'
    | 'System Audit';
  summary: string;
  agreedTerms?: string;
  followUpDate?: string;
  createdBy: string;
  createdAt: string;
}

export const PARTNER_CATEGORIES: PartnerCategoryType[] = [
  'Facebook Seller',
  'TikTok Seller',
  'WhatsApp Seller',
  'Telegram Seller',
  'Website-Based Seller',
  'Wholesaler',
  'Manufacturer',
  'Importer',
  'Individual Product Owner',
  'Other',
];

export const PARTNER_RELATIONSHIP_TYPES: PartnerRelationshipType[] = [
  'Dropshipping / Direct Fulfillment',
  'Product Supply Only',
  'Order Forwarding',
  'Wholesale Supply',
  'Mixed Arrangement',
  'Other',
];

export const BANGLADESH_DISTRICTS: string[] = [
  'Dhaka',
  'Chattogram',
  'Gazipur',
  'Narayanganj',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Cumilla',
  'Rangpur',
  'Mymensingh',
  'Barishal',
  'Bogura',
  'Jashore',
  'Cox\'s Bazar',
  'Narsingdi',
  'Tangail',
  'Feni',
  'Noakhali',
  'Brahmanbaria',
  'Dinajpur',
  'Kushtia',
  'Faridpur',
  'Pabna',
  'Sirajganj',
  'Other',
];

export function createEmptyPartnerDraft(resellerId: string, seqNum: number): PartnerRecord {
  const today = new Date().toISOString().slice(0, 10);
  const generatedId = `PTN-${String(1000 + seqNum)}`;
  return {
    id: `partner_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    partnerId: generatedId,
    resellerId,
    businessName: '',
    contactPersonName: '',
    businessType: 'Proprietorship',
    partnerCategory: 'Facebook Seller',
    primaryMobile: '',
    alternativeMobile: '',
    whatsappNumber: '',
    email: '',
    businessAddress: '',
    district: 'Dhaka',
    upazilaArea: '',
    postalCode: '',
    businessDescription: '',
    status: 'Active',
    verificationStatus: 'Pending Verification',
    dateAdded: today,
    lastActivityAt: new Date().toISOString(),

    facebookProfileUrl: '',
    facebookPageName: '',
    facebookPageUrl: '',
    additionalFacebookPageUrls: '',
    tiktokUsername: '',
    tiktokProfileUrl: '',
    instagramUsername: '',
    instagramProfileUrl: '',
    whatsappBusinessNumber: '',
    whatsappGroupChannelLink: '',
    telegramUsername: '',
    telegramChannelGroupLink: '',
    youtubeChannelUrl: '',
    businessWebsiteUrl: '',
    otherSocialPlatform: '',
    otherProfilePageUrl: '',
    socialLinks: [],

    productArrangement: {
      relationshipType: 'Dropshipping / Direct Fulfillment',
      productCategoriesSupplied: '',
      productSourcingMethod: 'Partner Direct Stock',
      productCatalogLink: '',
      productPhotoSource: 'Google Drive / Facebook Page Album',
      productInformationSource: 'WhatsApp / Catalog Sheet',
      partnerProductCodeSku: '',
      defaultProductCostBdt: 0,
      defaultResellingPriceBdt: 0,
      defaultHandlingPackingChargeBdt: 0,
      defaultShippingChargeBdt: 70,
      estimatedProcessingTime: '24 Hours',
      minimumOrderQuantity: 1,
      stockAvailabilityMethod: 'Daily WhatsApp / Sheet Update',
      typicalDeliveryTime: '2-3 Days (Inside Dhaka), 3-5 Days (Outside Dhaka)',
      returnPolicy: '7 Days Replacement on Manufacturing Defect',
      warrantyPolicy: 'No Warranty / Category Specific',
      productQualityNotes: '',
    },

    fulfillmentResponsibilities: {
      confirmsIncomingOrders: true,
      maintainsProductStock: true,
      packsProducts: true,
      arrangesCourierPickup: true,
      providesCourierTrackingNumber: true,
      deliversOrdersDirectlyToCustomers: true,
      handlesCodOrders: true,
      collectsCodMoney: false,
      settlesCodCollectionsWithKenax: false,
      handlesReturns: true,
      handlesReplacementRequests: true,
      providesWarrantySupport: false,
      providesCustomerSupport: false,
      sendsProductPhotosAndUpdatedPrices: true,
      preferredCourierService: 'Steadfast Courier',
      alternativeCourierService: 'Pathao Courier',
      fulfillmentContact: '',
      orderSubmissionMethod: 'Manual WhatsApp / Phone',
      typicalDispatchTime: 'Same Day if ordered before Cut-off',
      orderCutOffTime: '04:00 PM',
      fulfillmentInstructions: '',
    },

    commercialTerms: {
      agreedPurchaseCostBdt: 0,
      commissionOrMarginArrangement: 'Fixed Wholesale Transfer Cost',
      packingFeeBdt: 0,
      shippingFeeBdt: 70,
      codHandlingFeeBdt: 0,
      paymentMethod: 'bKash',
      paymentFrequency: 'Weekly',
      settlementTerms: 'Settle delivered orders every Thursday via bKash/Bank',
      creditTerms: '7 Days Rolling Credit on Delivered Orders',
      returnRefundResponsibility: 'Partner bears return charge for wrong/defective item',
      cancellationFeeRules: 'No cancellation fee before courier dispatch',
      agreementStartDate: today,
      agreementEndDate: '',
      internalCommercialNotes: '',
    },
  };
}
