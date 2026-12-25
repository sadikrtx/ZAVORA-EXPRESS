import {
  AuditActionType,
  CustomReasonCode,
  DamageDispositionOutcome,
  ExternalCompensationClaim,
  IncidentPriority,
  IncidentStatus,
  IncidentType,
  LossDamageAuditEntry,
  LossDamageDashboardFilters,
  LossDamageDashboardMetrics,
  LossDamageIncident,
  LossDamageReportType,
  LossDamageSettingsConfig,
  LossDamageSubTabKey,
  ResponsiblePartyType,
  StaffRoleType,
  StockAdjustmentRecord,
  StockStateType,
} from '../types/lossDamage';

export const LOSS_DAMAGE_SUBTABS: Array<{
  key: LossDamageSubTabKey;
  labelEn: string;
  labelBn: string;
}> = [
  { key: 'lossDamageOverview', labelEn: 'Overview Dashboard', labelBn: 'ওভারভিউ ড্যাশবোর্ড' },
  { key: 'lossDamageAll', labelEn: 'All Incidents', labelBn: 'সকল ইনসিডেন্ট' },
  { key: 'lossDamageReportLoss', labelEn: 'Report Product Loss', labelBn: 'প্রোডাক্ট লস রিপোর্ট' },
  { key: 'lossDamageReportDamage', labelEn: 'Report Product Damage', labelBn: 'প্রোডাক্ট ড্যামেজ রিপোর্ট' },
  { key: 'lossDamagePendingApproval', labelEn: 'Pending Review & Approval', labelBn: 'পেন্ডিং রিভিউ ও অ্যাপ্রুভাল' },
  { key: 'lossDamageInvestigation', labelEn: 'Investigation & Resolution', labelBn: 'ইনভেস্টিগেশন ও রেজোলিউশন' },
  { key: 'lossDamageStockAdjustments', labelEn: 'Stock Adjustments', labelBn: 'স্টক অ্যাডজাস্টমেন্ট' },
  { key: 'lossDamageCompensation', labelEn: 'Compensation & Recovery', labelBn: 'কম্পেনসেশন ও রিকভারি' },
  { key: 'lossDamageReports', labelEn: 'Loss & Damage Reports', labelBn: 'লস ও ড্যামেজ রিপোর্টস' },
  { key: 'lossDamageAudit', labelEn: 'Activity & Audit History', labelBn: 'অ্যাক্টিভিটি ও অডিট হিস্টোরি' },
  { key: 'lossDamageSettings', labelEn: 'Settings & Reason Codes', labelBn: 'সেটিংস ও রিজন কোডস' },
];

export function isLossDamageSubTab(tab: string): tab is LossDamageSubTabKey {
  return LOSS_DAMAGE_SUBTABS.some((item) => item.key === tab);
}

// ============================================================================
// 1. STATUS TRANSITION STATE MACHINE
// ============================================================================

const VALID_STATUS_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  Draft: ['Submitted', 'Closed'],
  Submitted: ['Under Review', 'Investigation Required', 'Awaiting Evidence', 'Awaiting Approval', 'Approved', 'Rejected', 'Draft'],
  'Under Review': ['Investigation Required', 'Awaiting Evidence', 'Awaiting Approval', 'Approved', 'Rejected', 'Draft'],
  'Investigation Required': ['Under Review', 'Awaiting Evidence', 'Awaiting Approval', 'Approved', 'Rejected'],
  'Awaiting Evidence': ['Submitted', 'Under Review', 'Investigation Required', 'Awaiting Approval', 'Rejected'],
  'Awaiting Approval': ['Approved', 'Rejected', 'Investigation Required', 'Awaiting Evidence', 'Under Review'],
  Approved: ['Stock Adjustment Pending', 'Stock Adjusted', 'Recovery in Progress', 'Resolved', 'Closed'],
  Rejected: ['Under Review', 'Draft', 'Closed'],
  'Stock Adjustment Pending': ['Stock Adjusted', 'Recovery in Progress', 'Resolved'],
  'Stock Adjusted': ['Recovery in Progress', 'Partially Recovered', 'Resolved', 'Closed'],
  'Recovery in Progress': ['Partially Recovered', 'Resolved', 'Closed'],
  'Partially Recovered': ['Recovery in Progress', 'Resolved', 'Closed'],
  Resolved: ['Closed', 'Under Review'],
  Closed: ['Under Review'], // Reopen requires authorized role + reason
};

export function isValidIncidentStatusTransition(
  fromStatus: IncidentStatus,
  toStatus: IncidentStatus
): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = VALID_STATUS_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

// ============================================================================
// 2. ROLE PERMISSIONS & INDEPENDENT REVIEW ENFORCEMENT
// ============================================================================

export type LossDamagePermissionAction =
  | 'create_draft'
  | 'submit_incident'
  | 'upload_evidence'
  | 'investigate'
  | 'approve_standard'
  | 'approve_high_value'
  | 'post_stock_adjustment'
  | 'reverse_stock_adjustment'
  | 'manage_claims'
  | 'record_settlement'
  | 'close_or_reopen'
  | 'manage_settings';

export function canRolePerformLossDamageAction(params: {
  role: StaffRoleType;
  action: LossDamagePermissionAction;
  settings: LossDamageSettingsConfig;
  isOwnIncident?: boolean;
  estimatedLossBdt?: number;
  quantityAffected?: number;
}): { allowed: boolean; reason?: string } {
  const {
    role,
    action,
    settings,
    isOwnIncident = false,
    estimatedLossBdt = 0,
    quantityAffected = 0,
  } = params;

  const matrix = settings.rolePermissions.find((r) => r.role === role);
  if (!matrix) {
    return { allowed: false, reason: `Role '${role}' is not configured in the permission matrix.` };
  }

  // Enforce independent review / no self-approval when policy requires
  if (
    (action === 'approve_standard' || action === 'approve_high_value') &&
    settings.preventSelfApproval &&
    isOwnIncident &&
    role !== 'Admin'
  ) {
    return {
      allowed: false,
      reason: 'Self-approval is blocked by policy. An independent Manager or Admin must approve this incident.',
    };
  }

  // Check high-value threshold escalation
  const isHighValueOrQty =
    estimatedLossBdt >= settings.highValueApprovalThresholdBdt ||
    quantityAffected >= settings.highQuantityApprovalThresholdUnits;

  if (action === 'approve_standard' && isHighValueOrQty) {
    if (!matrix.canApproveHighValue) {
      return {
        allowed: false,
        reason: `Incidents exceeding BDT ${settings.highValueApprovalThresholdBdt.toLocaleString()} or ${settings.highQuantityApprovalThresholdUnits} units require High-Value Approval permission.`,
      };
    }
  }

  const map: Record<LossDamagePermissionAction, boolean> = {
    create_draft: matrix.canCreateDraft,
    submit_incident: matrix.canSubmitIncident,
    upload_evidence: matrix.canUploadEvidence,
    investigate: matrix.canInvestigate,
    approve_standard: matrix.canApproveStandard,
    approve_high_value: matrix.canApproveHighValue,
    post_stock_adjustment: matrix.canPostStockAdjustment,
    reverse_stock_adjustment: matrix.canReverseStockAdjustment,
    manage_claims: matrix.canManageClaims,
    record_settlement: matrix.canRecordSettlement,
    close_or_reopen: matrix.canCloseOrReopen,
    manage_settings: matrix.canManageSettings,
  };

  if (!map[action]) {
    return {
      allowed: false,
      reason: `Role '${role}' does not have permission for '${action.replace(/_/g, ' ')}'.`,
    };
  }

  return { allowed: true };
}

// ============================================================================
// 3. FINANCIAL LOSS CALCULATION (COST BASIS INTEGRITY)
// ============================================================================

export interface FinancialCalculationInput {
  unitCostAtIncidentBdt: number;
  retailPriceReferenceBdt?: number;
  quantityAffected: number;
  estimatedRepairCostBdt?: number;
  estimatedReplacementCostBdt?: number;
  estimatedSalvageValueBdt?: number;
  reviewedLossBdt?: number;
  approvedFinancialLossBdt?: number;
  expectedRecoveryAmountBdt?: number;
  actualRecoveryReceivedBdt?: number;
  pendingRecoveryClaimBdt?: number;
  isApproved?: boolean;
}

export interface FinancialCalculationResult {
  unitCostAtIncidentBdt: number;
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
}

export function calculateIncidentFinancials(
  input: FinancialCalculationInput
): FinancialCalculationResult {
  const qty = Math.max(0, Number(input.quantityAffected) || 0);
  const unitCost = Math.max(0, Number(input.unitCostAtIncidentBdt) || 0);
  const historicalCostMissingFlag = unitCost <= 0;

  // Estimated Product Cost Loss = Affected Quantity * Applicable Unit Cost (never retail price by default)
  const estimatedProductCostLossBdt = Math.round(qty * unitCost);
  const estimatedRepairCostBdt = Math.max(0, Math.round(Number(input.estimatedRepairCostBdt) || 0));
  const estimatedReplacementCostBdt = Math.max(
    0,
    Math.round(Number(input.estimatedReplacementCostBdt) || 0)
  );
  const estimatedSalvageValueBdt = Math.max(
    0,
    Math.round(Number(input.estimatedSalvageValueBdt) || 0)
  );

  const grossEstimatedLoss =
    estimatedProductCostLossBdt +
    estimatedRepairCostBdt +
    estimatedReplacementCostBdt -
    estimatedSalvageValueBdt;

  const reviewedLossBdt =
    input.reviewedLossBdt !== undefined && input.reviewedLossBdt >= 0
      ? Math.round(input.reviewedLossBdt)
      : Math.max(0, grossEstimatedLoss);

  const approvedFinancialLossBdt = input.isApproved
    ? input.approvedFinancialLossBdt !== undefined && input.approvedFinancialLossBdt >= 0
      ? Math.round(input.approvedFinancialLossBdt)
      : Math.max(0, reviewedLossBdt)
    : Math.max(0, Math.round(Number(input.approvedFinancialLossBdt) || 0));

  // Pending claims or unconfirmed refunds are NEVER counted as actual recovery
  const actualRecoveryReceivedBdt = Math.max(
    0,
    Math.round(Number(input.actualRecoveryReceivedBdt) || 0)
  );
  const pendingRecoveryClaimBdt = Math.max(
    0,
    Math.round(Number(input.pendingRecoveryClaimBdt) || 0)
  );
  const expectedRecovery = Math.max(
    pendingRecoveryClaimBdt,
    Math.round(Number(input.expectedRecoveryAmountBdt) || 0)
  );

  const outstandingRecoveryBdt = Math.max(0, expectedRecovery - actualRecoveryReceivedBdt);

  // Net Financial Loss = Approved Product Loss (or Gross Estimated if not yet approved)
  // + Repair/Replacement - Salvage - Actual Recovery Received
  const baseLossForNet =
    approvedFinancialLossBdt > 0
      ? approvedFinancialLossBdt
      : Math.max(0, estimatedProductCostLossBdt + estimatedRepairCostBdt + estimatedReplacementCostBdt - estimatedSalvageValueBdt);

  const estimatedNetLossBdt = Math.max(0, baseLossForNet - actualRecoveryReceivedBdt);

  return {
    unitCostAtIncidentBdt: unitCost,
    historicalCostMissingFlag,
    estimatedProductCostLossBdt,
    estimatedRepairCostBdt,
    estimatedReplacementCostBdt,
    estimatedSalvageValueBdt,
    reviewedLossBdt,
    approvedFinancialLossBdt,
    actualRecoveryReceivedBdt,
    pendingRecoveryClaimBdt,
    outstandingRecoveryBdt,
    estimatedNetLossBdt,
  };
}

// ============================================================================
// 4. INCIDENT VALIDATION (QUANTITY, VARIANTS, EVIDENCE, DRAFTS)
// ============================================================================

export function validateIncidentSubmission(params: {
  incident: Partial<LossDamageIncident>;
  availableStock: number;
  settings: LossDamageSettingsConfig;
  isDraft: boolean;
}): { valid: boolean; errors: string[] } {
  const { incident, availableStock, settings, isDraft } = params;
  const errors: string[] = [];

  if (!incident.incidentType || (incident.incidentType !== 'Loss' && incident.incidentType !== 'Damage')) {
    errors.push('Incident Type (Loss or Damage) is required.');
  }

  if (!incident.productId || !incident.productName) {
    errors.push('Please select an existing product from the catalog.');
  }

  if (incident.hasVariants && (!incident.variant || !incident.variant.trim())) {
    errors.push('Variant selection is required because this product has variants.');
  }

  const qtyAffected = Number(incident.quantityAffected) || 0;
  if (qtyAffected <= 0) {
    errors.push('Quantity Affected must be greater than zero.');
  }

  // Check available stock limit unless authorized exception + explanation is provided
  if (qtyAffected > availableStock) {
    if (!incident.authorizedStockException || !incident.stockExceptionExplanation?.trim()) {
      errors.push(
        `Affected quantity (${qtyAffected}) exceeds available sellable stock (${availableStock}). Reduce quantity or enable Authorized Stock Exception with an explanation.`
      );
    }
  }

  // Breakdown consistency check
  const confirmed = Number(incident.quantityConfirmedLostOrDamaged) || 0;
  const recovered = Number(incident.quantityRecoveredOrFound) || 0;
  const salvageable = Number(incident.quantitySalvageable) || 0;
  const pendingInsp = Number(incident.quantityPendingInspection) || 0;
  if (confirmed + recovered + salvageable + pendingInsp > qtyAffected * 2 && !isDraft) {
    errors.push('Sub-quantities cannot exceed total affected quantity unreasonably.');
  }

  // If saving as Draft, skip strict submission-only checks
  if (isDraft) {
    return { valid: errors.length === 0, errors };
  }

  if (!incident.incidentDate) {
    errors.push('Incident Date is required for submission.');
  }
  if (!incident.warehouseLocation?.trim()) {
    errors.push('Warehouse / Location is required.');
  }

  if (incident.incidentType === 'Loss') {
    if (!incident.lossCategory) {
      errors.push('Loss Category is required for Product Loss incidents.');
    }
    if (!incident.possibleCause?.trim()) {
      errors.push('Possible Cause or Initial Findings are required.');
    }
  }

  if (incident.incidentType === 'Damage') {
    if (!incident.damageCategory) {
      errors.push('Damage Category is required for Product Damage incidents.');
    }
    if (!incident.damageSeverity) {
      errors.push('Damage Severity (Minor, Moderate, Major, Critical) is required.');
    }
    if (!incident.damageStage) {
      errors.push('Damage Stage is required.');
    }
  }

  // Photo / Evidence requirement checks
  const attachmentsCount = (incident.evidenceAttachments || []).length;
  const estLoss = Number(incident.estimatedProductCostLossBdt) || 0;

  if (
    incident.incidentType === 'Damage' &&
    settings.requirePhotoForMajorOrCriticalDamage &&
    (incident.damageSeverity === 'Major' || incident.damageSeverity === 'Critical') &&
    attachmentsCount === 0
  ) {
    errors.push('Photo or inspection evidence is mandatory for Major or Critical product damage.');
  }

  if (estLoss >= settings.requirePhotoAboveValueBdt && attachmentsCount === 0) {
    errors.push(
      `Supporting evidence is mandatory for incidents valued at or above BDT ${settings.requirePhotoAboveValueBdt.toLocaleString()}.`
    );
  }

  return { valid: errors.length === 0, errors };
}

// ============================================================================
// 5. CONTROLLED INVENTORY ADJUSTMENT ENGINE
// ============================================================================

export function createControlledStockAdjustment(params: {
  incident: LossDamageIncident;
  existingAdjustments: StockAdjustmentRecord[];
  currentSellableStock: number;
  quantityToAdjust: number;
  toStockState: StockStateType;
  dispositionOutcome?: DamageDispositionOutcome;
  reason: string;
  postedBy: string;
  approvedBy: string;
}): {
  ok: boolean;
  error?: string;
  adjustment?: StockAdjustmentRecord;
  updatedSellableStock?: number;
} {
  const {
    incident,
    existingAdjustments,
    currentSellableStock,
    quantityToAdjust,
    toStockState,
    dispositionOutcome,
    reason,
    postedBy,
    approvedBy,
  } = params;

  // 1. Never allow Draft or Rejected incidents to alter stock
  if (incident.status === 'Draft' || incident.status === 'Rejected') {
    return {
      ok: false,
      error: `Cannot post stock adjustment for an incident with status '${incident.status}'. Incident must be Approved first.`,
    };
  }

  const allowedStatusesForAdjustment: IncidentStatus[] = [
    'Approved',
    'Stock Adjustment Pending',
    'Recovery in Progress',
    'Partially Recovered',
    'Resolved',
  ];
  if (!allowedStatusesForAdjustment.includes(incident.status)) {
    return {
      ok: false,
      error: `Incident status must be 'Approved' or 'Stock Adjustment Pending' before adjusting inventory (current: '${incident.status}').`,
    };
  }

  // 2. Prevent duplicate active adjustments for the same incident
  const activeExisting = existingAdjustments.find(
    (adj) => adj.incidentId === incident.id && !adj.isReversed
  );
  if (activeExisting || incident.stockAdjusted) {
    return {
      ok: false,
      error: `Duplicate stock deduction blocked: Incident ${incident.incidentNumber} already has an active stock adjustment (${activeExisting?.adjustmentNumber || incident.stockAdjustmentId}). Reverse the prior adjustment first if correction is needed.`,
    };
  }

  if (quantityToAdjust <= 0) {
    return { ok: false, error: 'Quantity to adjust must be greater than zero.' };
  }

  if (quantityToAdjust > currentSellableStock && !incident.authorizedStockException) {
    return {
      ok: false,
      error: `Adjustment quantity (${quantityToAdjust}) exceeds current sellable stock (${currentSellableStock}).`,
    };
  }

  if (!reason.trim()) {
    return { ok: false, error: 'A traceable adjustment reason is required.' };
  }

  // If moving from Sellable to Damaged, Quarantined, Returned, or Written Off, sellable stock decreases.
  // If retaining as Sellable (Salvageable/Repaired), sellable stock does not decrease by the salvaged units.
  const deductFromSellable = toStockState !== 'Sellable';
  const newSellableStock = deductFromSellable
    ? Math.max(0, currentSellableStock - quantityToAdjust)
    : currentSellableStock;

  const adjustment: StockAdjustmentRecord = {
    id: `adj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    adjustmentNumber: `ADJ-${new Date().getFullYear()}-${String(1001 + existingAdjustments.length)}`,
    incidentId: incident.id,
    incidentNumber: incident.incidentNumber,
    incidentType: incident.incidentType,
    productId: incident.productId,
    productName: incident.productName,
    sku: incident.sku,
    variant: incident.variant || 'Standard',
    warehouseLocation: incident.warehouseLocation,
    quantityAdjusted: quantityToAdjust,
    unitOfMeasurement: incident.unitOfMeasurement || 'pcs',
    previousSellableStock: currentSellableStock,
    newSellableStock,
    fromStockState: 'Sellable',
    toStockState,
    dispositionOutcome,
    reason: reason.trim(),
    approvedBy: approvedBy || incident.approvedOrRejectedBy || 'Authorized Approver',
    postedBy,
    timestamp: new Date().toISOString(),
    isReversed: false,
  };

  return {
    ok: true,
    adjustment,
    updatedSellableStock: newSellableStock,
  };
}

// ============================================================================
// 6. REAL-TIME DASHBOARD METRICS & FILTER ENGINE
// ============================================================================

export function filterLossDamageIncidents(
  incidents: LossDamageIncident[],
  filters: Partial<LossDamageDashboardFilters>
): LossDamageIncident[] {
  return incidents.filter((inc) => {
    if (filters.incidentType && filters.incidentType !== 'ALL' && inc.incidentType !== filters.incidentType) {
      return false;
    }
    if (filters.status && filters.status !== 'ALL' && inc.status !== filters.status) {
      return false;
    }
    if (
      filters.responsibleParty &&
      filters.responsibleParty !== 'ALL' &&
      inc.responsibleParty !== filters.responsibleParty
    ) {
      return false;
    }
    if (filters.productId && filters.productId !== 'ALL' && inc.productId !== filters.productId) {
      return false;
    }
    if (
      filters.variant &&
      filters.variant.trim() &&
      !inc.variant.toLowerCase().includes(filters.variant.trim().toLowerCase())
    ) {
      return false;
    }
    if (
      filters.seller &&
      filters.seller !== 'ALL' &&
      !inc.sellerName.toLowerCase().includes(filters.seller.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.warehouseLocation &&
      filters.warehouseLocation !== 'ALL' &&
      inc.warehouseLocation !== filters.warehouseLocation
    ) {
      return false;
    }
    if (
      filters.reportedBy &&
      filters.reportedBy.trim() &&
      !inc.reportedBy.toLowerCase().includes(filters.reportedBy.trim().toLowerCase())
    ) {
      return false;
    }
    if (filters.dateFrom) {
      if (inc.incidentDate < filters.dateFrom) return false;
    }
    if (filters.dateTo) {
      if (inc.incidentDate > filters.dateTo) return false;
    }
    return true;
  });
}

export function computeLossDamageDashboardMetrics(
  incidents: LossDamageIncident[],
  adjustments: StockAdjustmentRecord[],
  referenceDateIso?: string
): LossDamageDashboardMetrics {
  const refDate = referenceDateIso ? new Date(referenceDateIso) : new Date();
  const currentYearMonth = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}`;

  let totalLossIncidents = 0;
  let totalDamageIncidents = 0;
  let pendingReview = 0;
  let awaitingApproval = 0;
  let approvedIncidents = 0;
  let rejectedIncidents = 0;
  let lostUnits = 0;
  let damagedUnits = 0;
  let recoveredUnits = 0;
  let unitsWrittenOff = 0;
  let totalEstimatedLossBdt = 0;
  let totalApprovedLossBdt = 0;
  let totalRecoveredAmountBdt = 0;
  let outstandingRecoveryAmountBdt = 0;
  let incidentsThisMonth = 0;
  let incidentsAwaitingResolution = 0;

  const approvedLikeStatuses: IncidentStatus[] = [
    'Approved',
    'Stock Adjustment Pending',
    'Stock Adjusted',
    'Recovery in Progress',
    'Partially Recovered',
    'Resolved',
    'Closed',
  ];

  const unresolvedStatuses: IncidentStatus[] = [
    'Submitted',
    'Under Review',
    'Investigation Required',
    'Awaiting Evidence',
    'Awaiting Approval',
    'Approved',
    'Stock Adjustment Pending',
    'Recovery in Progress',
    'Partially Recovered',
  ];

  for (const inc of incidents) {
    if (inc.incidentType === 'Loss') {
      totalLossIncidents += 1;
      if (inc.status !== 'Rejected' && inc.status !== 'Draft') {
        lostUnits += Number(inc.quantityConfirmedLostOrDamaged || inc.quantityAffected) || 0;
      }
    } else {
      totalDamageIncidents += 1;
      if (inc.status !== 'Rejected' && inc.status !== 'Draft') {
        damagedUnits += Number(inc.quantityConfirmedLostOrDamaged || inc.quantityAffected) || 0;
      }
    }

    if (
      inc.status === 'Submitted' ||
      inc.status === 'Under Review' ||
      inc.status === 'Investigation Required' ||
      inc.status === 'Awaiting Evidence'
    ) {
      pendingReview += 1;
    }

    if (inc.status === 'Awaiting Approval') {
      awaitingApproval += 1;
    }

    if (approvedLikeStatuses.includes(inc.status)) {
      approvedIncidents += 1;
      totalApprovedLossBdt += Number(inc.approvedFinancialLossBdt) || 0;
    }

    if (inc.status === 'Rejected') {
      rejectedIncidents += 1;
    }

    if (inc.status !== 'Rejected') {
      recoveredUnits += Number(inc.quantityRecoveredOrFound) || 0;
      totalEstimatedLossBdt += Number(inc.estimatedProductCostLossBdt) || 0;
      totalRecoveredAmountBdt += Number(inc.actualRecoveryReceivedBdt) || 0;
      outstandingRecoveryAmountBdt += Number(inc.outstandingRecoveryBdt) || 0;
    }

    if (inc.incidentDate && inc.incidentDate.startsWith(currentYearMonth)) {
      incidentsThisMonth += 1;
    }

    if (unresolvedStatuses.includes(inc.status)) {
      incidentsAwaitingResolution += 1;
    }
  }

  // Calculate units written off from active stock adjustments with state 'Written Off'
  const writtenOffIncidentIds = new Set<string>();
  for (const adj of adjustments) {
    if (!adj.isReversed && adj.toStockState === 'Written Off') {
      unitsWrittenOff += Number(adj.quantityAdjusted) || 0;
      writtenOffIncidentIds.add(adj.incidentId);
    }
  }
  // Also include incidents explicitly marked with targetStockState === 'Written Off' if not already in adjustments
  for (const inc of incidents) {
    if (
      !writtenOffIncidentIds.has(inc.id) &&
      inc.targetStockState === 'Written Off' &&
      inc.stockAdjusted
    ) {
      unitsWrittenOff += Number(inc.quantityUnsellable || inc.quantityConfirmedLostOrDamaged) || 0;
    }
  }

  return {
    totalLossIncidents,
    totalDamageIncidents,
    pendingReview,
    awaitingApproval,
    approvedIncidents,
    rejectedIncidents,
    lostUnits,
    damagedUnits,
    recoveredUnits,
    unitsWrittenOff,
    totalEstimatedLossBdt,
    totalApprovedLossBdt,
    totalRecoveredAmountBdt,
    outstandingRecoveryAmountBdt,
    incidentsThisMonth,
    incidentsAwaitingResolution,
  };
}

// ============================================================================
// 7. REPORTS & ANALYTICS GENERATOR (18 REPORT TYPES + CSV EXPORT)
// ============================================================================

export interface ReportTableOutput {
  titleEn: string;
  titleBn: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  summaryNote: string;
}

export function generateLossDamageReport(
  reportType: LossDamageReportType,
  incidents: LossDamageIncident[],
  claims: ExternalCompensationClaim[],
  adjustments: StockAdjustmentRecord[]
): ReportTableOutput {
  switch (reportType) {
    case 'PRODUCT_LOSS_REPORT': {
      const list = incidents.filter((i) => i.incidentType === 'Loss');
      return {
        titleEn: 'Product Loss Report',
        titleBn: 'প্রোডাক্ট লস রিপোর্ট',
        columns: ['Incident ID', 'Date', 'Product', 'SKU', 'Variant', 'Loss Category', 'Warehouse', 'Lost Qty', 'Unit Cost (BDT)', 'Est. Loss (BDT)', 'Approved Loss (BDT)', 'Status'],
        rows: list.map((i) => [
          i.incidentNumber,
          i.incidentDate,
          i.productName,
          i.sku,
          i.variant || 'Standard',
          i.lossCategory || 'N/A',
          i.warehouseLocation,
          i.quantityConfirmedLostOrDamaged,
          i.unitCostAtIncidentBdt,
          i.estimatedProductCostLossBdt,
          i.approvedFinancialLossBdt,
          i.status,
        ]),
        summaryNote: `Total Loss Incidents: ${list.length}`,
      };
    }

    case 'PRODUCT_DAMAGE_REPORT': {
      const list = incidents.filter((i) => i.incidentType === 'Damage');
      return {
        titleEn: 'Product Damage Report',
        titleBn: 'প্রোডাক্ট ড্যামেজ রিপোর্ট',
        columns: ['Incident ID', 'Date', 'Product', 'SKU', 'Variant', 'Damage Category', 'Severity', 'Stage', 'Damaged Qty', 'Salvageable', 'Est. Loss (BDT)', 'Status'],
        rows: list.map((i) => [
          i.incidentNumber,
          i.incidentDate,
          i.productName,
          i.sku,
          i.variant || 'Standard',
          i.damageCategory || 'N/A',
          i.damageSeverity || 'N/A',
          i.damageStage || 'N/A',
          i.quantityConfirmedLostOrDamaged,
          i.quantitySalvageable,
          i.estimatedProductCostLossBdt,
          i.status,
        ]),
        summaryNote: `Total Damage Incidents: ${list.length}`,
      };
    }

    case 'LOSS_BY_PRODUCT':
    case 'DAMAGE_BY_PRODUCT': {
      const targetType: IncidentType = reportType === 'LOSS_BY_PRODUCT' ? 'Loss' : 'Damage';
      const filtered = incidents.filter((i) => i.incidentType === targetType && i.status !== 'Rejected');
      const map = new Map<string, { name: string; sku: string; count: number; units: number; estBdt: number; appBdt: number }>();
      for (const inc of filtered) {
        const cur = map.get(inc.productId) || { name: inc.productName, sku: inc.sku, count: 0, units: 0, estBdt: 0, appBdt: 0 };
        cur.count += 1;
        cur.units += inc.quantityConfirmedLostOrDamaged;
        cur.estBdt += inc.estimatedProductCostLossBdt;
        cur.appBdt += inc.approvedFinancialLossBdt;
        map.set(inc.productId, cur);
      }
      return {
        titleEn: `${targetType} by Product`,
        titleBn: `প্রোডাক্ট অনুযায়ী ${targetType === 'Loss' ? 'লস' : 'ড্যামেজ'} রিপোর্ট`,
        columns: ['Product ID', 'Product Name', 'SKU', 'Incidents', 'Units Affected', 'Estimated Loss (BDT)', 'Approved Loss (BDT)'],
        rows: Array.from(map.entries()).map(([id, v]) => [id, v.name, v.sku, v.count, v.units, v.estBdt, v.appBdt]),
        summaryNote: `${map.size} products impacted`,
      };
    }

    case 'LOSS_DAMAGE_BY_VARIANT': {
      const map = new Map<string, { product: string; variant: string; lossUnits: number; dmgUnits: number; totalLossBdt: number }>();
      for (const inc of incidents.filter((i) => i.status !== 'Rejected')) {
        const key = `${inc.productId}::${inc.variant || 'Standard'}`;
        const cur = map.get(key) || { product: inc.productName, variant: inc.variant || 'Standard', lossUnits: 0, dmgUnits: 0, totalLossBdt: 0 };
        if (inc.incidentType === 'Loss') cur.lossUnits += inc.quantityConfirmedLostOrDamaged;
        else cur.dmgUnits += inc.quantityConfirmedLostOrDamaged;
        cur.totalLossBdt += inc.estimatedProductCostLossBdt;
        map.set(key, cur);
      }
      return {
        titleEn: 'Loss & Damage by Variant',
        titleBn: 'ভ্যারিয়েন্ট অনুযায়ী লস ও ড্যামেজ',
        columns: ['Product Name', 'Variant / Size / Color', 'Lost Units', 'Damaged Units', 'Total Estimated Loss (BDT)'],
        rows: Array.from(map.values()).map((v) => [v.product, v.variant, v.lossUnits, v.dmgUnits, v.totalLossBdt]),
        summaryNote: `${map.size} product variants tracked`,
      };
    }

    case 'LOSS_DAMAGE_BY_CATEGORY': {
      const map = new Map<string, { cat: string; incidents: number; units: number; estBdt: number; recBdt: number }>();
      for (const inc of incidents.filter((i) => i.status !== 'Rejected')) {
        const cat = inc.category || 'Uncategorized';
        const cur = map.get(cat) || { cat, incidents: 0, units: 0, estBdt: 0, recBdt: 0 };
        cur.incidents += 1;
        cur.units += inc.quantityConfirmedLostOrDamaged;
        cur.estBdt += inc.estimatedProductCostLossBdt;
        cur.recBdt += inc.actualRecoveryReceivedBdt;
        map.set(cat, cur);
      }
      return {
        titleEn: 'Loss & Damage by Product Category',
        titleBn: 'ক্যাটাগরি অনুযায়ী লস ও ড্যামেজ',
        columns: ['Category', 'Incident Count', 'Total Units', 'Estimated Loss (BDT)', 'Recovered (BDT)', 'Net Loss (BDT)'],
        rows: Array.from(map.values()).map((v) => [v.cat, v.incidents, v.units, v.estBdt, v.recBdt, Math.max(0, v.estBdt - v.recBdt)]),
        summaryNote: `${map.size} categories analyzed`,
      };
    }

    case 'LOSS_DAMAGE_BY_SELLER': {
      const map = new Map<string, { seller: string; incidents: number; units: number; estBdt: number; appBdt: number }>();
      for (const inc of incidents.filter((i) => i.status !== 'Rejected')) {
        const seller = inc.sellerName || 'Main Store';
        const cur = map.get(seller) || { seller, incidents: 0, units: 0, estBdt: 0, appBdt: 0 };
        cur.incidents += 1;
        cur.units += inc.quantityConfirmedLostOrDamaged;
        cur.estBdt += inc.estimatedProductCostLossBdt;
        cur.appBdt += inc.approvedFinancialLossBdt;
        map.set(seller, cur);
      }
      return {
        titleEn: 'Loss & Damage by Seller / Store',
        titleBn: 'সেলার / স্টোর অনুযায়ী লস ও ড্যামেজ',
        columns: ['Seller / Store', 'Incidents', 'Units Affected', 'Estimated Loss (BDT)', 'Approved Loss (BDT)'],
        rows: Array.from(map.values()).map((v) => [v.seller, v.incidents, v.units, v.estBdt, v.appBdt]),
        summaryNote: `${map.size} sellers included`,
      };
    }

    case 'LOSS_DAMAGE_BY_WAREHOUSE': {
      const map = new Map<string, { loc: string; lossInc: number; dmgInc: number; units: number; estBdt: number }>();
      for (const inc of incidents.filter((i) => i.status !== 'Rejected')) {
        const loc = inc.warehouseLocation || 'Unassigned';
        const cur = map.get(loc) || { loc, lossInc: 0, dmgInc: 0, units: 0, estBdt: 0 };
        if (inc.incidentType === 'Loss') cur.lossInc += 1;
        else cur.dmgInc += 1;
        cur.units += inc.quantityConfirmedLostOrDamaged;
        cur.estBdt += inc.estimatedProductCostLossBdt;
        map.set(loc, cur);
      }
      return {
        titleEn: 'Loss & Damage by Warehouse / Location',
        titleBn: 'ওয়্যারহাউস / লোকেশন অনুযায়ী লস ও ড্যামেজ',
        columns: ['Warehouse / Location', 'Loss Incidents', 'Damage Incidents', 'Total Units', 'Estimated Loss (BDT)'],
        rows: Array.from(map.values()).map((v) => [v.loc, v.lossInc, v.dmgInc, v.units, v.estBdt]),
        summaryNote: `${map.size} locations analyzed`,
      };
    }

    case 'LOSS_DAMAGE_BY_SUPPLIER':
    case 'LOSS_DAMAGE_BY_DEALER':
    case 'LOSS_DAMAGE_BY_PARTNER':
    case 'LOSS_DAMAGE_BY_COURIER': {
      const targetPartyMap: Record<string, ResponsiblePartyType> = {
        LOSS_DAMAGE_BY_SUPPLIER: 'Supplier',
        LOSS_DAMAGE_BY_DEALER: 'Dealer',
        LOSS_DAMAGE_BY_PARTNER: 'Dropshipping Partner',
        LOSS_DAMAGE_BY_COURIER: 'Courier Company',
      };
      const partyType = targetPartyMap[reportType];
      const list = incidents.filter(
        (i) => i.responsibleParty === partyType || i.relatedExternalPartyType === partyType
      );
      return {
        titleEn: `Loss & Damage by ${partyType}`,
        titleBn: `${partyType} অনুযায়ী লস ও ড্যামেজ`,
        columns: ['Incident ID', 'Date', 'Entity Name', 'Product', 'Type', 'Qty', 'Est. Loss (BDT)', 'Recovered (BDT)', 'Claim Status'],
        rows: list.map((i) => [
          i.incidentNumber,
          i.incidentDate,
          i.relatedExternalPartyName || i.responsiblePersonOrEntityName || i.courierCompany || partyType,
          i.productName,
          i.incidentType,
          i.quantityConfirmedLostOrDamaged,
          i.estimatedProductCostLossBdt,
          i.actualRecoveryReceivedBdt,
          i.claimStatus,
        ]),
        summaryNote: `${list.length} incidents linked to ${partyType}`,
      };
    }

    case 'FINANCIAL_LOSS_SUMMARY': {
      return {
        titleEn: 'Financial Loss Valuation Summary',
        titleBn: 'আর্থিক ক্ষতির সারসংক্ষেপ রিপোর্ট',
        columns: ['Incident ID', 'Type', 'Product', 'Qty', 'Unit Cost (BDT)', 'Est. Cost Loss', 'Repair/Replace', 'Salvage Value', 'Approved Loss', 'Actual Recovery', 'Outstanding Recovery', 'Net Financial Loss'],
        rows: incidents.map((i) => [
          i.incidentNumber,
          i.incidentType,
          i.productName,
          i.quantityAffected,
          i.unitCostAtIncidentBdt,
          i.estimatedProductCostLossBdt,
          i.estimatedRepairCostBdt + i.estimatedReplacementCostBdt,
          i.estimatedSalvageValueBdt,
          i.approvedFinancialLossBdt,
          i.actualRecoveryReceivedBdt,
          i.outstandingRecoveryBdt,
          i.estimatedNetLossBdt,
        ]),
        summaryNote: `Valued using acquisition/historical cost basis across ${incidents.length} records`,
      };
    }

    case 'RECOVERY_COMPENSATION_REPORT': {
      return {
        titleEn: 'Recovery & External Compensation Report',
        titleBn: 'রিকভারি ও কম্পেনসেশন ক্লেইম রিপোর্ট',
        columns: ['Claim #', 'Incident #', 'External Party Type', 'Party Name', 'Product', 'Claim Amount (BDT)', 'Agreed (BDT)', 'Actual Received (BDT)', 'Claim Status', 'Settlement Ref'],
        rows: claims.map((c) => [
          c.claimNumber,
          c.incidentNumber,
          c.partyType,
          c.partyName,
          c.productName,
          c.claimAmountBdt,
          c.agreedCompensationBdt,
          c.actualCompensationReceivedBdt,
          c.claimStatus,
          c.settlementReference || 'Pending',
        ]),
        summaryNote: `Total External Claims: ${claims.length}`,
      };
    }

    case 'WRITE_OFF_REPORT': {
      const writeOffs = adjustments.filter((a) => !a.isReversed && a.toStockState === 'Written Off');
      return {
        titleEn: 'Approved Inventory Write-Off Report',
        titleBn: 'অনুমোদিত ইনভেন্টরি রাইট-অফ রিপোর্ট',
        columns: ['Adjustment #', 'Incident #', 'Date', 'Product', 'SKU', 'Warehouse', 'Written Off Qty', 'Approved By', 'Posted By', 'Reason'],
        rows: writeOffs.map((a) => [
          a.adjustmentNumber,
          a.incidentNumber,
          a.timestamp.slice(0, 10),
          a.productName,
          a.sku,
          a.warehouseLocation,
          a.quantityAdjusted,
          a.approvedBy,
          a.postedBy,
          a.reason,
        ]),
        summaryNote: `Total Write-Off Adjustments: ${writeOffs.length}`,
      };
    }

    case 'SALVAGEABLE_REPAIRABLE_STOCK': {
      const salvageList = incidents.filter(
        (i) =>
          i.incidentType === 'Damage' &&
          (i.quantitySalvageable > 0 ||
            i.repairability === 'Repairable' ||
            i.repairability === 'Partially Repairable')
      );
      return {
        titleEn: 'Salvageable & Repairable Damaged Stock Report',
        titleBn: 'মেরামতযোগ্য ও সালভেজযোগ্য স্টকের রিপোর্ট',
        columns: ['Incident #', 'Product', 'SKU', 'Damaged Qty', 'Salvageable Qty', 'Repairability', 'Salvage Value (BDT)', 'Recommended Resolution'],
        rows: salvageList.map((i) => [
          i.incidentNumber,
          i.productName,
          i.sku,
          i.quantityAffected,
          i.quantitySalvageable,
          i.repairability || 'N/A',
          i.estimatedSalvageValueBdt,
          i.recommendedResolution || 'Pending',
        ]),
        summaryNote: `${salvageList.length} incidents with salvageable/repairable stock`,
      };
    }

    case 'PENDING_INVESTIGATION_REPORT': {
      const pendingList = incidents.filter(
        (i) =>
          i.status === 'Investigation Required' ||
          i.status === 'Under Review' ||
          i.status === 'Awaiting Evidence'
      );
      return {
        titleEn: 'Pending Investigation & Root Cause Report',
        titleBn: 'পেন্ডিং ইনভেস্টিগেশন রিপোর্ট',
        columns: ['Incident #', 'Type', 'Priority', 'Product', 'Warehouse', 'Suspected Theft', 'CCTV / Ref', 'Status', 'Reported By'],
        rows: pendingList.map((i) => [
          i.incidentNumber,
          i.incidentType,
          i.priority,
          i.productName,
          i.warehouseLocation,
          i.suspectedTheft ? i.suspectedTheftStatus || 'Under Neutral Investigation' : 'No',
          i.securityCctvReference || 'None',
          i.status,
          i.reportedBy,
        ]),
        summaryNote: `${pendingList.length} incidents currently under investigation or review`,
      };
    }

    case 'MONTHLY_TREND_REPORT':
    default: {
      const map = new Map<string, { month: string; lossCount: number; dmgCount: number; estLoss: number; recBdt: number }>();
      for (const inc of incidents.filter((i) => i.status !== 'Rejected')) {
        const month = (inc.incidentDate || '2026-03').slice(0, 7);
        const cur = map.get(month) || { month, lossCount: 0, dmgCount: 0, estLoss: 0, recBdt: 0 };
        if (inc.incidentType === 'Loss') cur.lossCount += 1;
        else cur.dmgCount += 1;
        cur.estLoss += inc.estimatedProductCostLossBdt;
        cur.recBdt += inc.actualRecoveryReceivedBdt;
        map.set(month, cur);
      }
      const sorted = Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
      return {
        titleEn: 'Monthly Loss & Damage Trend Report',
        titleBn: 'মাসিক লস ও ড্যামেজ ট্রেন্ড রিপোর্ট',
        columns: ['Month (YYYY-MM)', 'Loss Incidents', 'Damage Incidents', 'Total Incidents', 'Estimated Loss (BDT)', 'Recovered (BDT)', 'Net Loss (BDT)'],
        rows: sorted.map((m) => [
          m.month,
          m.lossCount,
          m.dmgCount,
          m.lossCount + m.dmgCount,
          m.estLoss,
          m.recBdt,
          Math.max(0, m.estLoss - m.recBdt),
        ]),
        summaryNote: `${sorted.length} monthly periods summarized`,
      };
    }
  }
}

export function serializeReportToCsv(report: ReportTableOutput): string {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headerLine = report.columns.map(escapeCell).join(',');
  const bodyLines = report.rows.map((r) => r.map(escapeCell).join(','));
  return [headerLine, ...bodyLines].join('\n');
}

// ============================================================================
// 8. DEFAULT SETTINGS & SEED WORKSPACE DATA
// ============================================================================

export const DEFAULT_LOSS_DAMAGE_SETTINGS: LossDamageSettingsConfig = {
  highValueApprovalThresholdBdt: 10000,
  highQuantityApprovalThresholdUnits: 15,
  requirePhotoForMajorOrCriticalDamage: true,
  requirePhotoAboveValueBdt: 5000,
  preventSelfApproval: true,
  defaultCostBasisPolicy: 'Acquisition Cost (Wholesale/Purchase)',
  autoFlagHighRiskLocations: true,
  warehouses: [
    'Dhaka Central Fulfillment Hub (Tejgaon)',
    'Uttara Sector-7 Dispatch Center',
    'Chattogram Agrabad Regional Hub',
    'Narayanganj Apparel Storage Zone',
    'Mirpur Returns & QC Quarantine Bay',
  ],
  customReasonCodes: [
    {
      id: 'rc_loss_1',
      incidentType: 'Loss',
      code: 'LOSS-COURIER-HUB',
      labelEn: 'Courier Sorting Hub Misrouting / Missing Parcel',
      labelBn: 'কুরিয়ার সর্টিং হাবে পার্সেল মিসিং',
      requiresPhotoEvidence: false,
      requiresManagerApproval: true,
      active: true,
    },
    {
      id: 'rc_loss_2',
      incidentType: 'Loss',
      code: 'LOSS-SHORT-RCV',
      labelEn: 'Supplier Master Carton Short Shipment',
      labelBn: 'সাপ্লায়ার মাস্টার কার্টনে পণ্য কম প্রাপ্তি',
      requiresPhotoEvidence: true,
      requiresManagerApproval: true,
      active: true,
    },
    {
      id: 'rc_dmg_1',
      incidentType: 'Damage',
      code: 'DMG-MONSOON-DAMP',
      labelEn: 'Transit Moisture / Rain Seepage Damage',
      labelBn: 'পরিবহনকালে বৃষ্টি বা আর্দ্রতায় ক্ষতিগ্রস্ত',
      requiresPhotoEvidence: true,
      requiresManagerApproval: false,
      active: true,
    },
    {
      id: 'rc_dmg_2',
      incidentType: 'Damage',
      code: 'DMG-CUST-RET-TORN',
      labelEn: 'Customer Return Seal Broken / Fabric Torn',
      labelBn: 'কাস্টমার রিটার্নে সিল ভাঙা বা কাপড় ছেঁড়া',
      requiresPhotoEvidence: true,
      requiresManagerApproval: true,
      active: true,
    },
  ],
  rolePermissions: [
    {
      role: 'Admin',
      canCreateDraft: true,
      canSubmitIncident: true,
      canUploadEvidence: true,
      canInvestigate: true,
      canApproveStandard: true,
      canApproveHighValue: true,
      canPostStockAdjustment: true,
      canReverseStockAdjustment: true,
      canManageClaims: true,
      canRecordSettlement: true,
      canCloseOrReopen: true,
      canManageSettings: true,
    },
    {
      role: 'Manager',
      canCreateDraft: true,
      canSubmitIncident: true,
      canUploadEvidence: true,
      canInvestigate: true,
      canApproveStandard: true,
      canApproveHighValue: false,
      canPostStockAdjustment: true,
      canReverseStockAdjustment: false,
      canManageClaims: true,
      canRecordSettlement: true,
      canCloseOrReopen: true,
      canManageSettings: false,
    },
    {
      role: 'Moderator',
      canCreateDraft: true,
      canSubmitIncident: true,
      canUploadEvidence: true,
      canInvestigate: true,
      canApproveStandard: false,
      canApproveHighValue: false,
      canPostStockAdjustment: false,
      canReverseStockAdjustment: false,
      canManageClaims: true,
      canRecordSettlement: false,
      canCloseOrReopen: false,
      canManageSettings: false,
    },
    {
      role: 'Staff',
      canCreateDraft: true,
      canSubmitIncident: true,
      canUploadEvidence: true,
      canInvestigate: false,
      canApproveStandard: false,
      canApproveHighValue: false,
      canPostStockAdjustment: false,
      canReverseStockAdjustment: false,
      canManageClaims: false,
      canRecordSettlement: false,
      canCloseOrReopen: false,
      canManageSettings: false,
    },
  ],
};

export interface LossDamageWorkspaceState {
  incidents: LossDamageIncident[];
  adjustments: StockAdjustmentRecord[];
  claims: ExternalCompensationClaim[];
  auditLogs: LossDamageAuditEntry[];
  settings: LossDamageSettingsConfig;
}

const STORAGE_KEY_PREFIX = 'kenax_loss_damage_workspace_v1_';

function isLegacyFakeWorkspaceRecord(id: string | undefined): boolean {
  const s = String(id || '');
  return /^inc_100[1-4]$/.test(s) || s.includes('_seed_');
}

export function buildSeedLossDamageWorkspace(
  _resellerId: string,
  _sellerName: string,
  _catalogProducts: any[] = []
): LossDamageWorkspaceState {
  return {
    incidents: [],
    adjustments: [],
    claims: [],
    auditLogs: [],
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
  };
}

export function loadLossDamageWorkspace(
  resellerId: string,
  sellerName: string,
  catalogProducts: any[] = []
): LossDamageWorkspaceState {
  const key = `${STORAGE_KEY_PREFIX}${resellerId || 'default'}`;
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.incidents)) {
        const incidents = parsed.incidents.filter((x: any) => !isLegacyFakeWorkspaceRecord(x?.id));
        const adjustments = Array.isArray(parsed.adjustments)
          ? parsed.adjustments.filter((x: any) => !isLegacyFakeWorkspaceRecord(x?.id) && !isLegacyFakeWorkspaceRecord(x?.incidentId))
          : [];
        const claims = Array.isArray(parsed.claims)
          ? parsed.claims.filter((x: any) => !isLegacyFakeWorkspaceRecord(x?.id) && !isLegacyFakeWorkspaceRecord(x?.incidentId))
          : [];
        const auditLogs = Array.isArray(parsed.auditLogs)
          ? parsed.auditLogs.filter((x: any) => !isLegacyFakeWorkspaceRecord(x?.id) && !isLegacyFakeWorkspaceRecord(x?.incidentId))
          : [];
        const cleaned: LossDamageWorkspaceState = {
          incidents,
          adjustments,
          claims,
          auditLogs,
          settings: parsed.settings || DEFAULT_LOSS_DAMAGE_SETTINGS,
        };
        if (
          incidents.length !== parsed.incidents.length ||
          adjustments.length !== (Array.isArray(parsed.adjustments) ? parsed.adjustments.length : 0) ||
          claims.length !== (Array.isArray(parsed.claims) ? parsed.claims.length : 0) ||
          auditLogs.length !== (Array.isArray(parsed.auditLogs) ? parsed.auditLogs.length : 0)
        ) {
          saveLossDamageWorkspace(resellerId, cleaned);
        }
        return cleaned;
      }
    }
  } catch {
    // Fallback to clean empty state
  }
  return buildSeedLossDamageWorkspace(resellerId, sellerName, catalogProducts);
}

export function saveLossDamageWorkspace(
  resellerId: string,
  state: LossDamageWorkspaceState
): void {
  const key = `${STORAGE_KEY_PREFIX}${resellerId || 'default'}`;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}
