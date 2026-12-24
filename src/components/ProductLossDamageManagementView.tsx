import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  Layers,
  Package,
  PackageMinus,
  PackageX,
  Plus,
  RefreshCw,
   RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  TrendingDown,
  Upload,
  UserCheck,
  Warehouse,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  AuditActionType,
  CompensationType,
  CustomReasonCode,
  DamageCategory,
  DamageDispositionOutcome,
  DamageSeverity,
  DamageStage,
  EvidenceAttachmentType,
  ExternalClaimPartyType,
  ExternalClaimStatus,
  ExternalCompensationClaim,
  IncidentEvidenceAttachment,
  IncidentPriority,
  IncidentStatus,
  IncidentType,
  LossCategory,
  LossDamageAuditEntry,
  LossDamageDashboardFilters,
  LossDamageIncident,
  LossDamageReportType,
  LossDamageSubTabKey,
  ResponsiblePartyType,
  StaffRoleType,
  StockAdjustmentRecord,
  StockOwnershipType,
  StockStateType,
} from '../types/lossDamage';
import {
  LOSS_DAMAGE_SUBTABS,
  calculateIncidentFinancials,
  canRolePerformLossDamageAction,
  computeLossDamageDashboardMetrics,
  createControlledStockAdjustment,
  filterLossDamageIncidents,
  generateLossDamageReport,
  isValidIncidentStatusTransition,
  loadLossDamageWorkspace,
  saveLossDamageWorkspace,
  serializeReportToCsv,
  validateIncidentSubmission,
} from '../utils/lossDamageStore';
import {
  RecoveryStatusType,
  UNIFIED_LOSS_DAMAGE_EVENT,
  loadUnifiedLossDamageStore,
  updateUnifiedDamageRecovery,
  updateUnifiedLostRecovery,
} from '../utils/productCustomerLossDamageSync';

export interface ProductLossDamageManagementViewProps {
  lang: 'en' | 'bn';
  resellerId: string;
  sellerName: string;
  currentUserId: string;
  currentUserName: string;
  initialRole?: StaffRoleType;
  activeSubTab: LossDamageSubTabKey;
  onSelectSubTab: (subTab: LossDamageSubTabKey) => void;
  catalogProducts: any[];
  storeOrders?: any[];
  onSyncProductStock?: (productId: string, newSellableStock: number, reason: string) => void;
  onShowNotice?: (type: 'success' | 'error', message: string) => void;
}

const LOSS_CATEGORIES: LossCategory[] = [
  'Missing Inventory',
  'Lost During Picking',
  'Lost During Packing',
  'Lost During Shipment',
  'Lost by Courier',
  'Lost During Return Handling',
  'Stock Count Discrepancy',
  'Unaccounted-for Stock',
  'Suspected Theft',
  'Supplier Short Delivery',
  'Other',
];

const DAMAGE_CATEGORIES: DamageCategory[] = [
  'Broken',
  'Cracked',
  'Scratched',
  'Torn',
  'Bent or Deformed',
  'Water Damage',
  'Burn or Heat Damage',
  'Electrical or Mechanical Failure',
  'Missing Parts',
  'Packaging Damage',
  'Expired Product',
  'Contaminated Product',
  'Defective Product',
  'Incorrect or Damaged Shipment',
  'Other',
];

const DAMAGE_STAGES: DamageStage[] = [
  'During Receiving',
  'During Storage',
  'During Picking',
  'During Packing',
  'Before Dispatch',
  'During Courier Transit',
  'During Delivery',
  'During Customer Return',
  'During Inspection',
  'Other',
];

const RESPONSIBLE_PARTIES: ResponsiblePartyType[] = [
  'Internal Handling',
  'Warehouse or Storage',
  'Packing Team',
  'Courier Company',
  'Supplier',
  'Dealer',
  'Dropshipping Partner',
  'Customer Return',
  'Unknown',
  'Other',
];

const ATTACHMENT_TYPES: EvidenceAttachmentType[] = [
  'Product Photos',
  'Packaging Photos',
  'Damaged Parts Photos',
  'Before-and-After Photos',
  'Stock Count Evidence',
  'Courier Proof',
  'Supplier, Dealer, or Partner Correspondence',
  'Inspection Reports',
  'Other Supporting Documents',
];

const DAMAGE_DISPOSITIONS: DamageDispositionOutcome[] = [
  'Move to Damaged Inventory',
  'Move to Quarantine',
  'Mark as Unsellable',
  'Send for Repair',
  'Return to Supplier or Dealer',
  'Retain as Salvageable Stock',
  'Write Off After Approval',
];

const REPORT_TYPES: Array<{ id: LossDamageReportType; labelEn: string; labelBn: string }> = [
  { id: 'PRODUCT_LOSS_REPORT', labelEn: '1. Product Loss Report', labelBn: '১. প্রোডাক্ট লস রিপোর্ট' },
  { id: 'PRODUCT_DAMAGE_REPORT', labelEn: '2. Product Damage Report', labelBn: '২. প্রোডাক্ট ড্যামেজ রিপোর্ট' },
  { id: 'LOSS_BY_PRODUCT', labelEn: '3. Loss by Product', labelBn: '৩. প্রোডাক্ট অনুযায়ী লস' },
  { id: 'DAMAGE_BY_PRODUCT', labelEn: '4. Damage by Product', labelBn: '৪. প্রোডাক্ট অনুযায়ী ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_VARIANT', labelEn: '5. Loss & Damage by Variant', labelBn: '৫. ভ্যারিয়েন্ট অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_CATEGORY', labelEn: '6. Loss & Damage by Category', labelBn: '৬. ক্যাটাগরি অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_SELLER', labelEn: '7. Loss & Damage by Seller', labelBn: '৭. সেলার অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_WAREHOUSE', labelEn: '8. Loss & Damage by Warehouse / Location', labelBn: '৮. ওয়্যারহাউস অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_SUPPLIER', labelEn: '9. Loss & Damage by Supplier', labelBn: '৯. সাপ্লায়ার অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_DEALER', labelEn: '10. Loss & Damage by Dealer', labelBn: '১০. ডিলার অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_PARTNER', labelEn: '11. Loss & Damage by Dropshipping Partner', labelBn: '১১. পার্টনার অনুযায়ী লস ও ড্যামেজ' },
  { id: 'LOSS_DAMAGE_BY_COURIER', labelEn: '12. Loss & Damage by Courier', labelBn: '১২. কুরিয়ার অনুযায়ী লস ও ড্যামেজ' },
  { id: 'FINANCIAL_LOSS_SUMMARY', labelEn: '13. Financial Loss Summary', labelBn: '১৩. আর্থিক ক্ষতির সারসংক্ষেপ' },
  { id: 'RECOVERY_COMPENSATION_REPORT', labelEn: '14. Recovery & Compensation Report', labelBn: '১৪. রিকভারি ও কম্পেনসেশন রিপোর্ট' },
  { id: 'WRITE_OFF_REPORT', labelEn: '15. Approved Inventory Write-Off Report', labelBn: '১৫. ইনভেন্টরি রাইট-অফ রিপোর্ট' },
  { id: 'SALVAGEABLE_REPAIRABLE_STOCK', labelEn: '16. Salvageable & Repairable Stock Report', labelBn: '১৬. মেরামত ও সালভেজযোগ্য স্টক' },
  { id: 'PENDING_INVESTIGATION_REPORT', labelEn: '17. Pending Investigation Report', labelBn: '১৭. পেন্ডিং ইনভেস্টিগেশন রিপোর্ট' },
  { id: 'MONTHLY_TREND_REPORT', labelEn: '18. Monthly Loss & Damage Trend Report', labelBn: '১৮. মাসিক লস ও ড্যামেজ ট্রেন্ড রিপোর্ট' },
];

function formatBdtValue(amount: number): string {
  return `৳${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}

export const ProductLossDamageManagementView: React.FC<ProductLossDamageManagementViewProps> = ({
  lang,
  resellerId,
  sellerName,
  currentUserId,
  currentUserName,
  initialRole = 'Admin',
  activeSubTab,
  onSelectSubTab,
  catalogProducts,
  storeOrders = [],
  onSyncProductStock,
  onShowNotice,
}) => {
  const [workspace, setWorkspace] = useState(() =>
    loadLossDamageWorkspace(resellerId, sellerName, catalogProducts)
  );
  const [activeRole, setActiveRole] = useState<StaffRoleType>(initialRole);
  const [localBanner, setLocalBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [unifiedSyncTick, setUnifiedSyncTick] = useState<number>(0);

  useEffect(() => {
    const onUnifiedSync = () => setUnifiedSyncTick((t) => t + 1);
    window.addEventListener(UNIFIED_LOSS_DAMAGE_EVENT, onUnifiedSync);
    return () => window.removeEventListener(UNIFIED_LOSS_DAMAGE_EVENT, onUnifiedSync);
  }, []);

  const unifiedStore = useMemo(() => loadUnifiedLossDamageStore(), [unifiedSyncTick]);

  // Sync workspace to localStorage whenever modified
  useEffect(() => {
    saveLossDamageWorkspace(resellerId, workspace);
  }, [resellerId, workspace]);

  const notify = (type: 'success' | 'error', text: string) => {
    setLocalBanner({ type, text });
    if (onShowNotice) onShowNotice(type, text);
  };

  const appendAudit = (
    entry: Omit<LossDamageAuditEntry, 'id' | 'timestamp' | 'actorId' | 'actorName' | 'actorRole'>
  ): LossDamageAuditEntry => ({
    ...entry,
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actorId: currentUserId || 'usr_current',
    actorName: currentUserName || 'Authorized User',
    actorRole: activeRole,
  });

  // ============================================================================
  // DASHBOARD & ALL INCIDENTS FILTERS
  // ============================================================================
  const [filters, setFilters] = useState<LossDamageDashboardFilters>({
    dateFrom: '',
    dateTo: '',
    incidentType: 'ALL',
    productId: 'ALL',
    variant: '',
    seller: 'ALL',
    warehouseLocation: 'ALL',
    responsibleParty: 'ALL',
    status: 'ALL',
    reportedBy: '',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIncidentModal, setSelectedIncidentModal] = useState<LossDamageIncident | null>(
    null
  );

  const filteredIncidents = useMemo(() => {
    const base = filterLossDamageIncidents(workspace.incidents, filters);
    if (!searchQuery.trim()) return base;
    const q = searchQuery.trim().toLowerCase();
    return base.filter(
      (i) =>
        i.incidentNumber.toLowerCase().includes(q) ||
        i.productName.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.warehouseLocation.toLowerCase().includes(q) ||
        i.reportedBy.toLowerCase().includes(q) ||
        (i.relatedOrderId || '').toLowerCase().includes(q)
    );
  }, [workspace.incidents, filters, searchQuery]);

  const dashboardMetrics = useMemo(
    () => computeLossDamageDashboardMetrics(filteredIncidents, workspace.adjustments),
    [filteredIncidents, workspace.adjustments]
  );

  // ============================================================================
  // SHARED INCIDENT REPORTING FORM STATE (FOR REPORT LOSS & REPORT DAMAGE)
  // ============================================================================
  const todayStr = new Date().toISOString().slice(0, 10);

  const getDefaultFormState = (type: IncidentType): Partial<LossDamageIncident> => {
    const firstProd = catalogProducts[0] || {
      id: 'prod_101',
      title: 'Royal Navy Embroidered Premium Panjabi',
      sku: 'KNX-PNJ-001',
      category: "Men's Apparel",
      brandName: 'Aarong Heritage',
      wholesaleCostBdt: 1450,
      sellingPriceBdt: 2250,
      stockQuantity: 48,
      ownershipType: 'RESELLER_OWNED',
      variants: 'M, L, XL',
    };
    const unitCost = Number(
      firstProd.privatePurchaseCostBdt || firstProd.wholesaleCostBdt || firstProd.buyingPriceBdt || 1450
    );
    const availStock = Number(firstProd.stockQuantity ?? 48);

    return {
      incidentType: type,
      incidentDate: todayStr,
      discoveryDate: todayStr,
      reportSubmissionDate: todayStr,
      priority: 'Medium',
      reportedBy: currentUserName || 'Store Operations Officer',
      reportedByUserId: currentUserId || 'usr_active',
      reportedByRole: activeRole,
      departmentOrTeam: type === 'Loss' ? 'Warehouse & Dispatch Audit' : 'Inbound QC & Receiving',
      relatedOrderId: '',
      relatedPurchaseId: '',
      relatedExternalPartyType: '',
      relatedExternalPartyId: '',
      relatedExternalPartyName: '',
      warehouseLocation:
        workspace.settings.warehouses[0] || 'Dhaka Central Fulfillment Hub (Tejgaon)',
      internalReferenceNumber: `REF-${type === 'Loss' ? 'L' : 'D'}-${Math.floor(1000 + Math.random() * 9000)}`,
      productId: String(firstProd.id),
      productName: firstProd.title || 'Catalog Product',
      sku: firstProd.sku || 'KNX-SKU-001',
      barcode: firstProd.barcode || '8941100201928',
      category: firstProd.category || 'Apparel',
      brand: firstProd.brandName || 'ZAVORA Verified',
      hasVariants: Boolean(firstProd.variants),
      variant: firstProd.variants ? String(firstProd.variants).split(',')[0].trim() : 'Standard',
      color: 'Standard',
      size: 'L',
      model: '2026 Series',
      batchOrLotNumber: 'BATCH-2026-Q1',
      expiryDate: '',
      serialNumber: '',
      productOwner: sellerName,
      stockOwnershipType:
        firstProd.ownershipType === 'MARKETPLACE_IMPORTED' ? 'Marketplace Stock' : 'Own Stock',
      storageLocation: 'Zone A · Rack 02 · Bin 05',
      relatedInventoryRecordId: `INV-${firstProd.id}`,
      quantityAffected: 1,
      unitOfMeasurement: 'pcs',
      availableStockBeforeIncident: availStock,
      quantityConfirmedLostOrDamaged: 1,
      quantityRecoveredOrFound: 0,
      quantitySalvageable: 0,
      quantityUnsellable: 1,
      quantityPendingInspection: 0,
      expectedRemainingStock: Math.max(0, availStock - 1),
      authorizedStockException: false,
      stockExceptionExplanation: '',
      // Loss specific
      lossCategory: 'Missing Inventory',
      lastKnownLocation: 'Tejgaon Hub Rack 02',
      lastKnownDateTime: `${todayStr} 10:00`,
      discoveredDateTime: `${todayStr} 14:30`,
      lastRecordedStockCount: availStock,
      physicalStockCount: Math.max(0, availStock - 1),
      stockDiscrepancy: 1,
      relatedOrderOrShipment: '',
      courierCompany: '',
      trackingNumber: '',
      supplierDealerPartnerRef: '',
      possibleCause: '',
      suspectedTheft: false,
      suspectedTheftStatus: 'Not Applicable',
      securityCctvReference: '',
      investigationNotes: '',
      witnessesOrStaff: '',
      recoveryAttempts: '',
      policeOrGdReference: '',
      finalInvestigationResult: '',
      // Damage specific
      damageCategory: 'Broken',
      damageSeverity: 'Moderate',
      damageDiscoveryLocation: 'Inbound Receiving Bay 1',
      damageStage: 'During Receiving',
      damageCause: '',
      productCondition: '',
      repairability: 'Partially Repairable',
      salvageability: 'Parts Salvageable',
      qualityInspectionResult: 'Pending Inspection',
      warrantyEligibility: false,
      returnEligibility: false,
      recommendedResolution: 'Move to Damaged Inventory',
      inspectionNotes: '',
      // Evidence
      evidenceAttachments: [],
      // Financials
      unitCostAtIncidentBdt: unitCost,
      retailPriceReferenceBdt: Number(firstProd.sellingPriceBdt || 2250),
      historicalCostMissingFlag: unitCost <= 0,
      estimatedProductCostLossBdt: unitCost,
      estimatedRepairCostBdt: 0,
      estimatedReplacementCostBdt: 0,
      estimatedSalvageValueBdt: 0,
      reviewedLossBdt: unitCost,
      approvedFinancialLossBdt: 0,
      actualRecoveryReceivedBdt: 0,
      pendingRecoveryClaimBdt: 0,
      outstandingRecoveryBdt: 0,
      estimatedNetLossBdt: unitCost,
      financialNotes: '',
      // Responsible party & recovery
      responsibleParty: 'Internal Handling',
      responsiblePersonOrEntityName: '',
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
    };
  };

  const [incidentForm, setIncidentForm] = useState<Partial<LossDamageIncident>>(() =>
    getDefaultFormState(activeSubTab === 'lossDamageReportDamage' ? 'Damage' : 'Loss')
  );
  const [formErrors, setFormErrors] = useState<string[]>([]);

  // Keep form incidentType aligned when switching between Report Loss and Report Damage tabs
  useEffect(() => {
    if (activeSubTab === 'lossDamageReportLoss' && incidentForm.incidentType !== 'Loss') {
      setIncidentForm((prev) => ({ ...prev, incidentType: 'Loss' }));
      setFormErrors([]);
    } else if (activeSubTab === 'lossDamageReportDamage' && incidentForm.incidentType !== 'Damage') {
      setIncidentForm((prev) => ({ ...prev, incidentType: 'Damage' }));
      setFormErrors([]);
    }
  }, [activeSubTab]);

  // Auto-recalculate financial figures whenever quantities or cost inputs change
  const calculatedFormFinancials = useMemo(
    () =>
      calculateIncidentFinancials({
        unitCostAtIncidentBdt: Number(incidentForm.unitCostAtIncidentBdt) || 0,
        retailPriceReferenceBdt: Number(incidentForm.retailPriceReferenceBdt) || 0,
        quantityAffected: Number(incidentForm.quantityAffected) || 0,
        estimatedRepairCostBdt: Number(incidentForm.estimatedRepairCostBdt) || 0,
        estimatedReplacementCostBdt: Number(incidentForm.estimatedReplacementCostBdt) || 0,
        estimatedSalvageValueBdt: Number(incidentForm.estimatedSalvageValueBdt) || 0,
        expectedRecoveryAmountBdt: Number(incidentForm.expectedRecoveryAmountBdt) || 0,
        actualRecoveryReceivedBdt: Number(incidentForm.actualRecoveryReceivedBdt) || 0,
        pendingRecoveryClaimBdt: Number(incidentForm.pendingRecoveryClaimBdt) || 0,
        isApproved: false,
      }),
    [
      incidentForm.unitCostAtIncidentBdt,
      incidentForm.retailPriceReferenceBdt,
      incidentForm.quantityAffected,
      incidentForm.estimatedRepairCostBdt,
      incidentForm.estimatedReplacementCostBdt,
      incidentForm.estimatedSalvageValueBdt,
      incidentForm.expectedRecoveryAmountBdt,
      incidentForm.actualRecoveryReceivedBdt,
      incidentForm.pendingRecoveryClaimBdt,
    ]
  );

  // Attachment staging state
  const [newAttachmentName, setNewAttachmentName] = useState('');
  const [newAttachmentType, setNewAttachmentType] =
    useState<EvidenceAttachmentType>('Product Photos');
  const [newAttachmentNotes, setNewAttachmentNotes] = useState('');

  const handleProductSelectInForm = (prodId: string) => {
    const found = catalogProducts.find((p) => String(p.id) === prodId);
    if (!found) return;
    const unitCost = Number(
      found.privatePurchaseCostBdt || found.wholesaleCostBdt || found.buyingPriceBdt || 0
    );
    const availStock = Number(found.stockQuantity ?? 0);
    const qty = Number(incidentForm.quantityAffected) || 1;
    setIncidentForm((prev) => ({
      ...prev,
      productId: String(found.id),
      productName: found.title || found.titleBn || 'Product',
      sku: found.sku || `SKU-${found.id}`,
      barcode: found.barcode || `8941100${String(found.id).padStart(6, '0')}`,
      category: found.category || 'General',
      brand: found.brandName || 'ZAVORA Brand',
      hasVariants: Boolean(found.variants),
      variant: found.variants ? String(found.variants).split(',')[0].trim() : 'Standard',
      stockOwnershipType:
        found.ownershipType === 'MARKETPLACE_IMPORTED' ? 'Marketplace Stock' : 'Own Stock',
      availableStockBeforeIncident: availStock,
      expectedRemainingStock: Math.max(0, availStock - qty),
      lastRecordedStockCount: availStock,
      physicalStockCount: Math.max(0, availStock - qty),
      stockDiscrepancy: qty,
      unitCostAtIncidentBdt: unitCost,
      retailPriceReferenceBdt: Number(found.sellingPriceBdt || 0),
      historicalCostMissingFlag: unitCost <= 0,
    }));
  };

  const handleAddEvidenceToForm = () => {
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'upload_evidence',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Permission denied');
      return;
    }
    const cleanName =
      newAttachmentName.trim() ||
      `evidence_${incidentForm.incidentType?.toLowerCase()}_${Date.now()}.jpg`;
    const att: IncidentEvidenceAttachment = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      fileName: cleanName,
      fileUrl: '/assets/aistudio/image_be1b3c36.png',
      attachmentType: newAttachmentType,
      uploadTimestamp: new Date().toISOString(),
      uploadedBy: currentUserName || 'Staff Member',
      uploadedByRole: activeRole,
      relatedIncidentId: 'staged',
      notes: newAttachmentNotes.trim(),
    };
    setIncidentForm((prev) => ({
      ...prev,
      evidenceAttachments: [...(prev.evidenceAttachments || []), att],
    }));
    setNewAttachmentName('');
    setNewAttachmentNotes('');
  };

  const handleSaveOrSubmitIncident = (asDraft: boolean) => {
    const actionNeeded = asDraft ? 'create_draft' : 'submit_incident';
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: actionNeeded,
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Role not permitted.');
      return;
    }

    const mergedWithFin: Partial<LossDamageIncident> = {
      ...incidentForm,
      ...calculatedFormFinancials,
    };

    const validation = validateIncidentSubmission({
      incident: mergedWithFin,
      availableStock: Number(incidentForm.availableStockBeforeIncident) || 0,
      settings: workspace.settings,
      isDraft: asDraft,
    });

    if (!validation.valid) {
      setFormErrors(validation.errors);
      notify('error', validation.errors[0]);
      return;
    }

    setFormErrors([]);
    const nextNum = 1001 + workspace.incidents.length;
    const incidentNumber = `INC-${new Date().getFullYear()}-${nextNum}`;
    const newId = `inc_${Date.now()}`;

    const initialStatus: IncidentStatus = asDraft
      ? 'Draft'
      : calculatedFormFinancials.estimatedProductCostLossBdt >=
          workspace.settings.highValueApprovalThresholdBdt ||
        (Number(incidentForm.quantityAffected) || 0) >=
          workspace.settings.highQuantityApprovalThresholdUnits
      ? 'Awaiting Approval'
      : 'Submitted';

    const newIncident: LossDamageIncident = {
      ...(mergedWithFin as LossDamageIncident),
      id: newId,
      incidentNumber,
      resellerId,
      sellerName,
      status: initialStatus,
      createdTimestamp: new Date().toISOString(),
      updatedTimestamp: new Date().toISOString(),
      stockAdjusted: false, // NEVER deduct stock on Draft or initial submission
      evidenceAttachments: (incidentForm.evidenceAttachments || []).map((a) => ({
        ...a,
        relatedIncidentId: newId,
      })),
    };

    const audit = appendAudit({
      incidentId: newId,
      incidentNumber,
      actionType: 'Incident Created',
      newStatus: initialStatus,
      summary: `${asDraft ? 'Saved Draft' : 'Submitted'} ${newIncident.incidentType} incident (${newIncident.quantityAffected} ${newIncident.unitOfMeasurement} of ${newIncident.productName}). Stock not deducted until formal approval & stock adjustment.`,
    });

    // If claimEligible and not a Draft, optionally seed a Draft claim record
    let updatedClaims = workspace.claims;
    if (!asDraft && newIncident.claimEligible && newIncident.relatedExternalPartyType) {
      const autoClaim: ExternalCompensationClaim = {
        id: `clm_${Date.now()}`,
        claimNumber: `CLM-${new Date().getFullYear()}-${501 + workspace.claims.length}`,
        incidentId: newId,
        incidentNumber,
        productId: newIncident.productId,
        productName: newIncident.productName,
        partyType: newIncident.relatedExternalPartyType,
        partyId: newIncident.relatedExternalPartyId || 'ext_party',
        partyName:
          newIncident.relatedExternalPartyName ||
          newIncident.responsiblePersonOrEntityName ||
          newIncident.relatedExternalPartyType,
        claimAmountBdt:
          newIncident.expectedRecoveryAmountBdt || newIncident.estimatedProductCostLossBdt,
        compensationType:
          newIncident.compensationType === 'None' ? 'Cash Refund' : newIncident.compensationType,
        evidenceSummary: `${newIncident.evidenceAttachments.length} attachment(s) attached to ${incidentNumber}`,
        submissionDate: todayStr,
        responseDate: '',
        claimStatus: 'Draft',
        agreedCompensationBdt: 0,
        actualCompensationReceivedBdt: 0,
        replacementUnitsReceived: 0,
        settlementReference: '',
        notes: newIncident.recoveryNotes || 'Created automatically from incident submission.',
        createdBy: currentUserName,
        updatedAt: new Date().toISOString(),
      };
      updatedClaims = [autoClaim, ...workspace.claims];
    }

    setWorkspace((prev) => ({
      ...prev,
      incidents: [newIncident, ...prev.incidents],
      claims: updatedClaims,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    notify(
      'success',
      asDraft
        ? `Incident ${incidentNumber} saved as Draft. Inventory was not modified.`
        : `Incident ${incidentNumber} submitted (${initialStatus}).`
    );
    setIncidentForm(getDefaultFormState(newIncident.incidentType));
    onSelectSubTab('lossDamageAll');
  };

  // ============================================================================
  // REVIEW, APPROVAL, & INVESTIGATION HANDLERS
  // ============================================================================
  const [reviewCommentInput, setReviewCommentInput] = useState<Record<string, string>>({});
  const [approvedLossOverride, setApprovedLossOverride] = useState<Record<string, string>>({});

  const handleIncidentWorkflowDecision = (
    incident: LossDamageIncident,
    targetStatus: IncidentStatus,
    actionLabel: AuditActionType
  ) => {
    const isOwn = incident.reportedByUserId === currentUserId;
    const actionTypeForPerm =
      targetStatus === 'Approved' || targetStatus === 'Rejected'
        ? 'approve_standard'
        : 'investigate';

    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: actionTypeForPerm,
      settings: workspace.settings,
      isOwnIncident: isOwn,
      estimatedLossBdt: incident.estimatedProductCostLossBdt,
      quantityAffected: incident.quantityAffected,
    });

    if (!perm.allowed) {
      notify('error', perm.reason || 'Action not permitted for current role.');
      return;
    }

    if (!isValidIncidentStatusTransition(incident.status, targetStatus)) {
      notify(
        'error',
        `Invalid status transition from '${incident.status}' to '${targetStatus}'.`
      );
      return;
    }

    const comment = (reviewCommentInput[incident.id] || '').trim();
    if (targetStatus === 'Rejected' && !comment) {
      notify('error', 'Please enter a rejection reason before rejecting an incident.');
      return;
    }

    const customApprovedAmount =
      approvedLossOverride[incident.id] !== undefined && approvedLossOverride[incident.id] !== ''
        ? Number(approvedLossOverride[incident.id])
        : incident.reviewedLossBdt || incident.estimatedProductCostLossBdt;

    const updatedIncidents = workspace.incidents.map((inc) => {
      if (inc.id !== incident.id) return inc;
      const isApproving = targetStatus === 'Approved';
      const fin = calculateIncidentFinancials({
        unitCostAtIncidentBdt: inc.unitCostAtIncidentBdt,
        quantityAffected: inc.quantityConfirmedLostOrDamaged || inc.quantityAffected,
        estimatedRepairCostBdt: inc.estimatedRepairCostBdt,
        estimatedReplacementCostBdt: inc.estimatedReplacementCostBdt,
        estimatedSalvageValueBdt: inc.estimatedSalvageValueBdt,
        reviewedLossBdt: inc.reviewedLossBdt,
        approvedFinancialLossBdt: isApproving ? customApprovedAmount : inc.approvedFinancialLossBdt,
        expectedRecoveryAmountBdt: inc.expectedRecoveryAmountBdt,
        actualRecoveryReceivedBdt: inc.actualRecoveryReceivedBdt,
        pendingRecoveryClaimBdt: inc.pendingRecoveryClaimBdt,
        isApproved: isApproving,
      });

      return {
        ...inc,
        ...fin,
        status: targetStatus,
        updatedTimestamp: new Date().toISOString(),
        reviewedBy: currentUserName,
        reviewedByUserId: currentUserId,
        reviewedAt: new Date().toISOString(),
        reviewComments: comment || inc.reviewComments,
        approvedOrRejectedBy:
          targetStatus === 'Approved' || targetStatus === 'Rejected'
            ? `${currentUserName} (${activeRole})`
            : inc.approvedOrRejectedBy,
        approvedOrRejectedByUserId:
          targetStatus === 'Approved' || targetStatus === 'Rejected'
            ? currentUserId
            : inc.approvedOrRejectedByUserId,
        approvedOrRejectedAt:
          targetStatus === 'Approved' || targetStatus === 'Rejected'
            ? new Date().toISOString()
            : inc.approvedOrRejectedAt,
        approvalOrRejectionReason: comment || inc.approvalOrRejectionReason,
        resolvedAt: targetStatus === 'Resolved' ? new Date().toISOString() : inc.resolvedAt,
        closedAt: targetStatus === 'Closed' ? new Date().toISOString() : inc.closedAt,
      };
    });

    const audit = appendAudit({
      incidentId: incident.id,
      incidentNumber: incident.incidentNumber,
      actionType: actionLabel,
      previousStatus: incident.status,
      newStatus: targetStatus,
      summary: `${actionLabel}: Status changed from '${incident.status}' to '${targetStatus}'.${comment ? ` Note: ${comment}` : ''}`,
    });

    setWorkspace((prev) => ({
      ...prev,
      incidents: updatedIncidents,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    notify('success', `Incident ${incident.incidentNumber} updated to '${targetStatus}'.`);
  };

  // ============================================================================
  // INVESTIGATION UPDATE HANDLER
  // ============================================================================
  const [investigationDrafts, setInvestigationDrafts] = useState<
    Record<
      string,
      {
        investigationNotes: string;
        securityCctvReference: string;
        witnessesOrStaff: string;
        suspectedTheftStatus: 'Not Applicable' | 'Under Neutral Investigation' | 'Evidence Confirmed' | 'Ruled Out';
        finalInvestigationResult: string;
        responsibleParty: ResponsiblePartyType;
        recommendedResolution: DamageDispositionOutcome;
      }
    >
  >({});

  const handleSaveInvestigationFindings = (
    incident: LossDamageIncident,
    markReadyForApproval: boolean
  ) => {
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'investigate',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Role not permitted to record investigation.');
      return;
    }

    const draft = investigationDrafts[incident.id] || {
      investigationNotes: incident.investigationNotes || '',
      securityCctvReference: incident.securityCctvReference || '',
      witnessesOrStaff: incident.witnessesOrStaff || '',
      suspectedTheftStatus: incident.suspectedTheftStatus || 'Not Applicable',
      finalInvestigationResult: incident.finalInvestigationResult || '',
      responsibleParty: incident.responsibleParty,
      recommendedResolution: incident.recommendedResolution || 'Move to Damaged Inventory',
    };

    const nextStatus: IncidentStatus = markReadyForApproval ? 'Awaiting Approval' : incident.status;

    const updatedIncidents = workspace.incidents.map((inc) =>
      inc.id === incident.id
        ? {
            ...inc,
            investigationNotes: draft.investigationNotes,
            securityCctvReference: draft.securityCctvReference,
            witnessesOrStaff: draft.witnessesOrStaff,
            suspectedTheftStatus: draft.suspectedTheftStatus,
            finalInvestigationResult: draft.finalInvestigationResult,
            responsibleParty: draft.responsibleParty,
            recommendedResolution: draft.recommendedResolution,
            status: nextStatus,
            updatedTimestamp: new Date().toISOString(),
          }
        : inc
    );

    const audit = appendAudit({
      incidentId: incident.id,
      incidentNumber: incident.incidentNumber,
      actionType: markReadyForApproval ? 'Review Started' : 'Incident Edited',
      previousStatus: incident.status,
      newStatus: nextStatus,
      summary: `Updated investigation findings for ${incident.incidentNumber} (Responsible Party: ${draft.responsibleParty}, Theft Status: ${draft.suspectedTheftStatus}).`,
    });

    setWorkspace((prev) => ({
      ...prev,
      incidents: updatedIncidents,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    notify(
      'success',
      markReadyForApproval
        ? `Investigation completed for ${incident.incidentNumber} and routed to Awaiting Approval.`
        : `Investigation notes saved for ${incident.incidentNumber}.`
    );
  };

  // ============================================================================
  // CONTROLLED STOCK ADJUSTMENT HANDLERS
  // ============================================================================
  const [selectedAdjState, setSelectedAdjState] = useState<Record<string, StockStateType>>({});
  const [selectedAdjDisposition, setSelectedAdjDisposition] = useState<
    Record<string, DamageDispositionOutcome>
  >({});
  const [adjReasonInput, setAdjReasonInput] = useState<Record<string, string>>({});

  const handlePostControlledStockAdjustment = (incident: LossDamageIncident) => {
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'post_stock_adjustment',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Role not permitted to post stock adjustments.');
      return;
    }

    const prod = catalogProducts.find((p) => String(p.id) === String(incident.productId));
    const currentSellable =
      prod !== undefined
        ? Number(prod.stockQuantity ?? incident.availableStockBeforeIncident)
        : incident.availableStockBeforeIncident;

    const toState: StockStateType =
      selectedAdjState[incident.id] ||
      incident.targetStockState ||
      (incident.incidentType === 'Loss' ? 'Written Off' : 'Damaged');

    const disposition: DamageDispositionOutcome =
      selectedAdjDisposition[incident.id] ||
      incident.recommendedResolution ||
      (incident.incidentType === 'Loss' ? 'Write Off After Approval' : 'Move to Damaged Inventory');

    const reasonText =
      (adjReasonInput[incident.id] || '').trim() ||
      `Controlled ${incident.incidentType.toLowerCase()} adjustment for approved incident ${incident.incidentNumber} (${disposition})`;

    const qtyToAdjust = Number(
      incident.quantityUnsellable || incident.quantityConfirmedLostOrDamaged || incident.quantityAffected
    );

    const result = createControlledStockAdjustment({
      incident,
      existingAdjustments: workspace.adjustments,
      currentSellableStock: currentSellable,
      quantityToAdjust: qtyToAdjust,
      toStockState: toState,
      dispositionOutcome: disposition,
      reason: reasonText,
      postedBy: `${currentUserName} (${activeRole})`,
      approvedBy: incident.approvedOrRejectedBy || `${currentUserName} (${activeRole})`,
    });

    if (!result.ok || !result.adjustment) {
      notify('error', result.error || 'Could not post stock adjustment.');
      return;
    }

    const adj = result.adjustment;
    const updatedIncidents = workspace.incidents.map((inc) =>
      inc.id === incident.id
        ? {
            ...inc,
            status: 'Stock Adjusted' as IncidentStatus,
            stockAdjusted: true,
            stockAdjustmentId: adj.adjustmentNumber,
            targetStockState: toState,
            expectedRemainingStock: result.updatedSellableStock ?? inc.expectedRemainingStock,
            updatedTimestamp: new Date().toISOString(),
          }
        : inc
    );

    const audit = appendAudit({
      incidentId: incident.id,
      incidentNumber: incident.incidentNumber,
      actionType: 'Stock Adjustment Posted',
      previousStatus: incident.status,
      newStatus: 'Stock Adjusted',
      summary: `Posted ${adj.adjustmentNumber}: ${adj.quantityAdjusted} ${adj.unitOfMeasurement} moved from Sellable (${adj.previousSellableStock}) to ${adj.toStockState} (New Sellable: ${adj.newSellableStock}).`,
    });

    setWorkspace((prev) => ({
      ...prev,
      incidents: updatedIncidents,
      adjustments: [adj, ...prev.adjustments],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    if (onSyncProductStock && result.updatedSellableStock !== undefined) {
      onSyncProductStock(incident.productId, result.updatedSellableStock, reasonText);
    }

    notify(
      'success',
      `Stock Adjustment ${adj.adjustmentNumber} posted. Sellable stock updated from ${adj.previousSellableStock} to ${adj.newSellableStock}.`
    );
  };

  const handleReverseStockAdjustment = (adj: StockAdjustmentRecord) => {
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'reverse_stock_adjustment',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Only authorized Admins can reverse posted stock adjustments.');
      return;
    }
    if (adj.isReversed) return;

    const revRef = `REV-${adj.adjustmentNumber}`;
    const updatedAdjustments = workspace.adjustments.map((item) =>
      item.id === adj.id
        ? {
            ...item,
            isReversed: true,
            reversalReference: revRef,
            reversedBy: `${currentUserName} (${activeRole})`,
            reversedAt: new Date().toISOString(),
          }
        : item
    );

    const updatedIncidents = workspace.incidents.map((inc) =>
      inc.id === adj.incidentId
        ? {
            ...inc,
            status: 'Stock Adjustment Pending' as IncidentStatus,
            stockAdjusted: false,
            updatedTimestamp: new Date().toISOString(),
          }
        : inc
    );

    const audit = appendAudit({
      incidentId: adj.incidentId,
      incidentNumber: adj.incidentNumber,
      actionType: 'Incident Reopened',
      previousStatus: 'Stock Adjusted',
      newStatus: 'Stock Adjustment Pending',
      summary: `Reversed stock adjustment ${adj.adjustmentNumber} (Ref: ${revRef}). Restored ${adj.quantityAdjusted} units to Sellable inventory.`,
    });

    setWorkspace((prev) => ({
      ...prev,
      incidents: updatedIncidents,
      adjustments: updatedAdjustments,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    if (onSyncProductStock) {
      onSyncProductStock(
        adj.productId,
        adj.previousSellableStock,
        `Reversal ${revRef} for ${adj.incidentNumber}`
      );
    }

    notify('success', `Reversed ${adj.adjustmentNumber} under reference ${revRef}.`);
  };

  // ============================================================================
  // EXTERNAL COMPENSATION & RECOVERY CLAIMS HANDLERS
  // ============================================================================
  const [newClaimIncidentId, setNewClaimIncidentId] = useState('');
  const [newClaimPartyType, setNewClaimPartyType] =
    useState<ExternalClaimPartyType>('Courier Company');
  const [newClaimPartyName, setNewClaimPartyName] = useState('');
  const [newClaimAmount, setNewClaimAmount] = useState('');
  const [newClaimCompType, setNewClaimCompType] = useState<CompensationType>('Cash Refund');
  const [newClaimNotes, setNewClaimNotes] = useState('');

  const [settlementInput, setSettlementInput] = useState<
    Record<string, { receivedBdt: string; ref: string; status: ExternalClaimStatus }>
  >({});

  const handleCreateExternalClaim = (e: React.FormEvent) => {
    e.preventDefault();
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'manage_claims',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Permission denied');
      return;
    }

    const inc = workspace.incidents.find((i) => i.id === newClaimIncidentId);
    if (!inc) {
      notify('error', 'Please select a valid incident to link the claim.');
      return;
    }
    const amt = Number(newClaimAmount) || inc.estimatedProductCostLossBdt;
    if (amt <= 0) {
      notify('error', 'Claim amount must be greater than zero.');
      return;
    }

    const claimNumber = `CLM-${new Date().getFullYear()}-${501 + workspace.claims.length}`;
    const newClaim: ExternalCompensationClaim = {
      id: `clm_${Date.now()}`,
      claimNumber,
      incidentId: inc.id,
      incidentNumber: inc.incidentNumber,
      productId: inc.productId,
      productName: inc.productName,
      partyType: newClaimPartyType,
      partyId: `party_${Date.now()}`,
      partyName: newClaimPartyName.trim() || inc.relatedExternalPartyName || newClaimPartyType,
      claimAmountBdt: amt,
      compensationType: newClaimCompType,
      evidenceSummary: `${inc.evidenceAttachments.length} attachment(s) linked from ${inc.incidentNumber}`,
      submissionDate: todayStr,
      responseDate: '',
      claimStatus: 'Submitted',
      agreedCompensationBdt: amt,
      actualCompensationReceivedBdt: 0,
      replacementUnitsReceived: 0,
      settlementReference: '',
      notes: newClaimNotes.trim(),
      createdBy: `${currentUserName} (${activeRole})`,
      updatedAt: new Date().toISOString(),
    };

    const updatedIncidents = workspace.incidents.map((item) => {
      if (item.id !== inc.id) return item;
      const fin = calculateIncidentFinancials({
        unitCostAtIncidentBdt: item.unitCostAtIncidentBdt,
        quantityAffected: item.quantityConfirmedLostOrDamaged || item.quantityAffected,
        estimatedRepairCostBdt: item.estimatedRepairCostBdt,
        estimatedReplacementCostBdt: item.estimatedReplacementCostBdt,
        estimatedSalvageValueBdt: item.estimatedSalvageValueBdt,
        approvedFinancialLossBdt: item.approvedFinancialLossBdt,
        expectedRecoveryAmountBdt: amt,
        actualRecoveryReceivedBdt: item.actualRecoveryReceivedBdt,
        pendingRecoveryClaimBdt: amt - item.actualRecoveryReceivedBdt,
        isApproved: item.approvedFinancialLossBdt > 0,
      });
      return {
        ...item,
        ...fin,
        claimEligible: true,
        claimStatus: 'Submitted' as ExternalClaimStatus,
        expectedRecoveryAmountBdt: amt,
        status:
          item.status === 'Stock Adjusted' || item.status === 'Approved'
            ? ('Recovery in Progress' as IncidentStatus)
            : item.status,
      };
    });

    const audit = appendAudit({
      incidentId: inc.id,
      incidentNumber: inc.incidentNumber,
      actionType: 'Recovery Claim Submitted',
      summary: `Submitted external claim ${claimNumber} to ${newClaim.partyName} (${newClaim.partyType}) for ${formatBdtValue(amt)}.`,
    });

    setWorkspace((prev) => ({
      ...prev,
      incidents: updatedIncidents,
      claims: [newClaim, ...prev.claims],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    setNewClaimPartyName('');
    setNewClaimAmount('');
    setNewClaimNotes('');
    notify('success', `External claim ${claimNumber} submitted.`);
  };

  const handleRecordClaimSettlement = (claim: ExternalCompensationClaim) => {
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'record_settlement',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Role not permitted to record financial settlement.');
      return;
    }

    const input = settlementInput[claim.id] || {
      receivedBdt: String(claim.agreedCompensationBdt || claim.claimAmountBdt),
      ref: claim.settlementReference || `SET-${Date.now().toString().slice(-5)}`,
      status: 'Settled' as ExternalClaimStatus,
    };

    const actualReceived = Math.max(0, Number(input.receivedBdt) || 0);
    const nextClaimStatus = input.status;

    const updatedClaims = workspace.claims.map((c) =>
      c.id === claim.id
        ? {
            ...c,
            claimStatus: nextClaimStatus,
            actualCompensationReceivedBdt:
              nextClaimStatus === 'Settled' || nextClaimStatus === 'Partially Settled'
                ? actualReceived
                : c.actualCompensationReceivedBdt,
            settlementReference: input.ref.trim() || c.settlementReference,
            responseDate: todayStr,
            updatedAt: new Date().toISOString(),
          }
        : c
    );

    const updatedIncidents = workspace.incidents.map((inc) => {
      if (inc.id !== claim.incidentId) return inc;
      // Only confirmed received compensation reduces net loss
      const confirmedReceived =
        nextClaimStatus === 'Settled' || nextClaimStatus === 'Partially Settled'
          ? actualReceived
          : inc.actualRecoveryReceivedBdt;

      const fin = calculateIncidentFinancials({
        unitCostAtIncidentBdt: inc.unitCostAtIncidentBdt,
        quantityAffected: inc.quantityConfirmedLostOrDamaged || inc.quantityAffected,
        estimatedRepairCostBdt: inc.estimatedRepairCostBdt,
        estimatedReplacementCostBdt: inc.estimatedReplacementCostBdt,
        estimatedSalvageValueBdt: inc.estimatedSalvageValueBdt,
        approvedFinancialLossBdt: inc.approvedFinancialLossBdt,
        expectedRecoveryAmountBdt: claim.claimAmountBdt,
        actualRecoveryReceivedBdt: confirmedReceived,
        pendingRecoveryClaimBdt: Math.max(0, claim.claimAmountBdt - confirmedReceived),
        isApproved: inc.approvedFinancialLossBdt > 0,
      });

      const nextIncStatus: IncidentStatus =
        nextClaimStatus === 'Settled'
          ? 'Resolved'
          : nextClaimStatus === 'Partially Settled'
          ? 'Partially Recovered'
          : inc.status;

      return {
        ...inc,
        ...fin,
        claimStatus: nextClaimStatus,
        actualRecoveredAmountBdt: confirmedReceived,
        recoveryReference: input.ref.trim() || inc.recoveryReference,
        recoveryDate: todayStr,
        settlementStatus:
          nextClaimStatus === 'Settled'
            ? ('Settled' as const)
            : nextClaimStatus === 'Partially Settled'
            ? ('Partially Settled' as const)
            : ('Pending' as const),
        status: nextIncStatus,
      };
    });

    const audit = appendAudit({
      incidentId: claim.incidentId,
      incidentNumber: claim.incidentNumber,
      actionType: 'Compensation Received',
      summary: `Updated claim ${claim.claimNumber} (${claim.partyName}) to '${nextClaimStatus}'. Confirmed received: ${formatBdtValue(actualReceived)} (Ref: ${input.ref || 'N/A'}).`,
    });

    setWorkspace((prev) => ({
      ...prev,
      incidents: updatedIncidents,
      claims: updatedClaims,
      auditLogs: [audit, ...prev.auditLogs],
    }));

    notify('success', `Claim ${claim.claimNumber} updated to '${nextClaimStatus}'.`);
  };

  // ============================================================================
  // REPORTS & SETTINGS STATE
  // ============================================================================
  const [selectedReportType, setSelectedReportType] =
    useState<LossDamageReportType>('PRODUCT_LOSS_REPORT');

  const activeReportOutput = useMemo(
    () =>
      generateLossDamageReport(
        selectedReportType,
        filteredIncidents,
        workspace.claims,
        workspace.adjustments
      ),
    [selectedReportType, filteredIncidents, workspace.claims, workspace.adjustments]
  );

  const handleDownloadReportCsv = () => {
    const csv = serializeReportToCsv(activeReportOutput);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedReportType.toLowerCase()}_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', `Downloaded ${activeReportOutput.titleEn} CSV.`);
  };

  // Custom Reason Code form state
  const [newReasonType, setNewReasonType] = useState<IncidentType>('Damage');
  const [newReasonCode, setNewReasonCode] = useState('');
  const [newReasonLabelEn, setNewReasonLabelEn] = useState('');
  const [newReasonLabelBn, setNewReasonLabelBn] = useState('');
  const [newReasonReqPhoto, setNewReasonReqPhoto] = useState(true);
  const [newWarehouseInput, setNewWarehouseInput] = useState('');

  const handleAddCustomReasonCode = (e: React.FormEvent) => {
    e.preventDefault();
    const perm = canRolePerformLossDamageAction({
      role: activeRole,
      action: 'manage_settings',
      settings: workspace.settings,
    });
    if (!perm.allowed) {
      notify('error', perm.reason || 'Only Admin can modify reason codes.');
      return;
    }
    if (!newReasonCode.trim() || !newReasonLabelEn.trim()) {
      notify('error', 'Code and English label are required.');
      return;
    }
    const item: CustomReasonCode = {
      id: `rc_${Date.now()}`,
      incidentType: newReasonType,
      code: newReasonCode.trim().toUpperCase(),
      labelEn: newReasonLabelEn.trim(),
      labelBn: newReasonLabelBn.trim() || newReasonLabelEn.trim(),
      requiresPhotoEvidence: newReasonReqPhoto,
      requiresManagerApproval: true,
      active: true,
    };
    setWorkspace((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        customReasonCodes: [...prev.settings.customReasonCodes, item],
      },
    }));
    setNewReasonCode('');
    setNewReasonLabelEn('');
    setNewReasonLabelBn('');
    notify('success', `Added custom reason code ${item.code}.`);
  };

  // ============================================================================
  // HELPER BADGE RENDERERS (CLEAN RESTRAINED STYLING)
  // ============================================================================
  const renderStatusText = (status: IncidentStatus) => {
    const tone =
      status === 'Approved' || status === 'Stock Adjusted' || status === 'Resolved'
        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
        : status === 'Rejected'
        ? 'text-rose-700 bg-rose-50 border-rose-200'
        : status === 'Awaiting Approval' ||
          status === 'Investigation Required' ||
          status === 'Awaiting Evidence'
        ? 'text-amber-800 bg-amber-50 border-amber-200'
        : 'text-slate-700 bg-slate-100 border-slate-200';
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${tone}`}
      >
        {status}
      </span>
    );
  };

  const renderPriorityText = (priority: IncidentPriority) => {
    const tone =
      priority === 'Critical'
        ? 'text-rose-700 font-bold'
        : priority === 'High'
        ? 'text-amber-700 font-semibold'
        : priority === 'Medium'
        ? 'text-slate-700 font-medium'
        : 'text-slate-500';
    return <span className={`text-xs whitespace-nowrap ${tone}`}>{priority}</span>;
  };

  return (
    <div
      data-testid="product-loss-damage-module"
      className="space-y-6 pb-12 text-slate-900"
    >
      {/* ====================================================================
          TOP MODULE HEADER & SUB-NAVIGATION BAR
      ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <span>{lang === 'bn' ? 'ইনভেন্টরি গভর্ন্যান্স ও রিস্ক কন্ট্রোল' : 'Inventory Governance & Risk Control'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{sellerName}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
              {lang === 'bn'
                ? 'প্রোডাক্ট লস ও ড্যামেজ ম্যানেজমেন্ট'
                : 'Product Loss & Damage Management'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-3xl">
              {lang === 'bn'
                ? 'হারানো, চুরি বা ক্ষতিগ্রস্ত পণ্যের রেকর্ড, নিরপেক্ষ তদন্ত, অ্যাপ্রুভাল ওয়ার্কফ্লো, নিয়ন্ত্রিত স্টক অ্যাডজাস্টমেন্ট এবং সাপ্লায়ার/কুরিয়ার কম্পেনসেশন ট্র্যাকিং।'
                : 'Record, investigate, approve, adjust stock, and recover financial losses for missing or damaged products with full audit traceability.'}
            </p>
          </div>

          {/* Primary Actions & Interactive Role Switcher */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
              <UserCheck className="w-3.5 h-3.5 text-slate-500" />
              <label
                htmlFor="loss-damage-role-select"
                className="text-[11px] font-semibold text-slate-600 whitespace-nowrap"
              >
                {lang === 'bn' ? 'অ্যাক্টিভ রোল:' : 'Active Role:'}
              </label>
              <select
                id="loss-damage-role-select"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as StaffRoleType)}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="Moderator">Moderator</option>
                <option value="Staff">Staff</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => onSelectSubTab('lossDamageReportLoss')}
              className="px-4 py-2 rounded-lg bg-[#990000] hover:bg-[#7f0000] text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <PackageMinus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? '+ প্রোডাক্ট লস রিপোর্ট' : '+ Report Product Loss'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSubTab('lossDamageReportDamage')}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <PackageX className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? '+ প্রোডাক্ট ড্যামেজ রিপোর্ট' : '+ Report Product Damage'}</span>
            </button>
          </div>
        </div>

        {/* 11-Subpage Segmented Navigation (Wrapped so all 11 pages are visible without clipping) */}
        <div className="pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {LOSS_DAMAGE_SUBTABS.map((tab) => {
              const isActive = activeSubTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  data-testid={`loss-damage-tab-${tab.key}`}
                  onClick={() => onSelectSubTab(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#990000] text-white shadow-2xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/80'
                  }`}
                >
                  {lang === 'bn' ? tab.labelBn : tab.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {localBanner && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
            localBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            {localBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{localBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocalBanner(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* ====================================================================
          PAGE 1: OVERVIEW DASHBOARD (16 REAL METRICS + 9 FILTERS)
      ==================================================================== */}
      {activeSubTab === 'lossDamageOverview' && (
        <div className="space-y-6">
          {/* Unified All Products & Variants Loss & Damage Master Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'অল প্রোডাক্ট ও ভেরিয়েন্ট লস অ্যান্ড ড্যামেজ সামারি (প্রোডাক্ট ও কাস্টমার পারফরম্যান্স সিঙ্কড)'
                    : 'All Products & Variants Loss & Damage Master Summary'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'প্রোডাক্ট পারফরম্যান্সের ড্যামেজ ও লস্ট ট্যাব এবং কাস্টমার প্রোফাইলের লস্ট ও ড্যামেজ রিপোর্ট সহ সকল প্রোডাক্টের সম্পূর্ণ তালিকা এখানে একত্রে দেখুন।'
                    : 'Unified ledger of all product damage notes, lost orders not received by customers, and variant-level recovery tracking.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-bold">
                <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                  {lang === 'bn' ? 'মোট ড্যামেজ:' : 'Total Damage:'}{' '}
                  {formatBdtValue(
                    unifiedStore.damageRecords.reduce((s, r) => s + Number(r.totalDamageBdt || 0), 0)
                  )}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-[#990000] border border-rose-200 font-mono">
                  {lang === 'bn' ? 'মোট লস্ট:' : 'Total Lost:'}{' '}
                  {formatBdtValue(
                    unifiedStore.lostRecords.reduce((s, r) => s + Number(r.totalLostBdt || 0), 0)
                  )}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">{lang === 'bn' ? 'তারিখ ও অর্ডার' : 'Date & Order'}</th>
                    <th className="py-3 px-4">{lang === 'bn' ? 'ধরন' : 'Type'}</th>
                    <th className="py-3 px-4">{lang === 'bn' ? 'প্রোডাক্ট ও ভেরিয়েন্ট' : 'Product & Variant'}</th>
                    <th className="py-3 px-4">{lang === 'bn' ? 'কাস্টমার / বিবরণ' : 'Customer / Note'}</th>
                    <th className="py-3 px-4 text-center">{lang === 'bn' ? 'সংখ্যা' : 'Qty'}</th>
                    <th className="py-3 px-4 text-right">{lang === 'bn' ? 'মোট মূল্য (৳)' : 'Total Value'}</th>
                    <th className="py-3 px-4 text-center">{lang === 'bn' ? 'রিকভার হয়েছে কিনা?' : 'Recovery Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unifiedStore.lostRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <div className="font-bold text-slate-900">{rec.lostDate}</div>
                        <div className="text-[11px] text-indigo-600 font-semibold">#{rec.orderNumber}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-rose-50 text-[#990000] border border-rose-200 text-[11px] font-bold">
                          {lang === 'bn' ? 'প্রোডাক্ট লস্ট (LOST)' : 'PRODUCT LOST'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{rec.productTitle}</div>
                        <div className="text-[11px] text-slate-500">
                          {rec.variant} · <span className="font-mono">{rec.sku}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-800">
                          {rec.customerName} ({rec.customerPhone})
                        </div>
                        <div className="text-[11px] text-slate-500">{rec.note}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                        {rec.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#990000]">
                        {formatBdtValue(rec.totalLostBdt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <select
                          value={rec.recoveryStatus}
                          onChange={(e) => {
                            const next = e.target.value as RecoveryStatusType;
                            updateUnifiedLostRecovery(
                              rec.id,
                              next,
                              next === 'RECOVERED'
                                ? rec.totalLostBdt
                                : next === 'UNRECOVERED'
                                ? 0
                                : Math.round(rec.totalLostBdt / 2)
                            );
                            setUnifiedSyncTick((t) => t + 1);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            rec.recoveryStatus === 'RECOVERED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : rec.recoveryStatus === 'PARTIAL'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-[#990000] border-rose-200'
                          }`}
                        >
                          <option value="UNRECOVERED">{lang === 'bn' ? '❌ রিকভার হয়নি' : 'Unrecovered'}</option>
                          <option value="PARTIAL">{lang === 'bn' ? '⚡ আংশিক রিকভার' : 'Partial'}</option>
                          <option value="RECOVERED">{lang === 'bn' ? '✅ রিকভার হয়েছে' : 'Recovered'}</option>
                        </select>
                      </td>
                    </tr>
                  ))}

                  {unifiedStore.damageRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <div className="font-bold text-slate-900">{rec.damageDate}</div>
                        {rec.orderNumber && (
                          <div className="text-[11px] text-indigo-600 font-semibold">#{rec.orderNumber}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                          {lang === 'bn' ? 'প্রোডাক্ট ড্যামেজ' : 'PRODUCT DAMAGE'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{rec.productTitle}</div>
                        <div className="text-[11px] text-slate-500">
                          {rec.variant} · <span className="font-mono">{rec.sku}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        {rec.customerName && (
                          <div className="font-semibold text-slate-800">
                            {rec.customerName} ({rec.customerPhone})
                          </div>
                        )}
                        <div className="text-[11px] text-slate-600">{rec.note}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                        {rec.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-800">
                        {formatBdtValue(rec.totalDamageBdt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <select
                          value={rec.recoveryStatus}
                          onChange={(e) => {
                            const next = e.target.value as RecoveryStatusType;
                            updateUnifiedDamageRecovery(
                              rec.id,
                              next,
                              next === 'RECOVERED'
                                ? rec.totalDamageBdt
                                : next === 'UNRECOVERED'
                                ? 0
                                : Math.round(rec.totalDamageBdt / 2)
                            );
                            setUnifiedSyncTick((t) => t + 1);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            rec.recoveryStatus === 'RECOVERED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : rec.recoveryStatus === 'PARTIAL'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-[#990000] border-rose-200'
                          }`}
                        >
                          <option value="UNRECOVERED">{lang === 'bn' ? '❌ রিকভার হয়নি' : 'Unrecovered'}</option>
                          <option value="PARTIAL">{lang === 'bn' ? '⚡ আংশিক রিকভার' : 'Partial'}</option>
                          <option value="RECOVERED">{lang === 'bn' ? '✅ রিকভার হয়েছে' : 'Recovered'}</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 9-Filter Control Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#990000]" />
                <span>
                  {lang === 'bn'
                    ? 'ড্যাশবোর্ড ও অ্যানালিটিক্স ফিল্টার (৯টি ফিল্টার)'
                    : 'Overview Dashboard Filters (Real-Time Synchronization)'}
                </span>
              </h2>
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    dateFrom: '',
                    dateTo: '',
                    incidentType: 'ALL',
                    productId: 'ALL',
                    variant: '',
                    seller: 'ALL',
                    warehouseLocation: 'ALL',
                    responsibleParty: 'ALL',
                    status: 'ALL',
                    reportedBy: '',
                  })
                }
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                {lang === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '১. তারিখ (শুরু - শেষ)' : '1. Date Range (From / To)'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    aria-label="Filter Date From"
                    value={filters.dateFrom}
                    onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                    className="px-2 py-2 border border-slate-300 rounded-lg font-mono text-[11px]"
                  />
                  <input
                    type="date"
                    aria-label="Filter Date To"
                    value={filters.dateTo}
                    onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                    className="px-2 py-2 border border-slate-300 rounded-lg font-mono text-[11px]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '২. ইনসিডেন্ট টাইপ' : '2. Incident Type'}
                </label>
                <select
                  aria-label="Filter Incident Type"
                  value={filters.incidentType}
                  onChange={(e) =>
                    setFilters({ ...filters, incidentType: e.target.value as any })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Types (Loss & Damage)</option>
                  <option value="Loss">Product Loss Only</option>
                  <option value="Damage">Product Damage Only</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৩. প্রোডাক্ট' : '3. Product'}
                </label>
                <select
                  aria-label="Filter Product"
                  value={filters.productId}
                  onChange={(e) => setFilters({ ...filters, productId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Products</option>
                  {Array.from(
                    new Map(workspace.incidents.map((i) => [i.productId, i.productName])).entries()
                  ).map(([pid, pname]) => (
                    <option key={pid} value={pid}>
                      {pname}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৪. ভ্যারিয়েন্ট' : '4. Variant'}
                </label>
                <input
                  type="text"
                  value={filters.variant}
                  onChange={(e) => setFilters({ ...filters, variant: e.target.value })}
                  placeholder="e.g. Size L, Matte Black"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৫. সেলার / স্টোর' : '5. Seller'}
                </label>
                <select
                  aria-label="Filter Seller"
                  value={filters.seller}
                  onChange={(e) => setFilters({ ...filters, seller: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Sellers</option>
                  {Array.from(new Set(workspace.incidents.map((i) => i.sellerName))).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৬. ওয়্যারহাউস / লোকেশন' : '6. Warehouse / Stock Location'}
                </label>
                <select
                  aria-label="Filter Warehouse Location"
                  value={filters.warehouseLocation}
                  onChange={(e) => setFilters({ ...filters, warehouseLocation: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Locations</option>
                  {workspace.settings.warehouses.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৭. দায়ী পক্ষ (Responsible Party)' : '7. Responsible Party'}
                </label>
                <select
                  aria-label="Filter Responsible Party"
                  value={filters.responsibleParty}
                  onChange={(e) =>
                    setFilters({ ...filters, responsibleParty: e.target.value as any })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Responsible Parties</option>
                  {RESPONSIBLE_PARTIES.map((rp) => (
                    <option key={rp} value={rp}>
                      {rp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৮. ইনসিডেন্ট স্ট্যাটাস' : '8. Incident Status'}
                </label>
                <select
                  aria-label="Filter Incident Status"
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Statuses</option>
                  {[
                    'Draft',
                    'Submitted',
                    'Under Review',
                    'Investigation Required',
                    'Awaiting Evidence',
                    'Awaiting Approval',
                    'Approved',
                    'Rejected',
                    'Stock Adjustment Pending',
                    'Stock Adjusted',
                    'Recovery in Progress',
                    'Partially Recovered',
                    'Resolved',
                    'Closed',
                  ].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? '৯. রিপোর্টকারী কর্মকর্তা (Reported By)' : '9. Reported By'}
                </label>
                <input
                  type="text"
                  value={filters.reportedBy}
                  onChange={(e) => setFilters({ ...filters, reportedBy: e.target.value })}
                  placeholder="Search staff name (e.g. Tanvir, Sabbir, Farhana)..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* 16 Real-Time KPI Cards Grouped into 4 Clean Rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                labelEn: '1. Total Loss Incidents',
                labelBn: '১. মোট লস ইনসিডেন্ট',
                value: dashboardMetrics.totalLossIncidents,
                sub: 'Missing, lost, courier or count discrepancy',
                tone: 'text-rose-700',
              },
              {
                labelEn: '2. Total Damage Incidents',
                labelBn: '২. মোট ড্যামেজ ইনসিডেন্ট',
                value: dashboardMetrics.totalDamageIncidents,
                sub: 'Broken, water-damaged, defective or expired',
                tone: 'text-amber-700',
              },
              {
                labelEn: '3. Pending Review',
                labelBn: '৩. পেন্ডিং রিভিউ',
                value: dashboardMetrics.pendingReview,
                sub: 'Submitted / Under Review / Investigation',
                tone: 'text-slate-900',
              },
              {
                labelEn: '4. Awaiting Approval',
                labelBn: '৪. অ্যাপ্রুভালের অপেক্ষায়',
                value: dashboardMetrics.awaitingApproval,
                sub: 'Ready for Manager / Admin sign-off',
                tone: 'text-[#990000]',
              },
              {
                labelEn: '5. Approved Incidents',
                labelBn: '৫. অনুমোদিত ইনসিডেন্ট',
                value: dashboardMetrics.approvedIncidents,
                sub: 'Verified & approved for action',
                tone: 'text-emerald-700',
              },
              {
                labelEn: '6. Rejected Incidents',
                labelBn: '৬. বাতিলকৃত ইনসিডেন্ট',
                value: dashboardMetrics.rejectedIncidents,
                sub: 'Rejected (Zero stock impact)',
                tone: 'text-slate-600',
              },
              {
                labelEn: '7. Lost Units',
                labelBn: '৭. মোট হারানো ইউনিট',
                value: `${dashboardMetrics.lostUnits} pcs`,
                sub: 'Confirmed lost units across incidents',
                tone: 'text-rose-700',
              },
              {
                labelEn: '8. Damaged Units',
                labelBn: '৮. মোট ক্ষতিগ্রস্ত ইউনিট',
                value: `${dashboardMetrics.damagedUnits} pcs`,
                sub: 'Confirmed damaged units across incidents',
                tone: 'text-amber-700',
              },
              {
                labelEn: '9. Recovered Units',
                labelBn: '৯. উদ্ধারকৃত ইউনিট',
                value: `${dashboardMetrics.recoveredUnits} pcs`,
                sub: 'Found or returned to sellable inventory',
                tone: 'text-emerald-700',
              },
              {
                labelEn: '10. Units Written Off',
                labelBn: '১০. রাইট-অফ ইউনিট',
                value: `${dashboardMetrics.unitsWrittenOff} pcs`,
                sub: 'Permanently deducted via stock adjustment',
                tone: 'text-slate-900',
              },
              {
                labelEn: '11. Total Estimated Loss',
                labelBn: '১১. মোট সম্ভাব্য ক্ষতি',
                value: formatBdtValue(dashboardMetrics.totalEstimatedLossBdt),
                sub: 'Valued at acquisition unit cost basis',
                tone: 'text-slate-900',
              },
              {
                labelEn: '12. Total Approved Loss',
                labelBn: '১২. মোট অনুমোদিত ক্ষতি',
                value: formatBdtValue(dashboardMetrics.totalApprovedLossBdt),
                sub: 'Confirmed financial loss after salvage',
                tone: 'text-rose-700',
              },
              {
                labelEn: '13. Total Recovered Amount',
                labelBn: '১৩. মোট আদায়কৃত ক্ষতিপূরণ',
                value: formatBdtValue(dashboardMetrics.totalRecoveredAmountBdt),
                sub: 'Actual settled cash / credit compensation',
                tone: 'text-emerald-700',
              },
              {
                labelEn: '14. Outstanding Recovery Amount',
                labelBn: '১৪. বকেয়া রিকভারি অ্যামাউন্ট',
                value: formatBdtValue(dashboardMetrics.outstandingRecoveryAmountBdt),
                sub: 'Pending supplier / courier claims',
                tone: 'text-amber-700',
              },
              {
                labelEn: '15. Incidents This Month',
                labelBn: '১৫. চলতি মাসের ইনসিডেন্ট',
                value: dashboardMetrics.incidentsThisMonth,
                sub: 'Recorded in current calendar month',
                tone: 'text-slate-900',
              },
              {
                labelEn: '16. Incidents Awaiting Resolution',
                labelBn: '১৬. নিষ্পত্তির অপেক্ষায় ইনসিডেন্ট',
                value: dashboardMetrics.incidentsAwaitingResolution,
                sub: 'Open workflow before Resolved / Closed',
                tone: 'text-[#990000]',
              },
            ].map((kpi, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between"
              >
                <div className="text-xs font-semibold text-slate-600">
                  {lang === 'bn' ? kpi.labelBn : kpi.labelEn}
                </div>
                <div className={`text-2xl font-bold font-mono tabular-nums mt-2 ${kpi.tone}`}>
                  {kpi.value}
                </div>
                <div className="text-[11px] text-slate-500 mt-1.5">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Breakdown & Recent Incidents Split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Warehouse & Responsible Party Distribution */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'দায়ী পক্ষ অনুযায়ী ক্ষতির বিশ্লেষণ'
                    : 'Financial Loss by Responsible Party'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'প্রকৃত ইনসিডেন্ট রেকর্ড থেকে স্বয়ংক্রিয়ভাবে গণনাকৃত'
                    : 'Derived dynamically from filtered incident records'}
                </p>
              </div>

              <div className="space-y-3">
                {RESPONSIBLE_PARTIES.map((rp) => {
                  const matching = filteredIncidents.filter(
                    (i) => i.responsibleParty === rp && i.status !== 'Rejected'
                  );
                  if (matching.length === 0) return null;
                  const sumBdt = matching.reduce(
                    (acc, item) => acc + (item.estimatedProductCostLossBdt || 0),
                    0
                  );
                  const pct =
                    dashboardMetrics.totalEstimatedLossBdt > 0
                      ? Math.min(
                          100,
                          Math.round((sumBdt / dashboardMetrics.totalEstimatedLossBdt) * 100)
                        )
                      : 0;
                  return (
                    <div key={rp} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between font-medium">
                        <span className="text-slate-800">
                          {rp} ({matching.length})
                        </span>
                        <span className="font-mono tabular-nums font-bold text-slate-900">
                          {formatBdtValue(sumBdt)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#990000] rounded-full"
                          style={{ width: `${Math.max(6, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Incidents Summary Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'সাম্প্রতিক লস ও ড্যামেজ ইনসিডেন্টসমূহ'
                      : 'Recent Loss & Damage Incidents'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'bn'
                      ? 'যেকোনো ইনসিডেন্টে ক্লিক করে বিস্তারিত দেখুন ও অ্যাকশন নিন'
                      : 'Click any incident to inspect full details, evidence, or workflow actions'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSubTab('lossDamageAll')}
                  className="text-xs font-semibold text-[#990000] hover:underline cursor-pointer"
                >
                  {lang === 'bn' ? 'সকল ইনসিডেন্ট দেখুন →' : 'View All Incidents →'}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 pr-3">Incident ID</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Product & Variant</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">Est. Loss</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredIncidents.slice(0, 6).map((inc) => (
                      <tr key={inc.id} className="hover:bg-slate-50/80">
                        <td className="py-3 pr-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {inc.incidentNumber}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`font-semibold ${
                              inc.incidentType === 'Loss' ? 'text-rose-700' : 'text-amber-700'
                            }`}
                          >
                            {inc.incidentType}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{inc.productName}</div>
                          <div className="text-[11px] text-slate-500">
                            {inc.sku} · {inc.variant || 'Standard'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                          {inc.quantityAffected} {inc.unitOfMeasurement}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                          {formatBdtValue(inc.estimatedProductCostLossBdt)}
                        </td>
                        <td className="py-3 px-3">{renderStatusText(inc.status)}</td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedIncidentModal(inc)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            {lang === 'bn' ? 'বিস্তারিত' : 'Inspect'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 2: ALL INCIDENTS (SEARCHABLE, FILTERABLE MASTER LEDGER)
      ==================================================================== */}
      {activeSubTab === 'lossDamageAll' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'Loss', 'Damage'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilters({ ...filters, incidentType: t })}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    filters.incidentType === t
                      ? 'bg-[#990000] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t === 'ALL' ? 'All Incidents' : `Product ${t}`}
                </button>
              ))}
              <select
                aria-label="Filter by Status"
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="ALL">All Statuses</option>
                {[
                  'Draft',
                  'Submitted',
                  'Under Review',
                  'Investigation Required',
                  'Awaiting Evidence',
                  'Awaiting Approval',
                  'Approved',
                  'Rejected',
                  'Stock Adjustment Pending',
                  'Stock Adjusted',
                  'Recovery in Progress',
                  'Partially Recovered',
                  'Resolved',
                  'Closed',
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative min-w-[280px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Incident ID, Product, SKU, Order ID, Staff..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3.5 px-4">Incident ID & Date</th>
                    <th className="py-3.5 px-4">Type & Category</th>
                    <th className="py-3.5 px-4">Product & Variant</th>
                    <th className="py-3.5 px-4">Warehouse / Responsible</th>
                    <th className="py-3.5 px-4 text-right">Qty Affected</th>
                    <th className="py-3.5 px-4 text-right">Est. / Net Loss</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIncidents.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500">
                        No incidents match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredIncidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900">
                            {inc.incidentNumber}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {inc.incidentDate} · {inc.reportedBy.split('(')[0]}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div
                            className={`font-bold ${
                              inc.incidentType === 'Loss' ? 'text-rose-700' : 'text-amber-700'
                            }`}
                          >
                            Product {inc.incidentType}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {inc.incidentType === 'Loss' ? inc.lossCategory : inc.damageCategory}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{inc.productName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {inc.sku} · {inc.variant || 'Standard'} ({inc.stockOwnershipType})
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-slate-800 font-medium">{inc.warehouseLocation}</div>
                          <div className="text-[11px] text-slate-500">
                            Responsible: {inc.responsibleParty}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900">
                            {inc.quantityAffected} {inc.unitOfMeasurement}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Stock: {inc.availableStockBeforeIncident} → {inc.expectedRemainingStock}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900">
                            Est: {formatBdtValue(inc.estimatedProductCostLossBdt)}
                          </div>
                          <div className="text-[11px] text-emerald-700">
                            Rec: {formatBdtValue(inc.actualRecoveryReceivedBdt)} · Net:{' '}
                            {formatBdtValue(inc.estimatedNetLossBdt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">{renderPriorityText(inc.priority)}</td>
                        <td className="py-3.5 px-4">{renderStatusText(inc.status)}</td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedIncidentModal(inc)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                            >
                              {lang === 'bn' ? 'ভিউ' : 'View'}
                            </button>
                            {(inc.status === 'Submitted' ||
                              inc.status === 'Under Review' ||
                              inc.status === 'Awaiting Approval') && (
                              <button
                                type="button"
                                onClick={() => onSelectSubTab('lossDamagePendingApproval')}
                                className="px-2.5 py-1.5 rounded-lg bg-[#990000] text-white font-semibold cursor-pointer"
                              >
                                {lang === 'bn' ? 'রিভিউ' : 'Review'}
                              </button>
                            )}
                            {inc.status === 'Approved' && !inc.stockAdjusted && (
                              <button
                                type="button"
                                onClick={() => onSelectSubTab('lossDamageStockAdjustments')}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                              >
                                {lang === 'bn' ? 'স্টক অ্যাডজাস্ট' : 'Adjust Stock'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGES 3 & 4: REPORT PRODUCT LOSS & REPORT PRODUCT DAMAGE
          (SHARED INCIDENT REPORTING FORM + CONDITIONAL SECTIONS)
      ==================================================================== */}
      {(activeSubTab === 'lossDamageReportLoss' || activeSubTab === 'lossDamageReportDamage') && (
        <div className="space-y-6">
          {formErrors.length > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-900 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Please resolve the following validation requirements:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {formErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* CARD A: INCIDENT IDENTIFICATION */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'A. ইনসিডেন্ট পরিচিতি (Incident Identification)'
                    : 'A. Incident Identification'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'স্বয়ংক্রিয় ইনসিডেন্ট আইডি, তারিখ, প্রায়োরিটি, ওয়্যারহাউস এবং সম্পর্কিত অর্ডার/সাপ্লায়ার রেফারেন্স'
                    : 'Auto-generated Incident ID, dates, priority, warehouse location, and related order/purchase references'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSubTab('lossDamageReportLoss')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    incidentForm.incidentType === 'Loss'
                      ? 'bg-[#990000] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Product Loss
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSubTab('lossDamageReportDamage')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    incidentForm.incidentType === 'Damage'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Product Damage
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Incident ID (Auto-Generated)
                </label>
                <input
                  type="text"
                  disabled
                  value={`INC-${new Date().getFullYear()}-${1001 + workspace.incidents.length}`}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold text-slate-700"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Incident Date *
                </label>
                <input
                  type="date"
                  required
                  value={incidentForm.incidentDate || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, incidentDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Discovery Date *
                </label>
                <input
                  type="date"
                  required
                  value={incidentForm.discoveryDate || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, discoveryDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Priority / Severity Level *
                </label>
                <select
                  value={incidentForm.priority || 'Medium'}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      priority: e.target.value as IncidentPriority,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Warehouse / Location *
                </label>
                <select
                  value={incidentForm.warehouseLocation || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, warehouseLocation: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {workspace.settings.warehouses.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reported By & Role
                </label>
                <input
                  type="text"
                  value={incidentForm.reportedBy || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, reportedBy: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Department / Team
                </label>
                <input
                  type="text"
                  value={incidentForm.departmentOrTeam || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, departmentOrTeam: e.target.value })
                  }
                  placeholder="e.g. Inbound QC / Dispatch Team"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Internal Reference Number
                </label>
                <input
                  type="text"
                  value={incidentForm.internalReferenceNumber || ''}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      internalReferenceNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Related Order ID (if applicable)
                </label>
                <input
                  type="text"
                  value={incidentForm.relatedOrderId || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, relatedOrderId: e.target.value })
                  }
                  placeholder="e.g. ORD-90241"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Related Purchase ID (if applicable)
                </label>
                <input
                  type="text"
                  value={incidentForm.relatedPurchaseId || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, relatedPurchaseId: e.target.value })
                  }
                  placeholder="e.g. PO-2026-114"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Related External Party Type
                </label>
                <select
                  value={incidentForm.relatedExternalPartyType || ''}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      relatedExternalPartyType: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">None (Internal Only)</option>
                  <option value="Supplier">Supplier</option>
                  <option value="Dealer">Dealer</option>
                  <option value="Dropshipping Partner">Dropshipping Partner</option>
                  <option value="Courier Company">Courier Company</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Supplier / Dealer / Partner / Courier Name
                </label>
                <input
                  type="text"
                  value={incidentForm.relatedExternalPartyName || ''}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      relatedExternalPartyName: e.target.value,
                    })
                  }
                  placeholder="e.g. Steadfast Courier / SoundCore BD"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* CARD B: PRODUCT INFORMATION (CATALOG LINKED) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'B. প্রোডাক্ট ও স্টক মালিকানা তথ্য (Product Information)'
                  : 'B. Product Information (Linked to Catalog & Inventory)'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'ক্যাটালগ থেকে প্রোডাক্ট নির্বাচন করলে SKU, বারকোড, ব্র্যান্ড, ক্রয়মূল্য এবং বর্তমান স্টক স্বয়ংক্রিয়ভাবে যুক্ত হবে'
                  : 'Select an existing catalog product to auto-populate SKU, barcode, category, brand, ownership, and current stock'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Select Catalog Product *
                </label>
                <select
                  value={incidentForm.productId || ''}
                  onChange={(e) => handleProductSelectInForm(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {catalogProducts.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.title} ({p.sku || `#${p.id}`}) — Available Stock: {p.stockQuantity ?? 0}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">SKU</label>
                <input
                  type="text"
                  value={incidentForm.sku || ''}
                  onChange={(e) => setIncidentForm({ ...incidentForm, sku: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Barcode / EAN</label>
                <input
                  type="text"
                  value={incidentForm.barcode || ''}
                  onChange={(e) => setIncidentForm({ ...incidentForm, barcode: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Variant / Size / Color {incidentForm.hasVariants ? '*' : ''}
                </label>
                <input
                  type="text"
                  required={Boolean(incidentForm.hasVariants)}
                  value={incidentForm.variant || ''}
                  onChange={(e) => setIncidentForm({ ...incidentForm, variant: e.target.value })}
                  placeholder="e.g. Size L · Royal Navy"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Batch / Lot Number
                </label>
                <input
                  type="text"
                  value={incidentForm.batchOrLotNumber || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, batchOrLotNumber: e.target.value })
                  }
                  placeholder="e.g. BATCH-2026-Q1"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Serial Number (if tracked)
                </label>
                <input
                  type="text"
                  value={incidentForm.serialNumber || ''}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, serialNumber: e.target.value })
                  }
                  placeholder="e.g. SN-99012A"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Stock Ownership Type *
                </label>
                <select
                  value={incidentForm.stockOwnershipType || 'Own Stock'}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      stockOwnershipType: e.target.value as StockOwnershipType,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Own Stock">Own Stock</option>
                  <option value="Supplier Stock">Supplier Stock</option>
                  <option value="Dealer Stock">Dealer Stock</option>
                  <option value="Partner Stock">Partner Stock</option>
                  <option value="Marketplace Stock">Marketplace Stock</option>
                </select>
              </div>
            </div>
          </div>

          {/* CARD C: QUANTITY & STOCK INFORMATION */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'C. পরিমাণ ও স্টক হিসাব (Quantity & Stock Information)'
                  : 'C. Quantity & Stock Information'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'ড্রাফট হিসেবে সেভ করলে স্টক কমবে না। শুধুমাত্র অনুমোদনের পর নিয়ন্ত্রিত স্টক অ্যাডজাস্টমেন্টের মাধ্যমে স্টক আপডেট হবে।'
                  : 'Saving as Draft never deducts stock. Quantities cannot exceed available stock without an authorized exception.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Available Stock Before Incident
                </label>
                <input
                  type="number"
                  disabled
                  value={incidentForm.availableStockBeforeIncident ?? 0}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Quantity Affected *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={incidentForm.quantityAffected ?? 1}
                  onChange={(e) => {
                    const q = Math.max(0, Number(e.target.value) || 0);
                    const avail = Number(incidentForm.availableStockBeforeIncident) || 0;
                    setIncidentForm({
                      ...incidentForm,
                      quantityAffected: q,
                      quantityConfirmedLostOrDamaged: q,
                      quantityUnsellable: Math.max(0, q - (Number(incidentForm.quantitySalvageable) || 0)),
                      expectedRemainingStock: Math.max(0, avail - q),
                      stockDiscrepancy: q,
                    });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold text-[#990000]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Quantity Confirmed {incidentForm.incidentType}
                </label>
                <input
                  type="number"
                  min={0}
                  value={incidentForm.quantityConfirmedLostOrDamaged ?? 1}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      quantityConfirmedLostOrDamaged: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Quantity Recovered / Found
                </label>
                <input
                  type="number"
                  min={0}
                  value={incidentForm.quantityRecoveredOrFound ?? 0}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      quantityRecoveredOrFound: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-emerald-700"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Quantity Salvageable
                </label>
                <input
                  type="number"
                  min={0}
                  value={incidentForm.quantitySalvageable ?? 0}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      quantitySalvageable: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Quantity Unsellable
                </label>
                <input
                  type="number"
                  min={0}
                  value={incidentForm.quantityUnsellable ?? 1}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      quantityUnsellable: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Expected Remaining Sellable Stock
                </label>
                <input
                  type="number"
                  disabled
                  value={incidentForm.expectedRemainingStock ?? 0}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
                />
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(incidentForm.authorizedStockException)}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        authorizedStockException: e.target.checked,
                      })
                    }
                    className="rounded w-4 h-4 cursor-pointer"
                  />
                  <span>Authorized Stock Exception</span>
                </label>
              </div>
            </div>

            {incidentForm.authorizedStockException && (
              <div className="text-xs">
                <label className="block font-semibold text-slate-700 mb-1">
                  Exception Explanation (Required when affected quantity exceeds system sellable stock) *
                </label>
                <input
                  type="text"
                  value={incidentForm.stockExceptionExplanation || ''}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      stockExceptionExplanation: e.target.value,
                    })
                  }
                  placeholder="Explain why physical loss/damage exceeds recorded system stock (e.g. unposted receiving batch)..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>

          {/* CONDITIONAL SECTION 4: PRODUCT LOSS SPECIFIC FIELDS */}
          {incidentForm.incidentType === 'Loss' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? '4. প্রোডাক্ট লস স্পেসিফিক বিবরণ (Product Loss Details & Neutral Investigation)'
                    : '4. Product Loss Details & Neutral Investigation'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'সন্দেহজনক চুরির ক্ষেত্রে প্রমাণ নিশ্চিত না হওয়া পর্যন্ত নিরপেক্ষ ইনভেস্টিগেশন স্ট্যাটাস বজায় থাকবে'
                    : 'Suspected theft is recorded as a neutral investigation status until supporting evidence confirms a conclusion'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Loss Category *
                  </label>
                  <select
                    value={incidentForm.lossCategory || 'Missing Inventory'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        lossCategory: e.target.value as LossCategory,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    {LOSS_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Last Known Location
                  </label>
                  <input
                    type="text"
                    value={incidentForm.lastKnownLocation || ''}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, lastKnownLocation: e.target.value })
                    }
                    placeholder="e.g. Tejgaon Hub Dispatch Bay 2"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Courier / Delivery Company (if lost in transit)
                  </label>
                  <input
                    type="text"
                    value={incidentForm.courierCompany || ''}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, courierCompany: e.target.value })
                    }
                    placeholder="e.g. Steadfast / Pathao / RedX"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tracking Number / Consignment ID
                  </label>
                  <input
                    type="text"
                    value={incidentForm.trackingNumber || ''}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, trackingNumber: e.target.value })
                    }
                    placeholder="e.g. SF-BD-9981204"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Security / CCTV Reference
                  </label>
                  <input
                    type="text"
                    value={incidentForm.securityCctvReference || ''}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        securityCctvReference: e.target.value,
                      })
                    }
                    placeholder="e.g. CCTV-CAM04-1815"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Suspected Theft Investigation Status
                  </label>
                  <select
                    value={incidentForm.suspectedTheftStatus || 'Not Applicable'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        suspectedTheft: e.target.value !== 'Not Applicable',
                        suspectedTheftStatus: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Not Applicable">Not Applicable</option>
                    <option value="Under Neutral Investigation">
                      Under Neutral Investigation (Unconfirmed)
                    </option>
                    <option value="Evidence Confirmed">Evidence Confirmed</option>
                    <option value="Ruled Out">Ruled Out</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Possible Cause & Initial Findings *
                  </label>
                  <input
                    type="text"
                    required
                    value={incidentForm.possibleCause || ''}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, possibleCause: e.target.value })
                    }
                    placeholder="Describe how the loss was discovered, stock count discrepancy, or transit handover details..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Police / GD Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={incidentForm.policeOrGdReference || ''}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, policeOrGdReference: e.target.value })
                    }
                    placeholder="e.g. GD-TEJ-2026-441"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* CONDITIONAL SECTION 5: PRODUCT DAMAGE SPECIFIC FIELDS */}
          {incidentForm.incidentType === 'Damage' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? '5. প্রোডাক্ট ড্যামেজ স্পেসিফিক বিবরণ (Product Damage Inspection & Disposition)'
                    : '5. Product Damage Inspection, Severity & Disposition'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'ড্যামেজ ক্যাটাগরি, সিভিয়ারিটি, মেরামতযোগ্যতা এবং প্রস্তাবিত ডিসপোজিশন নির্ধারণ করুন'
                    : 'Specify damage category, severity, stage, repairability/salvageability, and recommended inventory outcome'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Damage Category *
                  </label>
                  <select
                    value={incidentForm.damageCategory || 'Broken'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        damageCategory: e.target.value as DamageCategory,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    {DAMAGE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Damage Severity *
                  </label>
                  <select
                    value={incidentForm.damageSeverity || 'Moderate'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        damageSeverity: e.target.value as DamageSeverity,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    <option value="Minor">Minor</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Major">Major (Requires Photo Evidence)</option>
                    <option value="Critical">Critical (Requires Photo Evidence)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Damage Stage *
                  </label>
                  <select
                    value={incidentForm.damageStage || 'During Receiving'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        damageStage: e.target.value as DamageStage,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {DAMAGE_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Repairability
                  </label>
                  <select
                    value={incidentForm.repairability || 'Partially Repairable'}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, repairability: e.target.value as any })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Repairable">Repairable</option>
                    <option value="Partially Repairable">Partially Repairable</option>
                    <option value="Not Repairable">Not Repairable</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Salvageability
                  </label>
                  <select
                    value={incidentForm.salvageability || 'Parts Salvageable'}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, salvageability: e.target.value as any })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Fully Salvageable">Fully Salvageable</option>
                    <option value="Parts Salvageable">Parts Salvageable</option>
                    <option value="Not Salvageable">Not Salvageable</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Recommended Resolution Outcome
                  </label>
                  <select
                    value={incidentForm.recommendedResolution || 'Move to Damaged Inventory'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        recommendedResolution: e.target.value as DamageDispositionOutcome,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    {DAMAGE_DISPOSITIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Damage Cause & Product Condition Notes
                  </label>
                  <input
                    type="text"
                    value={incidentForm.damageCause || ''}
                    onChange={(e) =>
                      setIncidentForm({ ...incidentForm, damageCause: e.target.value })
                    }
                    placeholder="Describe physical condition, packaging state, and cause of damage..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="flex items-center gap-5 pt-5">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(incidentForm.warrantyEligibility)}
                      onChange={(e) =>
                        setIncidentForm({
                          ...incidentForm,
                          warrantyEligibility: e.target.checked,
                        })
                      }
                      className="rounded w-4 h-4"
                    />
                    <span>Warranty Eligible</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(incidentForm.returnEligibility)}
                      onChange={(e) =>
                        setIncidentForm({
                          ...incidentForm,
                          returnEligibility: e.target.checked,
                        })
                      }
                      className="rounded w-4 h-4"
                    />
                    <span>Supplier Return Eligible</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6 & 7: EVIDENCE UPLOADS + FINANCIAL LOSS VALUATION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Section 6: Photos & Evidence Uploads */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? '6. ছবি ও প্রমাণাদি আপলোড (Photos & Supporting Evidence)'
                    : '6. Photos & Supporting Evidence'}
                </h2>
                <p className="text-xs text-slate-500">
                  Mandatory for Major/Critical damage or incidents ≥{' '}
                  {formatBdtValue(workspace.settings.requirePhotoAboveValueBdt)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    File Name / Reference
                  </label>
                  <input
                    type="text"
                    value={newAttachmentName}
                    onChange={(e) => setNewAttachmentName(e.target.value)}
                    placeholder="e.g. damaged_box_lot2.jpg"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Attachment Type
                  </label>
                  <select
                    value={newAttachmentType}
                    onChange={(e) =>
                      setNewAttachmentType(e.target.value as EvidenceAttachmentType)
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {ATTACHMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleAddEvidenceToForm}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>+ Attach Evidence</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {(incidentForm.evidenceAttachments || []).length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                    No evidence attachments added yet. Click &ldquo;+ Attach Evidence&rdquo; above.
                  </div>
                ) : (
                  (incidentForm.evidenceAttachments || []).map((att) => (
                    <div
                      key={att.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{att.fileName}</div>
                        <div className="text-[11px] text-slate-500">
                          {att.attachmentType} · Uploaded by {att.uploadedBy} ({att.uploadedByRole})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setIncidentForm((prev) => ({
                            ...prev,
                            evidenceAttachments: (prev.evidenceAttachments || []).filter(
                              (x) => x.id !== att.id
                            ),
                          }))
                        }
                        className="text-rose-600 hover:underline font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Section 7: Financial Loss Calculation */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? '7. আর্থিক ক্ষতির হিসাব (Financial Loss Calculation)'
                    : '7. Financial Loss Calculation (Acquisition Cost Basis)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Calculated using unit acquisition cost (never retail selling price by default)
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Unit Cost Basis (BDT) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={incidentForm.unitCostAtIncidentBdt ?? 0}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        unitCostAtIncidentBdt: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Est. Repair Cost (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={incidentForm.estimatedRepairCostBdt ?? 0}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        estimatedRepairCostBdt: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Est. Salvage Value (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={incidentForm.estimatedSalvageValueBdt ?? 0}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        estimatedSalvageValueBdt: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-emerald-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Responsible Party *
                  </label>
                  <select
                    value={incidentForm.responsibleParty || 'Internal Handling'}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        responsibleParty: e.target.value as ResponsiblePartyType,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {RESPONSIBLE_PARTIES.map((rp) => (
                      <option key={rp} value={rp}>
                        {rp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Expected Recovery Claim (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={incidentForm.expectedRecoveryAmountBdt ?? 0}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        expectedRecoveryAmountBdt: Number(e.target.value),
                        claimEligible: Number(e.target.value) > 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Actual Recovery Received (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={incidentForm.actualRecoveryReceivedBdt ?? 0}
                    onChange={(e) =>
                      setIncidentForm({
                        ...incidentForm,
                        actualRecoveryReceivedBdt: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-emerald-700"
                  />
                </div>
              </div>

              {/* Financial Valuation Summary Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    Est. Product Loss
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {formatBdtValue(calculatedFormFinancials.estimatedProductCostLossBdt)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    Salvage Value
                  </span>
                  <span className="text-sm font-bold text-emerald-700">
                    -{formatBdtValue(calculatedFormFinancials.estimatedSalvageValueBdt)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    Outstanding Claim
                  </span>
                  <span className="text-sm font-bold text-amber-700">
                    {formatBdtValue(calculatedFormFinancials.outstandingRecoveryBdt)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    Est. Net Financial Loss
                  </span>
                  <span className="text-sm font-bold text-[#990000]">
                    {formatBdtValue(calculatedFormFinancials.estimatedNetLossBdt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* FORM FOOTER ACTIONS: SAVE AS DRAFT vs SUBMIT INCIDENT */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'নোট: ড্রাফট বা সাবমিট কোনোটিতেই তাৎক্ষণিক স্টক কাটা হয় না। অ্যাপ্রুভালের পর স্টক অ্যাডজাস্টমেন্ট ট্যাব থেকে স্টক আপডেট হবে।'
                : 'Note: Neither Save as Draft nor Submit deducts inventory immediately. Inventory moves only after approval in Stock Adjustments.'}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSaveOrSubmitIncident(true)}
                className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'ড্রাফট হিসেবে সেভ করুন (Save as Draft)' : 'Save as Draft'}
              </button>
              <button
                type="button"
                onClick={() => handleSaveOrSubmitIncident(false)}
                className="px-5 py-2.5 rounded-lg bg-[#990000] hover:bg-[#7f0000] text-white text-xs font-semibold shadow-2xs cursor-pointer"
              >
                {lang === 'bn'
                  ? `সাবমিট করুন (Submit ${incidentForm.incidentType} Report)`
                  : `Submit ${incidentForm.incidentType} Report`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 5: PENDING REVIEW & APPROVAL QUEUE
      ==================================================================== */}
      {activeSubTab === 'lossDamagePendingApproval' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'পেন্ডিং রিভিউ ও অ্যাপ্রুভাল কিউ (Pending Review & Approval)'
                  : 'Pending Review & Approval Queue'}
              </h2>
              <p className="text-xs text-slate-500">
                High-Value Threshold:{' '}
                <span className="font-mono font-bold">
                  {formatBdtValue(workspace.settings.highValueApprovalThresholdBdt)}
                </span>{' '}
                or{' '}
                <span className="font-mono font-bold">
                  {workspace.settings.highQuantityApprovalThresholdUnits} units
                </span>{' '}
                · Self-Approval Protection:{' '}
                <span className="font-semibold text-emerald-700">
                  {workspace.settings.preventSelfApproval ? 'Active' : 'Disabled'}
                </span>
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600">
              Current Reviewer Role: <strong className="text-slate-900">{activeRole}</strong>
            </div>
          </div>

          {workspace.incidents.filter((i) =>
            ['Submitted', 'Under Review', 'Awaiting Approval', 'Awaiting Evidence'].includes(
              i.status
            )
          ).length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              All submitted incidents have been reviewed.
            </div>
          ) : (
            workspace.incidents
              .filter((i) =>
                ['Submitted', 'Under Review', 'Awaiting Approval', 'Awaiting Evidence'].includes(
                  i.status
                )
              )
              .map((inc) => {
                const isHighThreshold =
                  inc.estimatedProductCostLossBdt >=
                    workspace.settings.highValueApprovalThresholdBdt ||
                  inc.quantityAffected >= workspace.settings.highQuantityApprovalThresholdUnits;

                return (
                  <div
                    key={inc.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">
                          {inc.incidentNumber}
                        </span>
                        {renderStatusText(inc.status)}
                        <span className="text-xs text-slate-500">
                          · {inc.incidentType} ({inc.incidentType === 'Loss' ? inc.lossCategory : inc.damageCategory})
                        </span>
                        {isHighThreshold && (
                          <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            High-Value / High-Qty Threshold (Admin Approval Required)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        Reported by {inc.reportedBy} on {inc.incidentDate}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-slate-500 block">Product & Variant</span>
                        <span className="font-bold text-slate-900 block mt-0.5">
                          {inc.productName}
                        </span>
                        <span className="font-mono text-slate-500">
                          {inc.sku} · {inc.variant}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Quantities</span>
                        <span className="font-mono font-bold text-slate-900 block mt-0.5">
                          Affected: {inc.quantityAffected} {inc.unitOfMeasurement}
                        </span>
                        <span className="font-mono text-slate-500">
                          Salvageable: {inc.quantitySalvageable} · Unsellable: {inc.quantityUnsellable}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Financial Valuation</span>
                        <span className="font-mono font-bold text-[#990000] block mt-0.5">
                          Est. Loss: {formatBdtValue(inc.estimatedProductCostLossBdt)}
                        </span>
                        <span className="font-mono text-slate-500">
                          Unit Cost: {formatBdtValue(inc.unitCostAtIncidentBdt)} · Salvage:{' '}
                          {formatBdtValue(inc.estimatedSalvageValueBdt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Evidence & Warehouse</span>
                        <span className="font-semibold text-slate-900 block mt-0.5">
                          {inc.evidenceAttachments.length} Attachment(s)
                        </span>
                        <span className="text-slate-500">{inc.warehouseLocation}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-700 mb-1">
                          Reviewer / Approver Decision Note (Required for Rejection)
                        </label>
                        <input
                          type="text"
                          value={reviewCommentInput[inc.id] || ''}
                          onChange={(e) =>
                            setReviewCommentInput({
                              ...reviewCommentInput,
                              [inc.id]: e.target.value,
                            })
                          }
                          placeholder="Enter verification note, approval instruction, or rejection reason..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Approved Financial Loss (BDT)
                        </label>
                        <input
                          type="number"
                          value={
                            approvedLossOverride[inc.id] !== undefined
                              ? approvedLossOverride[inc.id]
                              : inc.reviewedLossBdt || inc.estimatedProductCostLossBdt
                          }
                          onChange={(e) =>
                            setApprovedLossOverride({
                              ...approvedLossOverride,
                              [inc.id]: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          handleIncidentWorkflowDecision(
                            inc,
                            'Awaiting Evidence',
                            'Additional Information Requested'
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Request Evidence
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleIncidentWorkflowDecision(
                            inc,
                            'Investigation Required',
                            'Review Started'
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Send to Investigation
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleIncidentWorkflowDecision(inc, 'Rejected', 'Approval Rejected')
                        }
                        className="px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                      >
                        Reject Incident
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleIncidentWorkflowDecision(inc, 'Approved', 'Approval Granted')
                        }
                        className="px-4 py-1.5 rounded-lg bg-[#990000] hover:bg-[#7f0000] text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve Incident
                      </button>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}

      {/* ====================================================================
          PAGE 6: INVESTIGATION & RESOLUTION WORKSPACE
      ==================================================================== */}
      {activeSubTab === 'lossDamageInvestigation' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn'
                ? 'ইনভেস্টিগেশন ও রুট-কজ রেজোলিউশন (Investigation & Resolution)'
                : 'Investigation & Root-Cause Resolution Workspace'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Document CCTV references, witness statements, neutral suspected-theft verification,
              and final root-cause conclusions.
            </p>
          </div>

          {workspace.incidents.map((inc) => {
            const draft = investigationDrafts[inc.id] || {
              investigationNotes: inc.investigationNotes || '',
              securityCctvReference: inc.securityCctvReference || '',
              witnessesOrStaff: inc.witnessesOrStaff || '',
              suspectedTheftStatus: inc.suspectedTheftStatus || 'Not Applicable',
              finalInvestigationResult: inc.finalInvestigationResult || '',
              responsibleParty: inc.responsibleParty,
              recommendedResolution: inc.recommendedResolution || 'Move to Damaged Inventory',
            };

            return (
              <div
                key={inc.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900">
                      {inc.incidentNumber}
                    </span>
                    {renderStatusText(inc.status)}
                    <span className="text-xs font-semibold text-slate-700">
                      · {inc.productName} ({inc.quantityAffected} {inc.unitOfMeasurement})
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-500">{inc.warehouseLocation}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Security / CCTV Reference
                    </label>
                    <input
                      type="text"
                      value={draft.securityCctvReference}
                      onChange={(e) =>
                        setInvestigationDrafts({
                          ...investigationDrafts,
                          [inc.id]: { ...draft, securityCctvReference: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Suspected Theft Verification Status
                    </label>
                    <select
                      value={draft.suspectedTheftStatus}
                      onChange={(e) =>
                        setInvestigationDrafts({
                          ...investigationDrafts,
                          [inc.id]: { ...draft, suspectedTheftStatus: e.target.value as any },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Not Applicable">Not Applicable</option>
                      <option value="Under Neutral Investigation">
                        Under Neutral Investigation
                      </option>
                      <option value="Evidence Confirmed">Evidence Confirmed</option>
                      <option value="Ruled Out">Ruled Out</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Confirmed Responsible Party
                    </label>
                    <select
                      value={draft.responsibleParty}
                      onChange={(e) =>
                        setInvestigationDrafts({
                          ...investigationDrafts,
                          [inc.id]: {
                            ...draft,
                            responsibleParty: e.target.value as ResponsiblePartyType,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {RESPONSIBLE_PARTIES.map((rp) => (
                        <option key={rp} value={rp}>
                          {rp}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Investigation Findings & Witness Notes
                    </label>
                    <input
                      type="text"
                      value={draft.investigationNotes}
                      onChange={(e) =>
                        setInvestigationDrafts({
                          ...investigationDrafts,
                          [inc.id]: { ...draft, investigationNotes: e.target.value },
                        })
                      }
                      placeholder="Record physical audit findings, scanner logs, and staff statements..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Final Investigation Conclusion
                    </label>
                    <input
                      type="text"
                      value={draft.finalInvestigationResult}
                      onChange={(e) =>
                        setInvestigationDrafts({
                          ...investigationDrafts,
                          [inc.id]: { ...draft, finalInvestigationResult: e.target.value },
                        })
                      }
                      placeholder="Final verified root cause..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleSaveInvestigationFindings(inc, false)}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Save Findings
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveInvestigationFindings(inc, true)}
                    className="px-4 py-1.5 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
                  >
                    Complete Investigation & Send to Approval
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          PAGE 7: CONTROLLED STOCK ADJUSTMENTS & INVENTORY STATE LEDGER
      ==================================================================== */}
      {activeSubTab === 'lossDamageStockAdjustments' && (
        <div className="space-y-6">
          {/* Approved Incidents Eligible for Stock Adjustment */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'অনুমোদিত ইনসিডেন্টের নিয়ন্ত্রিত স্টক অ্যাডজাস্টমেন্ট (Post Controlled Stock Adjustment)'
                  : 'Approved Incidents Ready for Controlled Stock Adjustment'}
              </h2>
              <p className="text-xs text-slate-500">
                Draft and Rejected incidents are strictly blocked from altering stock. Duplicate
                deductions for the same incident are automatically prevented.
              </p>
            </div>

            {workspace.incidents.filter((i) => !i.stockAdjusted && i.status === 'Approved')
              .length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                No unadjusted Approved incidents waiting in queue. Approve a pending incident first,
                or inspect the posted Stock Adjustment Ledger below.
              </div>
            ) : (
              workspace.incidents
                .filter((i) => !i.stockAdjusted && i.status === 'Approved')
                .map((inc) => (
                  <div
                    key={inc.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-slate-900">
                          {inc.incidentNumber}
                        </span>{' '}
                        · <span className="font-semibold">{inc.productName}</span> ({inc.sku} ·{' '}
                        {inc.variant})
                      </div>
                      <span className="font-mono font-bold text-[#990000]">
                        Qty to Adjust:{' '}
                        {inc.quantityUnsellable ||
                          inc.quantityConfirmedLostOrDamaged ||
                          inc.quantityAffected}{' '}
                        {inc.unitOfMeasurement}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Target Stock State *
                        </label>
                        <select
                          value={
                            selectedAdjState[inc.id] ||
                            inc.targetStockState ||
                            (inc.incidentType === 'Loss' ? 'Written Off' : 'Damaged')
                          }
                          onChange={(e) =>
                            setSelectedAdjState({
                              ...selectedAdjState,
                              [inc.id]: e.target.value as StockStateType,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                        >
                          <option value="Written Off">Written Off (Permanent Deduction)</option>
                          <option value="Damaged">Damaged Inventory</option>
                          <option value="Quarantined">Quarantined (Hold for Inspection/RMA)</option>
                          <option value="Returned">Returned to Supplier / Dealer</option>
                          <option value="Sellable">Retain as Sellable (Salvaged / Repaired)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Disposition Outcome
                        </label>
                        <select
                          value={
                            selectedAdjDisposition[inc.id] ||
                            inc.recommendedResolution ||
                            'Move to Damaged Inventory'
                          }
                          onChange={(e) =>
                            setSelectedAdjDisposition({
                              ...selectedAdjDisposition,
                              [inc.id]: e.target.value as DamageDispositionOutcome,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                        >
                          {DAMAGE_DISPOSITIONS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Adjustment Ledger Note *
                        </label>
                        <input
                          type="text"
                          value={adjReasonInput[inc.id] || ''}
                          onChange={(e) =>
                            setAdjReasonInput({ ...adjReasonInput, [inc.id]: e.target.value })
                          }
                          placeholder="Reason for stock movement..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handlePostControlledStockAdjustment(inc)}
                        className="px-4 py-2 rounded-lg bg-[#990000] hover:bg-[#7f0000] text-white font-semibold cursor-pointer"
                      >
                        Post Controlled Stock Adjustment
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>

          {/* Posted Stock Adjustments Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'পোস্টকৃত স্টক অ্যাডজাস্টমেন্ট লেজার (Traceable Stock Movement Ledger)'
                    : 'Traceable Stock Adjustment Ledger'}
                </h3>
                <p className="text-xs text-slate-500">
                  Every inventory deduction or state transition is linked to an approved incident ID
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Adjustment ID</th>
                    <th className="py-3 px-4">Incident ID</th>
                    <th className="py-3 px-4">Product & Variant</th>
                    <th className="py-3 px-4">Stock State Movement</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4 text-right">Prev → New Sellable</th>
                    <th className="py-3 px-4">Approved & Posted By</th>
                    <th className="py-3 px-4 text-right">Reversal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.adjustments.map((adj) => (
                    <tr key={adj.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {adj.adjustmentNumber}
                        <div className="text-[11px] text-slate-400 font-normal">
                          {adj.timestamp.slice(0, 10)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#990000]">
                        {adj.incidentNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{adj.productName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {adj.sku} · {adj.variant}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-semibold text-slate-800">
                          {adj.fromStockState} → {adj.toStockState}
                        </span>
                        <div className="text-[11px] text-slate-500">{adj.reason}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold">
                        {adj.quantityAdjusted} {adj.unitOfMeasurement}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {adj.previousSellableStock} →{' '}
                        <strong className="text-slate-900">{adj.newSellableStock}</strong>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-slate-600">
                        <div>Approved: {adj.approvedBy}</div>
                        <div>Posted: {adj.postedBy}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {adj.isReversed ? (
                          <span className="text-[11px] font-mono text-rose-700 font-semibold">
                            Reversed ({adj.reversalReference})
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReverseStockAdjustment(adj)}
                            className="px-2.5 py-1 rounded-md border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            Reverse
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 8: COMPENSATION & RECOVERY CLAIMS (SUPPLIER, DEALER, PARTNER, COURIER)
      ==================================================================== */}
      {activeSubTab === 'lossDamageCompensation' && (
        <div className="space-y-6">
          {/* Create External Compensation Claim Card */}
          <form
            onSubmit={handleCreateExternalClaim}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4"
          >
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'সাপ্লায়ার, ডিলার, পার্টনার বা কুরিয়ার কম্পেনসেশন ক্লেইম তৈরি করুন'
                  : 'Create External Compensation & Recovery Claim'}
              </h2>
              <p className="text-xs text-slate-500">
                Pending claims do not reduce net financial loss until compensation is confirmed as
                received/settled.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Linked Incident *
                </label>
                <select
                  required
                  value={newClaimIncidentId}
                  onChange={(e) => setNewClaimIncidentId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Select Incident --</option>
                  {workspace.incidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.incidentNumber} · {inc.productName} (Est. Loss:{' '}
                      {formatBdtValue(inc.estimatedProductCostLossBdt)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  External Party Type *
                </label>
                <select
                  value={newClaimPartyType}
                  onChange={(e) =>
                    setNewClaimPartyType(e.target.value as ExternalClaimPartyType)
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Courier Company">Courier Company</option>
                  <option value="Supplier">Supplier</option>
                  <option value="Dealer">Dealer</option>
                  <option value="Dropshipping Partner">Dropshipping Partner</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Entity Name *
                </label>
                <input
                  type="text"
                  required
                  value={newClaimPartyName}
                  onChange={(e) => setNewClaimPartyName(e.target.value)}
                  placeholder="e.g. Steadfast Courier"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Claim Amount (BDT) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newClaimAmount}
                  onChange={(e) => setNewClaimAmount(e.target.value)}
                  placeholder="e.g. 4350"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full px-4 py-2 rounded-lg bg-[#990000] hover:bg-[#7f0000] text-white font-semibold cursor-pointer"
                >
                  + Submit Claim
                </button>
              </div>
            </div>
          </form>

          {/* Claims List & Settlement Recording */}
          <div className="space-y-4">
            {workspace.claims.map((clm) => {
              const sInput = settlementInput[clm.id] || {
                receivedBdt: String(
                  clm.actualCompensationReceivedBdt || clm.agreedCompensationBdt || clm.claimAmountBdt
                ),
                ref: clm.settlementReference || '',
                status: clm.claimStatus,
              };

              return (
                <div
                  key={clm.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900">
                        {clm.claimNumber}
                      </span>
                      <span className="font-mono text-slate-500">
                        (Incident: {clm.incidentNumber})
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-semibold text-slate-800">
                        {clm.claimStatus}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-700">
                      {clm.partyType}: <span className="text-slate-900">{clm.partyName}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-mono tabular-nums">
                    <div>
                      <span className="text-slate-500 font-sans block">Product</span>
                      <span className="font-sans font-semibold text-slate-900">
                        {clm.productName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans block">Claimed Amount</span>
                      <span className="font-bold text-slate-900">
                        {formatBdtValue(clm.claimAmountBdt)} ({clm.compensationType})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans block">
                        Actual Compensation Received
                      </span>
                      <span className="font-bold text-emerald-700">
                        {formatBdtValue(clm.actualCompensationReceivedBdt)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans block">Outstanding Claim</span>
                      <span className="font-bold text-amber-700">
                        {formatBdtValue(
                          Math.max(0, clm.claimAmountBdt - clm.actualCompensationReceivedBdt)
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Update Claim Status
                      </label>
                      <select
                        value={sInput.status}
                        onChange={(e) =>
                          setSettlementInput({
                            ...settlementInput,
                            [clm.id]: { ...sInput, status: e.target.value as ExternalClaimStatus },
                          })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                      >
                        {[
                          'Draft',
                          'Submitted',
                          'Under Review',
                          'Accepted',
                          'Rejected',
                          'Partially Settled',
                          'Settled',
                          'Closed',
                        ].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Actual Received Amount (BDT)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={sInput.receivedBdt}
                        onChange={(e) =>
                          setSettlementInput({
                            ...settlementInput,
                            [clm.id]: { ...sInput, receivedBdt: e.target.value },
                          })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Settlement / Credit Note Ref
                      </label>
                      <input
                        type="text"
                        value={sInput.ref}
                        onChange={(e) =>
                          setSettlementInput({
                            ...settlementInput,
                            [clm.id]: { ...sInput, ref: e.target.value },
                          })
                        }
                        placeholder="e.g. TRX-SF-88912 / CN-402"
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => handleRecordClaimSettlement(clm)}
                        className="w-full px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                      >
                        Update Settlement
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 9: LOSS & DAMAGE REPORTS (ALL 18 REPORTS + CSV EXPORT)
      ==================================================================== */}
      {activeSubTab === 'lossDamageReports' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <label
                htmlFor="loss-damage-report-selector"
                className="block text-xs font-bold text-slate-700"
              >
                {lang === 'bn'
                  ? 'রিপোর্ট নির্বাচন করুন (১৮টি পূর্ণাঙ্গ অ্যানালিটিক্যাল রিপোর্ট):'
                  : 'Select Analytical Report (18 Traceable Reports):'}
              </label>
              <select
                id="loss-damage-report-selector"
                value={selectedReportType}
                onChange={(e) => setSelectedReportType(e.target.value as LossDamageReportType)}
                className="w-full max-w-md px-3.5 py-2 border border-slate-300 rounded-lg bg-white text-xs font-bold text-slate-900"
              >
                {REPORT_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {lang === 'bn' ? rt.labelBn : rt.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500">
                {activeReportOutput.summaryNote}
              </span>
              <button
                type="button"
                onClick={handleDownloadReportCsv}
                className="px-4 py-2 rounded-lg bg-[#990000] hover:bg-[#7f0000] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'CSV ডাউনলোড করুন' : 'Download CSV'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? activeReportOutput.titleBn : activeReportOutput.titleEn}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    {activeReportOutput.columns.map((col, idx) => (
                      <th key={idx} className="py-3 px-4 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {activeReportOutput.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={activeReportOutput.columns.length}
                        className="py-10 text-center font-sans text-slate-500"
                      >
                        No records found for this report view.
                      </td>
                    </tr>
                  ) : (
                    activeReportOutput.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/80">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="py-3 px-4 whitespace-nowrap">
                            {typeof cell === 'number' &&
                            activeReportOutput.columns[cIdx]?.includes('BDT')
                              ? formatBdtValue(cell)
                              : cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 10: ACTIVITY & AUDIT HISTORY (IMMUTABLE LIFECYCLE LOG)
      ==================================================================== */}
      {activeSubTab === 'lossDamageAudit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'অ্যাক্টিভিটি ও অপরিবর্তনীয় অডিট ট্রেইল (Immutable Activity & Audit History)'
                  : 'Immutable Activity & Audit History'}
              </h2>
              <p className="text-xs text-slate-500">
                Complete chronological trail of incident creation, evidence uploads, reviews,
                approvals, stock movements, and claim settlements
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {workspace.auditLogs.length} Audit Events
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Incident ID</th>
                  <th className="py-3 px-4">Lifecycle Event</th>
                  <th className="py-3 px-4">Actor & Role</th>
                  <th className="py-3 px-4">Status Transition</th>
                  <th className="py-3 px-4">Audit Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workspace.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {log.timestamp.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {log.incidentNumber}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#990000] whitespace-nowrap">
                      {log.actionType}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{log.actorName}</span>{' '}
                      <span className="text-slate-500">({log.actorRole})</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {log.previousStatus ? `${log.previousStatus} → ` : ''}
                      {log.newStatus || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 11: SETTINGS, THRESHOLDS, REASON CODES & PERMISSION MATRIX
      ==================================================================== */}
      {activeSubTab === 'lossDamageSettings' && (
        <div className="space-y-6">
          {/* Approval & Governance Policy Thresholds */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn'
                ? 'অ্যাপ্রুভাল থ্রেশহোল্ড ও গভর্ন্যান্স পলিসি (Approval & Evidence Rules)'
                : 'Approval Thresholds, Valuation & Mandatory Evidence Rules'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  High-Value Approval Threshold (BDT)
                </label>
                <input
                  type="number"
                  value={workspace.settings.highValueApprovalThresholdBdt}
                  onChange={(e) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        highValueApprovalThresholdBdt: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  High-Quantity Threshold (Units)
                </label>
                <input
                  type="number"
                  value={workspace.settings.highQuantityApprovalThresholdUnits}
                  onChange={(e) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        highQuantityApprovalThresholdUnits: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mandatory Photo Evidence Threshold (BDT)
                </label>
                <input
                  type="number"
                  value={workspace.settings.requirePhotoAboveValueBdt}
                  onChange={(e) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        requirePhotoAboveValueBdt: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={workspace.settings.preventSelfApproval}
                  onChange={(e) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, preventSelfApproval: e.target.checked },
                    }))
                  }
                  className="rounded w-4 h-4"
                />
                <span>Enforce Independent Review (Block Self-Approval for Non-Admins)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={workspace.settings.requirePhotoForMajorOrCriticalDamage}
                  onChange={(e) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        requirePhotoForMajorOrCriticalDamage: e.target.checked,
                      },
                    }))
                  }
                  className="rounded w-4 h-4"
                />
                <span>Require Photo Evidence for Major & Critical Product Damage</span>
              </label>
            </div>
          </div>

          {/* Custom Reason Codes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn'
                ? 'কাস্টম লস ও ড্যামেজ রিজন কোডস (Custom Reason Codes)'
                : 'Custom Loss & Damage Reason Codes'}
            </h3>

            <form
              onSubmit={handleAddCustomReasonCode}
              className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs"
            >
              <select
                value={newReasonType}
                onChange={(e) => setNewReasonType(e.target.value as IncidentType)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
              >
                <option value="Loss">Loss Reason</option>
                <option value="Damage">Damage Reason</option>
              </select>
              <input
                type="text"
                value={newReasonCode}
                onChange={(e) => setNewReasonCode(e.target.value)}
                placeholder="Code (e.g. DMG-RAIN-01)"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                value={newReasonLabelEn}
                onChange={(e) => setNewReasonLabelEn(e.target.value)}
                placeholder="Label (English)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newReasonLabelBn}
                onChange={(e) => setNewReasonLabelBn(e.target.value)}
                placeholder="লেবেল (বাংলা)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#990000] text-white font-semibold cursor-pointer"
              >
                + Add Reason Code
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {workspace.settings.customReasonCodes.map((rc) => (
                <div
                  key={rc.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <div className="font-mono font-bold text-slate-900">
                      {rc.code} · <span className="text-[#990000]">{rc.incidentType}</span>
                    </div>
                    <div className="text-slate-700 font-medium mt-0.5">
                      {lang === 'bn' ? rc.labelBn : rc.labelEn}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {rc.requiresPhotoEvidence ? 'Photo Required' : 'Standard'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Role Permission Matrix */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn'
                ? 'রোল ও পারমিশন ম্যাট্রিক্স (Role-Based Access Control Matrix)'
                : 'Role-Based Access Control (RBAC) Permission Matrix'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3 text-center">Draft / Submit</th>
                    <th className="py-2.5 px-3 text-center">Investigate</th>
                    <th className="py-2.5 px-3 text-center">Approve Std</th>
                    <th className="py-2.5 px-3 text-center">Approve High-Val</th>
                    <th className="py-2.5 px-3 text-center">Adjust Stock</th>
                    <th className="py-2.5 px-3 text-center">Reverse Stock</th>
                    <th className="py-2.5 px-3 text-center">Manage Claims</th>
                    <th className="py-2.5 px-3 text-center">Record Settlement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {workspace.settings.rolePermissions.map((rp) => (
                    <tr key={rp.role}>
                      <td className="py-3 px-3 font-sans font-bold text-slate-900">{rp.role}</td>
                      <td className="py-3 px-3 text-center text-emerald-700">
                        {rp.canSubmitIncident ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canInvestigate ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canApproveStandard ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canApproveHighValue ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canPostStockAdjustment ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canReverseStockAdjustment ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canManageClaims ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {rp.canRecordSettlement ? 'Yes' : 'No'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          INCIDENT FULL INSPECTION MODAL
      ==================================================================== */}
      {selectedIncidentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-base text-slate-900">
                    {selectedIncidentModal.incidentNumber}
                  </span>
                  {renderStatusText(selectedIncidentModal.status)}
                </div>
                <h3 className="text-sm font-bold text-slate-800 mt-1">
                  Product {selectedIncidentModal.incidentType}: {selectedIncidentModal.productName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncidentModal(null)}
                aria-label="Close Incident Inspection Modal"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">SKU & Variant</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedIncidentModal.sku} · {selectedIncidentModal.variant}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Warehouse Location</span>
                <span className="font-semibold text-slate-900">
                  {selectedIncidentModal.warehouseLocation}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Stock Ownership</span>
                <span className="font-semibold text-slate-900">
                  {selectedIncidentModal.stockOwnershipType}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Quantity Affected</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedIncidentModal.quantityAffected} {selectedIncidentModal.unitOfMeasurement}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Unit Acquisition Cost</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatBdtValue(selectedIncidentModal.unitCostAtIncidentBdt)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Estimated / Net Loss</span>
                <span className="font-mono font-bold text-[#990000]">
                  {formatBdtValue(selectedIncidentModal.estimatedProductCostLossBdt)} / Net:{' '}
                  {formatBdtValue(selectedIncidentModal.estimatedNetLossBdt)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Responsible Party</span>
                <span className="font-semibold text-slate-900">
                  {selectedIncidentModal.responsibleParty}{' '}
                  {selectedIncidentModal.relatedExternalPartyName
                    ? `(${selectedIncidentModal.relatedExternalPartyName})`
                    : ''}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Stock Adjusted</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedIncidentModal.stockAdjusted
                    ? `Yes (${selectedIncidentModal.stockAdjustmentId} · ${selectedIncidentModal.targetStockState})`
                    : 'Not Yet Adjusted'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Reported By</span>
                <span className="font-semibold text-slate-900">
                  {selectedIncidentModal.reportedBy} ({selectedIncidentModal.incidentDate})
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-bold text-slate-900">
                Cause, Investigation & Inspection Notes
              </div>
              <p className="text-slate-700">
                {selectedIncidentModal.possibleCause ||
                  selectedIncidentModal.damageCause ||
                  selectedIncidentModal.investigationNotes ||
                  'No additional notes recorded.'}
              </p>
              {selectedIncidentModal.finalInvestigationResult && (
                <p className="text-emerald-800 font-medium">
                  Conclusion: {selectedIncidentModal.finalInvestigationResult}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedIncidentModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
