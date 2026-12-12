export type LossDamageSubTabKey =
  | 'lossDamageOverview'
  | 'lossDamageAll'
  | 'lossDamageReportLoss'
  | 'lossDamageReportDamage'
  | 'lossDamagePendingApproval'
  | 'lossDamageInvestigation'
  | 'lossDamageStockAdjustments'
  | 'lossDamageCompensation'
  | 'lossDamageReports'
  | 'lossDamageAudit'
  | 'lossDamageSettings';

export type IncidentType = 'Loss' | 'Damage';

export type IncidentStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Investigation Required'
  | 'Awaiting Evidence'
  | 'Awaiting Approval'
  | 'Approved'
  | 'Rejected'
  | 'Stock Adjustment Pending'
  | 'Stock Adjusted'
  | 'Recovery in Progress'
  | 'Partially Recovered'
  | 'Resolved'
  | 'Closed';

export type IncidentPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type StockOwnershipType =
  | 'Own Stock'
  | 'Supplier Stock'
  | 'Dealer Stock'
  | 'Partner Stock'
  | 'Marketplace Stock';

export type LossCategory =
  | 'Missing Inventory'
  | 'Lost During Picking'
  | 'Lost During Packing'
  | 'Lost During Shipment'
  | 'Lost by Courier'
  | 'Lost During Return Handling'
  | 'Stock Count Discrepancy'
  | 'Unaccounted-for Stock'
  | 'Suspected Theft'
  | 'Supplier Short Delivery'
  | 'Other';

export type DamageCategory =
  | 'Broken'
  | 'Cracked'
  | 'Scratched'
  | 'Torn'
  | 'Bent or Deformed'
  | 'Water Damage'
  | 'Burn or Heat Damage'
  | 'Electrical or Mechanical Failure'
  | 'Missing Parts'
  | 'Packaging Damage'
  | 'Expired Product'
  | 'Contaminated Product'
  | 'Defective Product'
  | 'Incorrect or Damaged Shipment'
  | 'Other';

export type DamageSeverity = 'Minor' | 'Moderate' | 'Major' | 'Critical';

export type DamageStage =
  | 'During Receiving'
  | 'During Storage'
  | 'During Picking'
  | 'During Packing'
  | 'Before Dispatch'
  | 'During Courier Transit'
  | 'During Delivery'
  | 'During Customer Return'
  | 'During Inspection'
  | 'Other';

export type ResponsiblePartyType =
  | 'Internal Handling'
  | 'Warehouse or Storage'
  | 'Packing Team'
  | 'Courier Company'
  | 'Supplier'
  | 'Dealer'
  | 'Dropshipping Partner'
  | 'Customer Return'
  | 'Unknown'
  | 'Other';

export type StockStateType =
  | 'Sellable'
  | 'Reserved'
  | 'Damaged'
  | 'Quarantined'
  | 'Returned'
  | 'Written Off';

export type DamageDispositionOutcome =
  | 'Move to Damaged Inventory'
  | 'Move to Quarantine'
  | 'Mark as Unsellable'
  | 'Send for Repair'
  | 'Return to Supplier or Dealer'
  | 'Retain as Salvageable Stock'
  | 'Write Off After Approval';

export type EvidenceAttachmentType =
  | 'Product Photos'
  | 'Packaging Photos'
  | 'Damaged Parts Photos'
  | 'Before-and-After Photos'
  | 'Stock Count Evidence'
  | 'Courier Proof'
  | 'Supplier, Dealer, or Partner Correspondence'
  | 'Inspection Reports'
  | 'Other Supporting Documents';

export interface IncidentEvidenceAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  attachmentType: EvidenceAttachmentType;
  uploadTimestamp: string;
  uploadedBy: string;
  uploadedByRole: StaffRoleType;
  relatedIncidentId: string;
  notes?: string;
}

export type ExternalClaimPartyType =
  | 'Supplier'
  | 'Dealer'
  | 'Dropshipping Partner'
  | 'Courier Company';

export type ExternalClaimStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Accepted'
  | 'Rejected'
  | 'Partially Settled'
  | 'Settled'
  | 'Closed';

export type CompensationType =
  | 'Cash Refund'
  | 'Credit Note'
  | 'Replacement Units'
  | 'Repair Coverage'
  | 'Invoice Deduction'
  | 'Insurance Payout'
  | 'None';

export interface ExternalCompensationClaim {
  id: string;
  claimNumber: string;
  incidentId: string;
  incidentNumber: string;
  productId: string;
  productName: string;
  partyType: ExternalClaimPartyType;
  partyId: string;
  partyName: string;
  claimAmountBdt: number;
  compensationType: CompensationType;
  evidenceSummary: string;
  submissionDate: string;
  responseDate: string;
  claimStatus: ExternalClaimStatus;
  agreedCompensationBdt: number;
  actualCompensationReceivedBdt: number;
  replacementUnitsReceived: number;
  settlementReference: string;
  notes: string;
  createdBy: string;
  updatedAt: string;
}

export interface StockAdjustmentRecord {
  id: string;
  adjustmentNumber: string;
  incidentId: string;
  incidentNumber: string;
  incidentType: IncidentType;
  productId: string;
  productName: string;
  sku: string;
  variant: string;
  warehouseLocation: string;
  quantityAdjusted: number;
  unitOfMeasurement: string;
  previousSellableStock: number;
  newSellableStock: number;
  fromStockState: StockStateType;
  toStockState: StockStateType;
  dispositionOutcome?: DamageDispositionOutcome;
  reason: string;
  approvedBy: string;
  postedBy: string;
  timestamp: string;
  isReversed: boolean;
  reversalReference?: string;
  reversedBy?: string;
  reversedAt?: string;
}

export type AuditActionType =
  | 'Incident Created'
  | 'Incident Edited'
  | 'Evidence Added'
  | 'Review Started'
  | 'Additional Information Requested'
  | 'Approval Granted'
  | 'Approval Rejected'
  | 'Stock Adjustment Posted'
  | 'Recovery Claim Submitted'
  | 'Compensation Received'
  | 'Incident Reopened'
  | 'Incident Resolved'
  | 'Incident Closed';

export type StaffRoleType = 'Admin' | 'Manager' | 'Moderator' | 'Staff';

export interface LossDamageAuditEntry {
  id: string;
  incidentId: string;
  incidentNumber: string;
  actionType: AuditActionType;
  previousStatus?: IncidentStatus;
  newStatus?: IncidentStatus;
  actorId: string;
  actorName: string;
  actorRole: StaffRoleType;
  timestamp: string;
  summary: string;
  details?: string;
}

export interface LossDamageIncident {
  id: string;
  incidentNumber: string; // e.g., INC-2026-1001
  resellerId: string;
  sellerName: string;

  // A. Incident Identification
  incidentType: IncidentType;
  incidentDate: string;
  discoveryDate: string;
  reportSubmissionDate: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  reportedBy: string;
  reportedByUserId: string;
  reportedByRole: StaffRoleType;
  departmentOrTeam: string;
  relatedOrderId: string;
  relatedPurchaseId: string;
  relatedExternalPartyType: '' | ExternalClaimPartyType;
  relatedExternalPartyId: string;
  relatedExternalPartyName: string;
  warehouseLocation: string;
  internalReferenceNumber: string;
  createdTimestamp: string;
  updatedTimestamp: string;

  // B. Product Information
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  category: string;
  brand: string;
  hasVariants: boolean;
  variant: string;
  color: string;
  size: string;
  model: string;
  batchOrLotNumber: string;
  expiryDate: string;
  serialNumber: string;
  productOwner: string;
  stockOwnershipType: StockOwnershipType;
  storageLocation: string;
  relatedInventoryRecordId: string;

  // C. Quantity & Stock Information
  quantityAffected: number;
  unitOfMeasurement: string;
  availableStockBeforeIncident: number;
  quantityConfirmedLostOrDamaged: number;
  quantityRecoveredOrFound: number;
  quantitySalvageable: number;
  quantityUnsellable: number;
  quantityPendingInspection: number;
  expectedRemainingStock: number;
  authorizedStockException: boolean;
  stockExceptionExplanation: string;

  // Section 4: Loss-Specific Fields (when incidentType === 'Loss')
  lossCategory?: LossCategory;
  customLossReason?: string;
  lastKnownLocation?: string;
  lastKnownDateTime?: string;
  discoveredDateTime?: string;
  lastRecordedStockCount?: number;
  physicalStockCount?: number;
  stockDiscrepancy?: number;
  relatedOrderOrShipment?: string;
  courierCompany?: string;
  trackingNumber?: string;
  supplierDealerPartnerRef?: string;
  possibleCause?: string;
  suspectedTheft?: boolean;
  suspectedTheftStatus?: 'Not Applicable' | 'Under Neutral Investigation' | 'Evidence Confirmed' | 'Ruled Out';
  securityCctvReference?: string;
  investigationNotes?: string;
  witnessesOrStaff?: string;
  recoveryAttempts?: string;
  policeOrGdReference?: string;
  finalInvestigationResult?: string;

  // Section 5: Damage-Specific Fields (when incidentType === 'Damage')
  damageCategory?: DamageCategory;
  customDamageReason?: string;
  damageSeverity?: DamageSeverity;
  damageDiscoveryLocation?: string;
  damageStage?: DamageStage;
  damageCause?: string;
  productCondition?: string;
  repairability?: 'Repairable' | 'Partially Repairable' | 'Not Repairable';
  salvageability?: 'Fully Salvageable' | 'Parts Salvageable' | 'Not Salvageable';
  qualityInspectionResult?: 'Pending Inspection' | 'Passed for Discounted Sale' | 'Failed - Quarantine' | 'Failed - Write Off';
  warrantyEligibility?: boolean;
  returnEligibility?: boolean;
  recommendedResolution?: DamageDispositionOutcome;
  inspectionNotes?: string;

  // Section 6: Photos & Evidence
  evidenceAttachments: IncidentEvidenceAttachment[];

  // Section 7: Financial Loss Calculation
  unitCostAtIncidentBdt: number; // Acquisition/historical cost basis
  retailPriceReferenceBdt: number; // Stored for reference only, not used as default cost basis
  historicalCostMissingFlag: boolean;
  estimatedProductCostLossBdt: number;
  estimatedRepairCostBdt: number;
  estimatedReplacementCostBdt: number;
  estimatedSalvageValueBdt: number;
  reviewedLossBdt: number;
  approvedFinancialLossBdt: number;
  actualRecoveryReceivedBdt: number;
  pendingRecoveryClaimBdt: number;
  outstandingRecoveryBdt: number;
  estimatedNetLossBdt: number;
  financialNotes: string;

  // Section 8: Responsible Party & Recovery
  responsibleParty: ResponsiblePartyType;
  responsiblePersonOrEntityName: string;
  externalPartyReference: string;
  claimEligible: boolean;
  claimStatus: 'No Claim' | ExternalClaimStatus;
  compensationType: CompensationType;
  expectedRecoveryAmountBdt: number;
  actualRecoveredAmountBdt: number;
  recoveryDate: string;
  recoveryReference: string;
  settlementStatus: 'Not Applicable' | 'Pending' | 'Partially Settled' | 'Settled' | 'Written Off';
  recoveryNotes: string;

  // Workflow & Approval Metadata
  reviewedBy?: string;
  reviewedByUserId?: string;
  reviewedAt?: string;
  reviewComments?: string;
  approvedOrRejectedBy?: string;
  approvedOrRejectedByUserId?: string;
  approvedOrRejectedAt?: string;
  approvalOrRejectionReason?: string;
  stockAdjusted: boolean;
  stockAdjustmentId?: string;
  targetStockState?: StockStateType;
  resolvedAt?: string;
  closedAt?: string;
}

export interface CustomReasonCode {
  id: string;
  incidentType: IncidentType;
  code: string;
  labelEn: string;
  labelBn: string;
  requiresPhotoEvidence: boolean;
  requiresManagerApproval: boolean;
  active: boolean;
}

export interface RolePermissionMatrixItem {
  role: StaffRoleType;
  canCreateDraft: boolean;
  canSubmitIncident: boolean;
  canUploadEvidence: boolean;
  canInvestigate: boolean;
  canApproveStandard: boolean;
  canApproveHighValue: boolean;
  canPostStockAdjustment: boolean;
  canReverseStockAdjustment: boolean;
  canManageClaims: boolean;
  canRecordSettlement: boolean;
  canCloseOrReopen: boolean;
  canManageSettings: boolean;
}

export interface LossDamageSettingsConfig {
  highValueApprovalThresholdBdt: number;
  highQuantityApprovalThresholdUnits: number;
  requirePhotoForMajorOrCriticalDamage: boolean;
  requirePhotoAboveValueBdt: number;
  preventSelfApproval: boolean;
  defaultCostBasisPolicy: 'Acquisition Cost (Wholesale/Purchase)' | 'Standard Historical Cost';
  autoFlagHighRiskLocations: boolean;
  warehouses: string[];
  customReasonCodes: CustomReasonCode[];
  rolePermissions: RolePermissionMatrixItem[];
}

export interface LossDamageDashboardFilters {
  dateFrom: string;
  dateTo: string;
  incidentType: 'ALL' | IncidentType;
  productId: string;
  variant: string;
  seller: string;
  warehouseLocation: string;
  responsibleParty: 'ALL' | ResponsiblePartyType;
  status: 'ALL' | IncidentStatus;
  reportedBy: string;
}

export interface LossDamageDashboardMetrics {
  totalLossIncidents: number;
  totalDamageIncidents: number;
  pendingReview: number;
  awaitingApproval: number;
  approvedIncidents: number;
  rejectedIncidents: number;
  lostUnits: number;
  damagedUnits: number;
  recoveredUnits: number;
  unitsWrittenOff: number;
  totalEstimatedLossBdt: number;
  totalApprovedLossBdt: number;
  totalRecoveredAmountBdt: number;
  outstandingRecoveryAmountBdt: number;
  incidentsThisMonth: number;
  incidentsAwaitingResolution: number;
}

export type LossDamageReportType =
  | 'PRODUCT_LOSS_REPORT'
  | 'PRODUCT_DAMAGE_REPORT'
  | 'LOSS_BY_PRODUCT'
  | 'DAMAGE_BY_PRODUCT'
  | 'LOSS_DAMAGE_BY_VARIANT'
  | 'LOSS_DAMAGE_BY_CATEGORY'
  | 'LOSS_DAMAGE_BY_SELLER'
  | 'LOSS_DAMAGE_BY_WAREHOUSE'
  | 'LOSS_DAMAGE_BY_SUPPLIER'
  | 'LOSS_DAMAGE_BY_DEALER'
  | 'LOSS_DAMAGE_BY_PARTNER'
  | 'LOSS_DAMAGE_BY_COURIER'
  | 'FINANCIAL_LOSS_SUMMARY'
  | 'RECOVERY_COMPENSATION_REPORT'
  | 'WRITE_OFF_REPORT'
  | 'SALVAGEABLE_REPAIRABLE_STOCK'
  | 'PENDING_INVESTIGATION_REPORT'
  | 'MONTHLY_TREND_REPORT';
