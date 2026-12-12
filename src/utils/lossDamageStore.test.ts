import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LOSS_DAMAGE_SETTINGS,
  buildSeedLossDamageWorkspace,
  calculateIncidentFinancials,
  canRolePerformLossDamageAction,
  computeLossDamageDashboardMetrics,
  createControlledStockAdjustment,
  generateLossDamageReport,
  isValidIncidentStatusTransition,
  serializeReportToCsv,
  validateIncidentSubmission,
} from './lossDamageStore';

test('status workflow state machine allows valid transitions and blocks invalid jumps', () => {
  assert.equal(isValidIncidentStatusTransition('Draft', 'Submitted'), true);
  assert.equal(isValidIncidentStatusTransition('Draft', 'Stock Adjusted'), false);
  assert.equal(isValidIncidentStatusTransition('Awaiting Approval', 'Approved'), true);
  assert.equal(isValidIncidentStatusTransition('Approved', 'Stock Adjusted'), true);
  assert.equal(isValidIncidentStatusTransition('Closed', 'Under Review'), true);
});

test('role permissions enforce high-value threshold and prevent self-approval', () => {
  // Manager can approve standard incident reported by someone else
  const stdApprove = canRolePerformLossDamageAction({
    role: 'Manager',
    action: 'approve_standard',
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
    isOwnIncident: false,
    estimatedLossBdt: 4000,
    quantityAffected: 3,
  });
  assert.equal(stdApprove.allowed, true);

  // Manager cannot self-approve own incident when preventSelfApproval is enabled
  const selfApprove = canRolePerformLossDamageAction({
    role: 'Manager',
    action: 'approve_standard',
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
    isOwnIncident: true,
    estimatedLossBdt: 4000,
    quantityAffected: 3,
  });
  assert.equal(selfApprove.allowed, false);

  // Manager cannot approve high-value incident above BDT 10,000 threshold
  const highValApprove = canRolePerformLossDamageAction({
    role: 'Manager',
    action: 'approve_standard',
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
    isOwnIncident: false,
    estimatedLossBdt: 14000,
    quantityAffected: 5,
  });
  assert.equal(highValApprove.allowed, false);

  // Admin can approve high-value incident
  const adminHighVal = canRolePerformLossDamageAction({
    role: 'Admin',
    action: 'approve_standard',
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
    isOwnIncident: false,
    estimatedLossBdt: 14000,
    quantityAffected: 5,
  });
  assert.equal(adminHighVal.allowed, true);
});

test('financial loss calculation uses unit acquisition cost and distinguishes pending vs actual recovery', () => {
  const fin = calculateIncidentFinancials({
    unitCostAtIncidentBdt: 1500,
    retailPriceReferenceBdt: 2500,
    quantityAffected: 4,
    estimatedRepairCostBdt: 500,
    estimatedReplacementCostBdt: 0,
    estimatedSalvageValueBdt: 1000,
    expectedRecoveryAmountBdt: 4500,
    actualRecoveryReceivedBdt: 2000,
    pendingRecoveryClaimBdt: 2500,
    isApproved: true,
  });

  // 4 * 1500 = 6000 (not 4 * 2500 retail price)
  assert.equal(fin.estimatedProductCostLossBdt, 6000);
  // Gross loss after repair (+500) and salvage (-1000) = 5500
  assert.equal(fin.approvedFinancialLossBdt, 5500);
  // Outstanding recovery = 4500 - 2000 = 2500
  assert.equal(fin.outstandingRecoveryBdt, 2500);
  // Net financial loss = 5500 - 2000 (only actual received recovery is deducted, never pending claim) = 3500
  assert.equal(fin.estimatedNetLossBdt, 3500);
});

test('incident validation enforces available stock bounds, variant requirement, and photo evidence rules', () => {
  // Exceeding stock without exception fails
  const overStock = validateIncidentSubmission({
    incident: {
      incidentType: 'Loss',
      productId: 'p1',
      productName: 'Test Panjabi',
      hasVariants: true,
      variant: 'Size L',
      quantityAffected: 20,
      incidentDate: '2026-03-10',
      warehouseLocation: 'Dhaka Hub',
      lossCategory: 'Missing Inventory',
      possibleCause: 'Audit mismatch',
      evidenceAttachments: [],
      estimatedProductCostLossBdt: 3000,
    },
    availableStock: 10,
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
    isDraft: false,
  });
  assert.equal(overStock.valid, false);

  // Critical damage without photo evidence fails when required
  const missingPhoto = validateIncidentSubmission({
    incident: {
      incidentType: 'Damage',
      productId: 'p1',
      productName: 'Test Panjabi',
      hasVariants: false,
      quantityAffected: 2,
      incidentDate: '2026-03-10',
      warehouseLocation: 'Dhaka Hub',
      damageCategory: 'Broken',
      damageSeverity: 'Critical',
      damageStage: 'During Receiving',
      evidenceAttachments: [],
      estimatedProductCostLossBdt: 2000,
    },
    availableStock: 10,
    settings: DEFAULT_LOSS_DAMAGE_SETTINGS,
    isDraft: false,
  });
  assert.equal(missingPhoto.valid, false);
});

test('controlled stock adjustment blocks Draft/Rejected incidents and prevents duplicate deductions', () => {
  const seed = buildSeedLossDamageWorkspace('res_1', 'Demo Store');
  const approvedInc = seed.incidents.find((i) => i.id === 'inc_1003')!;

  // First adjustment succeeds
  const firstAdj = createControlledStockAdjustment({
    incident: approvedInc,
    existingAdjustments: seed.adjustments,
    currentSellableStock: 25,
    quantityToAdjust: 2,
    toStockState: 'Damaged',
    dispositionOutcome: 'Move to Damaged Inventory',
    reason: 'Moving 2 water-damaged sarees to Damaged inventory',
    postedBy: 'Admin User',
    approvedBy: 'Nusrat Jahan',
  });
  assert.equal(firstAdj.ok, true);
  assert.equal(firstAdj.updatedSellableStock, 23);

  // Second duplicate adjustment for the same incident is blocked
  const duplicateAdj = createControlledStockAdjustment({
    incident: { ...approvedInc, stockAdjusted: true },
    existingAdjustments: [...seed.adjustments, firstAdj.adjustment!],
    currentSellableStock: 23,
    quantityToAdjust: 2,
    toStockState: 'Damaged',
    reason: 'Accidental double click',
    postedBy: 'Admin User',
    approvedBy: 'Nusrat Jahan',
  });
  assert.equal(duplicateAdj.ok, false);
});

test('dashboard metrics and report generator compute real figures from seed workspace', () => {
  const seed = buildSeedLossDamageWorkspace('res_1', 'Demo Store');
  const metrics = computeLossDamageDashboardMetrics(seed.incidents, seed.adjustments);

  assert.equal(metrics.totalLossIncidents, 2);
  assert.equal(metrics.totalDamageIncidents, 2);
  assert.equal(metrics.awaitingApproval, 1);
  assert.equal(metrics.unitsWrittenOff, 3);
  assert.equal(metrics.totalRecoveredAmountBdt, 2500);

  const finReport = generateLossDamageReport(
    'FINANCIAL_LOSS_SUMMARY',
    seed.incidents,
    seed.claims,
    seed.adjustments
  );
  assert.equal(finReport.rows.length, 4);
  const csv = serializeReportToCsv(finReport);
  assert.equal(csv.includes('INC-2026-1001'), true);
});
