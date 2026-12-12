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

export function buildSeedLossDamageWorkspace(
  resellerId: string,
  sellerName: string,
  catalogProducts: any[] = []
): LossDamageWorkspaceState {
  const now = new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const p1 = catalogProducts[0] || {
    id: 'prod_101',
    title: 'Royal Navy Embroidered Premium Panjabi',
    sku: 'KNX-PNJ-001',
    category: "Men's Apparel",
    brandName: 'Aarong Heritage',
    wholesaleCostBdt: 1450,
    sellingPriceBdt: 2250,
    stockQuantity: 48,
  };
  const p2 = catalogProducts[1] || {
    id: 'prod_102',
    title: 'ANC Pro Wireless Studio Headphones',
    sku: 'KNX-AUD-204',
    category: 'Electronics & Audio',
    brandName: 'SoundCore BD',
    wholesaleCostBdt: 2800,
    sellingPriceBdt: 3990,
    stockQuantity: 32,
  };
  const p3 = catalogProducts[2] || {
    id: 'prod_103',
    title: 'Artisanal Jamdani Silk Festive Saree',
    sku: 'KNX-JAM-309',
    category: "Women's Ethnic",
    brandName: 'Tangail Weaves',
    wholesaleCostBdt: 3600,
    sellingPriceBdt: 5200,
    stockQuantity: 25,
  };
  const p4 = catalogProducts[3] || {
    id: 'prod_104',
    title: 'Organic Saffron & Vitamin C Glow Serum 50ml',
    sku: 'KNX-SKN-412',
    category: 'Beauty & Skincare',
    brandName: 'PureGlow Organics',
    wholesaleCostBdt: 680,
    sellingPriceBdt: 1150,
    stockQuantity: 90,
  };

  const c1 = Number(p1.privatePurchaseCostBdt || p1.wholesaleCostBdt || 1450);
  const c2 = Number(p2.privatePurchaseCostBdt || p2.wholesaleCostBdt || 2800);
  const c3 = Number(p3.privatePurchaseCostBdt || p3.wholesaleCostBdt || 3600);
  const c4 = Number(p4.privatePurchaseCostBdt || p4.wholesaleCostBdt || 680);

  const incidents: LossDamageIncident[] = [
    {
      id: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      resellerId,
      sellerName,
      incidentType: 'Loss',
      incidentDate: `${currentMonthPrefix}-04`,
      discoveryDate: `${currentMonthPrefix}-05`,
      reportSubmissionDate: `${currentMonthPrefix}-05`,
      status: 'Recovery in Progress',
      priority: 'High',
      reportedBy: 'Tanvir Ahmed (Fulfillment Lead)',
      reportedByUserId: 'usr_staff_tanvir',
      reportedByRole: 'Manager',
      departmentOrTeam: 'Outbound Dispatch & Courier Handover',
      relatedOrderId: 'ORD-90241',
      relatedPurchaseId: 'PO-2026-088',
      relatedExternalPartyType: 'Courier Company',
      relatedExternalPartyId: 'cour_steadfast',
      relatedExternalPartyName: 'Steadfast Courier Ltd.',
      warehouseLocation: 'Dhaka Central Fulfillment Hub (Tejgaon)',
      internalReferenceNumber: 'REF-L-2601',
      createdTimestamp: `${currentMonthPrefix}-05T09:30:00.000Z`,
      updatedTimestamp: `${currentMonthPrefix}-06T14:20:00.000Z`,
      productId: String(p1.id),
      productName: p1.title,
      sku: p1.sku || 'KNX-PNJ-001',
      barcode: '8941100201928',
      category: p1.category || "Men's Apparel",
      brand: p1.brandName || 'Aarong Heritage',
      hasVariants: true,
      variant: 'Size L · Royal Navy',
      color: 'Royal Navy',
      size: 'L',
      model: 'Festive Edition 2026',
      batchOrLotNumber: 'BATCH-PNJ-02',
      expiryDate: '',
      serialNumber: 'SN-PNJ-8821..8824',
      productOwner: sellerName,
      stockOwnershipType: 'Own Stock',
      storageLocation: 'Aisle B · Rack 04 · Bin 12',
      relatedInventoryRecordId: `INV-${p1.id}`,
      quantityAffected: 4,
      unitOfMeasurement: 'pcs',
      availableStockBeforeIncident: Number(p1.stockQuantity || 48) + 4,
      quantityConfirmedLostOrDamaged: 4,
      quantityRecoveredOrFound: 1,
      quantitySalvageable: 0,
      quantityUnsellable: 3,
      quantityPendingInspection: 0,
      expectedRemainingStock: Number(p1.stockQuantity || 48),
      authorizedStockException: false,
      stockExceptionExplanation: '',
      lossCategory: 'Lost by Courier',
      lastKnownLocation: 'Tejgaon Hub Dispatch Bay 2',
      lastKnownDateTime: `${currentMonthPrefix}-04 18:15`,
      discoveredDateTime: `${currentMonthPrefix}-05 11:00`,
      lastRecordedStockCount: 52,
      physicalStockCount: 48,
      stockDiscrepancy: 4,
      relatedOrderOrShipment: 'ORD-90241 / MANIFEST-774',
      courierCompany: 'Steadfast Courier Ltd.',
      trackingNumber: 'SF-BD-9981204',
      supplierDealerPartnerRef: 'COUR-CLAIM-401',
      possibleCause: 'Multi-parcel sack torn during courier hub sorting; 1 unit recovered at Motijheel hub, 3 units unlocated.',
      suspectedTheft: false,
      suspectedTheftStatus: 'Not Applicable',
      securityCctvReference: 'CCTV-CAM04-20260304-1815',
      investigationNotes: 'Manifest signed by courier pickup rider. Steadfast accepted liability for 3 missing units.',
      witnessesOrStaff: 'Md. Rakib (Dispatch Supervisor)',
      recoveryAttempts: 'Hub scan sweep completed across Tejgaon and Motijheel sorting hubs.',
      policeOrGdReference: '',
      finalInvestigationResult: 'Confirmed transit loss under courier custody (3 net units lost, 1 unit found).',
      evidenceAttachments: [
        {
          id: 'ev_101',
          fileName: 'signed_courier_manifest_774.jpg',
          fileUrl: '/assets/aistudio/image_be1b3c36.png',
          attachmentType: 'Courier Proof',
          uploadTimestamp: `${currentMonthPrefix}-05T09:40:00.000Z`,
          uploadedBy: 'Tanvir Ahmed',
          uploadedByRole: 'Manager',
          relatedIncidentId: 'inc_1001',
          notes: 'Signed handover sheet with rider stamp.',
        },
      ],
      unitCostAtIncidentBdt: c1,
      retailPriceReferenceBdt: Number(p1.sellingPriceBdt || 2250),
      historicalCostMissingFlag: false,
      estimatedProductCostLossBdt: 3 * c1,
      estimatedRepairCostBdt: 0,
      estimatedReplacementCostBdt: 0,
      estimatedSalvageValueBdt: 0,
      reviewedLossBdt: 3 * c1,
      approvedFinancialLossBdt: 3 * c1,
      actualRecoveryReceivedBdt: 2500,
      pendingRecoveryClaimBdt: Math.max(0, 3 * c1 - 2500),
      outstandingRecoveryBdt: Math.max(0, 3 * c1 - 2500),
      estimatedNetLossBdt: Math.max(0, 3 * c1 - 2500),
      financialNotes: 'Valued at acquisition unit cost. Partial courier compensation BDT 2,500 received via settlement ref.',
      responsibleParty: 'Courier Company',
      responsiblePersonOrEntityName: 'Steadfast Courier Ltd.',
      externalPartyReference: 'CLM-2026-501',
      claimEligible: true,
      claimStatus: 'Partially Settled',
      compensationType: 'Cash Refund',
      expectedRecoveryAmountBdt: 3 * c1,
      actualRecoveredAmountBdt: 2500,
      recoveryDate: `${currentMonthPrefix}-07`,
      recoveryReference: 'TRX-SF-88912',
      settlementStatus: 'Partially Settled',
      recoveryNotes: 'First installment BDT 2,500 settled; remaining balance scheduled in next COD payout cycle.',
      reviewedBy: 'Nusrat Jahan (Operations Admin)',
      reviewedByUserId: 'usr_admin_nusrat',
      reviewedAt: `${currentMonthPrefix}-05T15:00:00.000Z`,
      reviewComments: 'Verified dispatch CCTV and courier manifest.',
      approvedOrRejectedBy: 'Nusrat Jahan (Operations Admin)',
      approvedOrRejectedByUserId: 'usr_admin_nusrat',
      approvedOrRejectedAt: `${currentMonthPrefix}-05T16:30:00.000Z`,
      approvalOrRejectionReason: 'Approved for 3 net lost units write-off and courier recovery claim.',
      stockAdjusted: true,
      stockAdjustmentId: 'ADJ-2026-1001',
      targetStockState: 'Written Off',
    },
    {
      id: 'inc_1002',
      incidentNumber: 'INC-2026-1002',
      resellerId,
      sellerName,
      incidentType: 'Damage',
      incidentDate: `${currentMonthPrefix}-08`,
      discoveryDate: `${currentMonthPrefix}-08`,
      reportSubmissionDate: `${currentMonthPrefix}-08`,
      status: 'Awaiting Approval',
      priority: 'Critical',
      reportedBy: 'Sabbir Hossain (QC Inspector)',
      reportedByUserId: 'usr_staff_sabbir',
      reportedByRole: 'Staff',
      departmentOrTeam: 'Inbound Receiving & Quality Control',
      relatedOrderId: '',
      relatedPurchaseId: 'PO-2026-114',
      relatedExternalPartyType: 'Supplier',
      relatedExternalPartyId: 'sup_soundcore',
      relatedExternalPartyName: 'SoundCore Electronics Distribution BD',
      warehouseLocation: 'Mirpur Returns & QC Quarantine Bay',
      internalReferenceNumber: 'REF-D-2602',
      createdTimestamp: `${currentMonthPrefix}-08T11:15:00.000Z`,
      updatedTimestamp: `${currentMonthPrefix}-08T14:00:00.000Z`,
      productId: String(p2.id),
      productName: p2.title,
      sku: p2.sku || 'KNX-AUD-204',
      barcode: '8941100994120',
      category: p2.category || 'Electronics & Audio',
      brand: p2.brandName || 'SoundCore BD',
      hasVariants: true,
      variant: 'Matte Black · Bluetooth 5.3',
      color: 'Matte Black',
      size: 'Standard',
      model: 'ANC-PRO-X2',
      batchOrLotNumber: 'LOT-SC-2026Q1',
      expiryDate: '',
      serialNumber: 'SC-99012A..SC-99016A',
      productOwner: 'SoundCore Electronics Distribution BD',
      stockOwnershipType: 'Supplier Stock',
      storageLocation: 'Mirpur Quarantine Bay · Shelf Q2',
      relatedInventoryRecordId: `INV-${p2.id}`,
      quantityAffected: 5,
      unitOfMeasurement: 'pcs',
      availableStockBeforeIncident: Number(p2.stockQuantity || 32),
      quantityConfirmedLostOrDamaged: 5,
      quantityRecoveredOrFound: 0,
      quantitySalvageable: 2,
      quantityUnsellable: 3,
      quantityPendingInspection: 0,
      expectedRemainingStock: Math.max(0, Number(p2.stockQuantity || 32) - 5),
      authorizedStockException: false,
      stockExceptionExplanation: '',
      damageCategory: 'Cracked',
      damageSeverity: 'Major',
      damageDiscoveryLocation: 'Inbound Dock 1 — Master Carton Unpacking',
      damageStage: 'During Receiving',
      damageCause: 'Outer supplier master carton crushed under heavy pallet load during supplier transport.',
      productCondition: '3 units have cracked headband hinges and PCB fracture; 2 units have minor box & ear-cup scuffs.',
      repairability: 'Partially Repairable',
      salvageability: 'Parts Salvageable',
      qualityInspectionResult: 'Failed - Quarantine',
      warrantyEligibility: true,
      returnEligibility: true,
      recommendedResolution: 'Return to Supplier or Dealer',
      inspectionNotes: '2 units can be re-housed or returned for credit; 3 units require full supplier replacement.',
      evidenceAttachments: [
        {
          id: 'ev_102',
          fileName: 'crushed_master_carton_anc_headphones.png',
          fileUrl: '/assets/aistudio/Screenshot_72_b4ea123e.png',
          attachmentType: 'Damaged Parts Photos',
          uploadTimestamp: `${currentMonthPrefix}-08T11:25:00.000Z`,
          uploadedBy: 'Sabbir Hossain',
          uploadedByRole: 'Staff',
          relatedIncidentId: 'inc_1002',
          notes: 'Cracked hinge assembly and crushed corner of Lot SC-2026Q1.',
        },
      ],
      unitCostAtIncidentBdt: c2,
      retailPriceReferenceBdt: Number(p2.sellingPriceBdt || 3990),
      historicalCostMissingFlag: false,
      estimatedProductCostLossBdt: 5 * c2,
      estimatedRepairCostBdt: 1200,
      estimatedReplacementCostBdt: 0,
      estimatedSalvageValueBdt: 2400,
      reviewedLossBdt: 5 * c2 + 1200 - 2400,
      approvedFinancialLossBdt: 0,
      actualRecoveryReceivedBdt: 0,
      pendingRecoveryClaimBdt: 5 * c2,
      outstandingRecoveryBdt: 5 * c2,
      estimatedNetLossBdt: Math.max(0, 5 * c2 + 1200 - 2400),
      financialNotes: 'Awaiting Manager/Admin approval before posting Quarantine stock movement and supplier debit claim.',
      responsibleParty: 'Supplier',
      responsiblePersonOrEntityName: 'SoundCore Electronics Distribution BD',
      externalPartyReference: 'CLM-2026-502',
      claimEligible: true,
      claimStatus: 'Submitted',
      compensationType: 'Credit Note',
      expectedRecoveryAmountBdt: 5 * c2,
      actualRecoveredAmountBdt: 0,
      recoveryDate: '',
      recoveryReference: '',
      settlementStatus: 'Pending',
      recoveryNotes: 'Supplier RMA claim submitted with unboxing inspection report.',
      reviewedBy: 'Tanvir Ahmed (Fulfillment Lead)',
      reviewedByUserId: 'usr_staff_tanvir',
      reviewedAt: `${currentMonthPrefix}-08T13:50:00.000Z`,
      reviewComments: 'Inspection verified. Escalated to Admin for High-Value Approval (> BDT 10,000).',
      stockAdjusted: false,
      targetStockState: 'Quarantined',
    },
    {
      id: 'inc_1003',
      incidentNumber: 'INC-2026-1003',
      resellerId,
      sellerName,
      incidentType: 'Damage',
      incidentDate: `${currentMonthPrefix}-10`,
      discoveryDate: `${currentMonthPrefix}-10`,
      reportSubmissionDate: `${currentMonthPrefix}-10`,
      status: 'Approved',
      priority: 'Medium',
      reportedBy: 'Farhana Akter (Warehouse Associate)',
      reportedByUserId: 'usr_staff_farhana',
      reportedByRole: 'Staff',
      departmentOrTeam: 'Apparel Storage & Packing',
      relatedOrderId: 'ORD-90318',
      relatedPurchaseId: 'PO-2026-095',
      relatedExternalPartyType: '',
      relatedExternalPartyId: '',
      relatedExternalPartyName: '',
      warehouseLocation: 'Narayanganj Apparel Storage Zone',
      internalReferenceNumber: 'REF-D-2603',
      createdTimestamp: `${currentMonthPrefix}-10T10:00:00.000Z`,
      updatedTimestamp: `${currentMonthPrefix}-10T16:45:00.000Z`,
      productId: String(p3.id),
      productName: p3.title,
      sku: p3.sku || 'KNX-JAM-309',
      barcode: '8941100553011',
      category: p3.category || "Women's Ethnic",
      brand: p3.brandName || 'Tangail Weaves',
      hasVariants: true,
      variant: 'Crimson Gold · 12 Haat',
      color: 'Crimson Gold',
      size: '12 Haat',
      model: 'Bridal Jamdani',
      batchOrLotNumber: 'LOT-JAM-19',
      expiryDate: '',
      serialNumber: 'SN-JAM-309-B',
      productOwner: sellerName,
      stockOwnershipType: 'Own Stock',
      storageLocation: 'Vault A · Silk Rack 02',
      relatedInventoryRecordId: `INV-${p3.id}`,
      quantityAffected: 2,
      unitOfMeasurement: 'pcs',
      availableStockBeforeIncident: Number(p3.stockQuantity || 25),
      quantityConfirmedLostOrDamaged: 2,
      quantityRecoveredOrFound: 0,
      quantitySalvageable: 1,
      quantityUnsellable: 1,
      quantityPendingInspection: 0,
      expectedRemainingStock: Math.max(0, Number(p3.stockQuantity || 25) - 2),
      authorizedStockException: false,
      stockExceptionExplanation: '',
      damageCategory: 'Water Damage',
      damageSeverity: 'Moderate',
      damageDiscoveryLocation: 'Narayanganj Zone — Pre-Packing Table 3',
      damageStage: 'During Storage',
      damageCause: 'AC condensation drip near Rack 02 stained outer border of 2 sarees.',
      productCondition: '1 saree border restorable via dry-cleaning; 1 saree has permanent dye bleed.',
      repairability: 'Partially Repairable',
      salvageability: 'Fully Salvageable',
      qualityInspectionResult: 'Passed for Discounted Sale',
      warrantyEligibility: false,
      returnEligibility: false,
      recommendedResolution: 'Move to Damaged Inventory',
      inspectionNotes: 'Approved to move 2 units from Sellable to Damaged stock state.',
      evidenceAttachments: [
        {
          id: 'ev_103',
          fileName: 'jamdani_moisture_stain_inspection.png',
          fileUrl: '/assets/aistudio/image_be1b3c36.png',
          attachmentType: 'Product Photos',
          uploadTimestamp: `${currentMonthPrefix}-10T10:12:00.000Z`,
          uploadedBy: 'Farhana Akter',
          uploadedByRole: 'Staff',
          relatedIncidentId: 'inc_1003',
          notes: 'Border stain photo before dry-cleaning.',
        },
      ],
      unitCostAtIncidentBdt: c3,
      retailPriceReferenceBdt: Number(p3.sellingPriceBdt || 5200),
      historicalCostMissingFlag: false,
      estimatedProductCostLossBdt: 2 * c3,
      estimatedRepairCostBdt: 600,
      estimatedReplacementCostBdt: 0,
      estimatedSalvageValueBdt: 2200,
      reviewedLossBdt: 2 * c3 + 600 - 2200,
      approvedFinancialLossBdt: 2 * c3 + 600 - 2200,
      actualRecoveryReceivedBdt: 0,
      pendingRecoveryClaimBdt: 0,
      outstandingRecoveryBdt: 0,
      estimatedNetLossBdt: Math.max(0, 2 * c3 + 600 - 2200),
      financialNotes: 'Internal storage incident. Approved net loss after salvage value BDT 2,200.',
      responsibleParty: 'Warehouse or Storage',
      responsiblePersonOrEntityName: 'Narayanganj Facility Maintenance Team',
      externalPartyReference: '',
      claimEligible: false,
      claimStatus: 'No Claim',
      compensationType: 'None',
      expectedRecoveryAmountBdt: 0,
      actualRecoveredAmountBdt: 0,
      recoveryDate: '',
      recoveryReference: '',
      settlementStatus: 'Not Applicable',
      recoveryNotes: 'AC drain line repaired by facility team.',
      reviewedBy: 'Tanvir Ahmed (Fulfillment Lead)',
      reviewedByUserId: 'usr_staff_tanvir',
      reviewedAt: `${currentMonthPrefix}-10T14:20:00.000Z`,
      reviewComments: 'Confirmed internal storage damage.',
      approvedOrRejectedBy: 'Nusrat Jahan (Operations Admin)',
      approvedOrRejectedByUserId: 'usr_admin_nusrat',
      approvedOrRejectedAt: `${currentMonthPrefix}-10T16:45:00.000Z`,
      approvalOrRejectionReason: 'Approved. Ready for Stock Adjustment posting to Damaged state.',
      stockAdjusted: false,
      targetStockState: 'Damaged',
    },
    {
      id: 'inc_1004',
      incidentNumber: 'INC-2026-1004',
      resellerId,
      sellerName,
      incidentType: 'Loss',
      incidentDate: `${currentMonthPrefix}-11`,
      discoveryDate: `${currentMonthPrefix}-12`,
      reportSubmissionDate: `${currentMonthPrefix}-12`,
      status: 'Investigation Required',
      priority: 'High',
      reportedBy: 'Mahmudul Hasan (Inventory Auditor)',
      reportedByUserId: 'usr_staff_mahmud',
      reportedByRole: 'Moderator',
      departmentOrTeam: 'Weekly Cycle Count & Audit',
      relatedOrderId: '',
      relatedPurchaseId: 'PO-2026-120',
      relatedExternalPartyType: 'Dealer',
      relatedExternalPartyId: 'dlr_pureglow',
      relatedExternalPartyName: 'PureGlow Regional Dealer (Uttara)',
      warehouseLocation: 'Uttara Sector-7 Dispatch Center',
      internalReferenceNumber: 'REF-L-2604',
      createdTimestamp: `${currentMonthPrefix}-12T08:45:00.000Z`,
      updatedTimestamp: `${currentMonthPrefix}-12T11:30:00.000Z`,
      productId: String(p4.id),
      productName: p4.title,
      sku: p4.sku || 'KNX-SKN-412',
      barcode: '8941100771209',
      category: p4.category || 'Beauty & Skincare',
      brand: p4.brandName || 'PureGlow Organics',
      hasVariants: false,
      variant: '50ml Dropper Bottle',
      color: 'Amber Glass',
      size: '50ml',
      model: 'Glow-C-50',
      batchOrLotNumber: 'BATCH-PG-09',
      expiryDate: '2027-08-30',
      serialNumber: '',
      productOwner: sellerName,
      stockOwnershipType: 'Dealer Stock',
      storageLocation: 'Uttara Cold Shelf C1',
      relatedInventoryRecordId: `INV-${p4.id}`,
      quantityAffected: 6,
      unitOfMeasurement: 'bottles',
      availableStockBeforeIncident: Number(p4.stockQuantity || 90),
      quantityConfirmedLostOrDamaged: 6,
      quantityRecoveredOrFound: 0,
      quantitySalvageable: 0,
      quantityUnsellable: 6,
      quantityPendingInspection: 6,
      expectedRemainingStock: Math.max(0, Number(p4.stockQuantity || 90) - 6),
      authorizedStockException: false,
      stockExceptionExplanation: '',
      lossCategory: 'Stock Count Discrepancy',
      lastKnownLocation: 'Uttara Cold Shelf C1',
      lastKnownDateTime: `${currentMonthPrefix}-10 20:00`,
      discoveredDateTime: `${currentMonthPrefix}-12 08:30`,
      lastRecordedStockCount: 90,
      physicalStockCount: 84,
      stockDiscrepancy: 6,
      relatedOrderOrShipment: 'CYCLE-CNT-2026-W11',
      courierCompany: '',
      trackingNumber: '',
      supplierDealerPartnerRef: 'DLR-PG-88',
      possibleCause: 'Unaccounted discrepancy between cycle count and dispatch scan logs; checking night-shift packing CCTV.',
      suspectedTheft: true,
      suspectedTheftStatus: 'Under Neutral Investigation',
      securityCctvReference: 'CCTV-UTT-CAM02-W11',
      investigationNotes: 'Neutral investigation active. Reviewing barcode scanner logs and access badge timestamps before drawing conclusions.',
      witnessesOrStaff: 'Cycle Count Team B',
      recoveryAttempts: 'Re-counting adjacent skincare bins and checking unmanifested return totes.',
      policeOrGdReference: '',
      finalInvestigationResult: '',
      evidenceAttachments: [
        {
          id: 'ev_104',
          fileName: 'cycle_count_discrepancy_sheet_w11.png',
          fileUrl: '/assets/aistudio/Screenshot_72_b4ea123e.png',
          attachmentType: 'Stock Count Evidence',
          uploadTimestamp: `${currentMonthPrefix}-12T08:55:00.000Z`,
          uploadedBy: 'Mahmudul Hasan',
          uploadedByRole: 'Moderator',
          relatedIncidentId: 'inc_1004',
          notes: 'Signed physical count sheet showing 84 units vs 90 system stock.',
        },
      ],
      unitCostAtIncidentBdt: c4,
      retailPriceReferenceBdt: Number(p4.sellingPriceBdt || 1150),
      historicalCostMissingFlag: false,
      estimatedProductCostLossBdt: 6 * c4,
      estimatedRepairCostBdt: 0,
      estimatedReplacementCostBdt: 0,
      estimatedSalvageValueBdt: 0,
      reviewedLossBdt: 6 * c4,
      approvedFinancialLossBdt: 0,
      actualRecoveryReceivedBdt: 0,
      pendingRecoveryClaimBdt: 0,
      outstandingRecoveryBdt: 0,
      estimatedNetLossBdt: 6 * c4,
      financialNotes: 'Pending completion of neutral investigation.',
      responsibleParty: 'Internal Handling',
      responsiblePersonOrEntityName: 'Uttara Dispatch Shift Verification',
      externalPartyReference: '',
      claimEligible: false,
      claimStatus: 'No Claim',
      compensationType: 'None',
      expectedRecoveryAmountBdt: 0,
      actualRecoveredAmountBdt: 0,
      recoveryDate: '',
      recoveryReference: '',
      settlementStatus: 'Not Applicable',
      recoveryNotes: '',
      stockAdjusted: false,
      targetStockState: 'Written Off',
    },
  ];

  const adjustments: StockAdjustmentRecord[] = [
    {
      id: 'adj_seed_1',
      adjustmentNumber: 'ADJ-2026-1001',
      incidentId: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      incidentType: 'Loss',
      productId: String(p1.id),
      productName: p1.title,
      sku: p1.sku || 'KNX-PNJ-001',
      variant: 'Size L · Royal Navy',
      warehouseLocation: 'Dhaka Central Fulfillment Hub (Tejgaon)',
      quantityAdjusted: 3,
      unitOfMeasurement: 'pcs',
      previousSellableStock: Number(p1.stockQuantity || 48) + 3,
      newSellableStock: Number(p1.stockQuantity || 48),
      fromStockState: 'Sellable',
      toStockState: 'Written Off',
      dispositionOutcome: 'Write Off After Approval',
      reason: 'Approved write-off of 3 net lost units from courier sorting hub incident INC-2026-1001',
      approvedBy: 'Nusrat Jahan (Operations Admin)',
      postedBy: 'Nusrat Jahan (Operations Admin)',
      timestamp: `${currentMonthPrefix}-05T17:00:00.000Z`,
      isReversed: false,
    },
  ];

  const claims: ExternalCompensationClaim[] = [
    {
      id: 'clm_seed_1',
      claimNumber: 'CLM-2026-501',
      incidentId: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      productId: String(p1.id),
      productName: p1.title,
      partyType: 'Courier Company',
      partyId: 'cour_steadfast',
      partyName: 'Steadfast Courier Ltd.',
      claimAmountBdt: 3 * c1,
      compensationType: 'Cash Refund',
      evidenceSummary: 'Signed manifest #774 + Tejgaon hub CCTV timestamp',
      submissionDate: `${currentMonthPrefix}-05`,
      responseDate: `${currentMonthPrefix}-06`,
      claimStatus: 'Partially Settled',
      agreedCompensationBdt: 3 * c1,
      actualCompensationReceivedBdt: 2500,
      replacementUnitsReceived: 0,
      settlementReference: 'TRX-SF-88912',
      notes: 'BDT 2,500 received; remaining balance pending in next settlement batch.',
      createdBy: 'Tanvir Ahmed (Fulfillment Lead)',
      updatedAt: `${currentMonthPrefix}-07T12:00:00.000Z`,
    },
    {
      id: 'clm_seed_2',
      claimNumber: 'CLM-2026-502',
      incidentId: 'inc_1002',
      incidentNumber: 'INC-2026-1002',
      productId: String(p2.id),
      productName: p2.title,
      partyType: 'Supplier',
      partyId: 'sup_soundcore',
      partyName: 'SoundCore Electronics Distribution BD',
      claimAmountBdt: 5 * c2,
      compensationType: 'Credit Note',
      evidenceSummary: 'Inbound Dock 1 unboxing photos + QC inspection report',
      submissionDate: `${currentMonthPrefix}-08`,
      responseDate: '',
      claimStatus: 'Submitted',
      agreedCompensationBdt: 0,
      actualCompensationReceivedBdt: 0,
      replacementUnitsReceived: 0,
      settlementReference: '',
      notes: 'Submitted to supplier RMA desk; awaiting credit note confirmation.',
      createdBy: 'Sabbir Hossain (QC Inspector)',
      updatedAt: `${currentMonthPrefix}-08T14:10:00.000Z`,
    },
  ];

  const auditLogs: LossDamageAuditEntry[] = [
    {
      id: 'aud_seed_1',
      incidentId: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      actionType: 'Incident Created',
      newStatus: 'Submitted',
      actorId: 'usr_staff_tanvir',
      actorName: 'Tanvir Ahmed',
      actorRole: 'Manager',
      timestamp: `${currentMonthPrefix}-05T09:30:00.000Z`,
      summary: 'Reported Product Loss of 4 units (Royal Navy Embroidered Premium Panjabi) during courier transit.',
    },
    {
      id: 'aud_seed_2',
      incidentId: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      actionType: 'Approval Granted',
      previousStatus: 'Awaiting Approval',
      newStatus: 'Approved',
      actorId: 'usr_admin_nusrat',
      actorName: 'Nusrat Jahan',
      actorRole: 'Admin',
      timestamp: `${currentMonthPrefix}-05T16:30:00.000Z`,
      summary: 'Approved financial loss valuation and authorized write-off for 3 net lost units.',
    },
    {
      id: 'aud_seed_3',
      incidentId: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      actionType: 'Stock Adjustment Posted',
      previousStatus: 'Approved',
      newStatus: 'Stock Adjusted',
      actorId: 'usr_admin_nusrat',
      actorName: 'Nusrat Jahan',
      actorRole: 'Admin',
      timestamp: `${currentMonthPrefix}-05T17:00:00.000Z`,
      summary: 'Posted adjustment ADJ-2026-1001: 3 pcs moved from Sellable to Written Off.',
    },
    {
      id: 'aud_seed_4',
      incidentId: 'inc_1001',
      incidentNumber: 'INC-2026-1001',
      actionType: 'Compensation Received',
      previousStatus: 'Stock Adjusted',
      newStatus: 'Recovery in Progress',
      actorId: 'usr_admin_nusrat',
      actorName: 'Nusrat Jahan',
      actorRole: 'Admin',
      timestamp: `${currentMonthPrefix}-07T12:00:00.000Z`,
      summary: 'Recorded partial courier compensation of BDT 2,500 under ref TRX-SF-88912.',
    },
    {
      id: 'aud_seed_5',
      incidentId: 'inc_1002',
      incidentNumber: 'INC-2026-1002',
      actionType: 'Incident Created',
      newStatus: 'Awaiting Approval',
      actorId: 'usr_staff_sabbir',
      actorName: 'Sabbir Hossain',
      actorRole: 'Staff',
      timestamp: `${currentMonthPrefix}-08T11:15:00.000Z`,
      summary: 'Reported Major Product Damage of 5 units (ANC Pro Wireless Studio Headphones) during receiving.',
    },
    {
      id: 'aud_seed_6',
      incidentId: 'inc_1003',
      incidentNumber: 'INC-2026-1003',
      actionType: 'Approval Granted',
      previousStatus: 'Awaiting Approval',
      newStatus: 'Approved',
      actorId: 'usr_admin_nusrat',
      actorName: 'Nusrat Jahan',
      actorRole: 'Admin',
      timestamp: `${currentMonthPrefix}-10T16:45:00.000Z`,
      summary: 'Approved moderate water damage incident INC-2026-1003 for stock movement to Damaged inventory.',
    },
    {
      id: 'aud_seed_7',
      incidentId: 'inc_1004',
      incidentNumber: 'INC-2026-1004',
      actionType: 'Review Started',
      previousStatus: 'Submitted',
      newStatus: 'Investigation Required',
      actorId: 'usr_staff_mahmud',
      actorName: 'Mahmudul Hasan',
      actorRole: 'Moderator',
      timestamp: `${currentMonthPrefix}-12T11:30:00.000Z`,
      summary: 'Initiated neutral investigation for 6-unit stock count discrepancy at Uttara Sector-7 Dispatch Center.',
    },
  ];

  return {
    incidents,
    adjustments,
    claims,
    auditLogs,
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
        return {
          incidents: parsed.incidents,
          adjustments: Array.isArray(parsed.adjustments) ? parsed.adjustments : [],
          claims: Array.isArray(parsed.claims) ? parsed.claims : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          settings: parsed.settings || DEFAULT_LOSS_DAMAGE_SETTINGS,
        };
      }
    }
  } catch {
    // Fallback to seed state
  }
  const seeded = buildSeedLossDamageWorkspace(resellerId, sellerName, catalogProducts);
  saveLossDamageWorkspace(resellerId, seeded);
  return seeded;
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
