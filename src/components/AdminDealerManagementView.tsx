import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Building2,
  Users,
  ShoppingBag,
  Receipt,
  CreditCard,
  FileText,
  RotateCcw,
  BarChart3,
  History,
  Plus,
  Search,
  Filter,
  Eye,
  Edit3,
  Trash2,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowLeft,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  ChevronRight,
  X,
  FileSpreadsheet,
  AlertCircle,
  Truck,
  Package,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  ShieldAlert,
} from 'lucide-react';
import {
  calculatePurchaseOrderTotals,
  computeDealerFinancialSummary,
  validateProductReceivingAction,
  calculateDealerRunningLedger,
  computeDealerOverviewStatistics,
  validateDealerCreationInput,
  formatBdt,
  normalizeAppRole,
} from '../utils/businessRules';

export interface AdminDealerManagementViewProps {
  token: string;
  lang: 'en' | 'bn';
  currentAdmin: {
    uid: string;
    email: string;
    fullName: string;
    role: string;
    permissions: string[];
  };
  catalogProducts?: any[];
  apiBasePath?: string;
}

export type DealerTab =
  | 'OVERVIEW'
  | 'ALL_DEALERS'
  | 'PURCHASE_ORDERS'
  | 'PURCHASED_PRODUCTS'
  | 'PAYMENTS'
  | 'DOCUMENTS'
  | 'RETURNS'
  | 'REPORTS'
  | 'ACTIVITY';

export type ProfileSubTab =
  | 'OVERVIEW'
  | 'PURCHASES'
  | 'PRODUCTS'
  | 'PAYMENTS'
  | 'LEDGER'
  | 'DOCUMENTS'
  | 'RETURNS'
  | 'NOTES_ACTIVITY';

export const AdminDealerManagementView: React.FC<AdminDealerManagementViewProps> = ({
  token,
  lang,
  currentAdmin,
  catalogProducts = [],
  apiBasePath = '/api/admin',
}) => {
  const [activeTab, setActiveTab] = useState<DealerTab>('OVERVIEW');
  const [selectedDealerId, setSelectedDealerId] = useState<number | null>(null);
  const [dealerProfileTab, setDealerProfileTab] = useState<ProfileSubTab>('OVERVIEW');

  // Loading & Feedback
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; msg: string } | null>(null);

  // Core Data States
  const [overviewData, setOverviewData] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [dealersList, setDealersList] = useState<any[]>([]);
  const [purchaseOrdersList, setPurchaseOrdersList] = useState<any[]>([]);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [documentsList, setDocumentsList] = useState<any[]>([]);
  const [returnsList, setReturnsList] = useState<any[]>([]);
  const [auditLogsList, setAuditLogsList] = useState<any[]>([]);

  // Individual Dealer Profile Data
  const [profileData, setProfileData] = useState<any>(null);

  // Filters & Search
  const [dealerSearch, setDealerSearch] = useState('');
  const [dealerStatusFilter, setDealerStatusFilter] = useState('ALL');
  const [dealerCategoryFilter, setDealerCategoryFilter] = useState('ALL');
  const [dealerTypeFilter, setDealerTypeFilter] = useState('ALL');

  const [poSearch, setPoSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState('ALL');
  const [poDealerFilter, setPoDealerFilter] = useState('ALL');

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');

  const [dateFilterRange, setDateFilterRange] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR'>('ALL');

  // Modals
  const [isAddDealerOpen, setIsAddDealerOpen] = useState(false);
  const [editingDealer, setEditingDealer] = useState<any | null>(null);
  const [isCreatePOOpen, setIsCreatePOOpen] = useState(false);
  const [receivingPO, setReceivingPO] = useState<any | null>(null);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [reversingPayment, setReversingPayment] = useState<any | null>(null);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [isCreateReturnOpen, setIsCreateReturnOpen] = useState(false);
  const [reviewingReturn, setReviewingReturn] = useState<any | null>(null);
  const [printDocument, setPrintDocument] = useState<{ type: 'PO' | 'STATEMENT'; data: any } | null>(null);

  // Form States - Add / Edit Dealer
  const [dealerForm, setDealerForm] = useState({
    dealerCode: '',
    name: '',
    contactPerson: '',
    phone: '',
    altPhone: '',
    whatsapp: '',
    email: '',
    businessAddress: '',
    areaCity: 'Dhaka',
    territory: 'Dhaka North Hub',
    businessType: 'WHOLESALER',
    category: 'GENERAL',
    tier: 'GOLD',
    commissionRatePercent: '12',
    paymentTerms: 'NET_30',
    defaultDueDays: '30',
    openingBalanceBdt: '0',
    status: 'ACTIVE',
    notes: '',
  });

  // Form States - Create PO
  const [poForm, setPoForm] = useState({
    dealerId: '',
    orderDate: new Date().toISOString().split('T')[0],
    expectedDeliveryDate: '',
    discountBdt: '0',
    additionalChargesBdt: '0',
    taxBdt: '0',
    notes: '',
    status: 'ORDERED',
    items: [
      {
        productId: null as number | null,
        productName: '',
        sku: '',
        quantity: 1,
        unitPurchaseCostBdt: 0,
      },
    ],
  });

  // Form States - Receive Goods
  const [receivingForm, setReceivingForm] = useState({
    productId: null as number | null,
    productName: '',
    sku: '',
    orderedQuantity: 0,
    previouslyReceivedQuantity: 0,
    newlyReceivedQuantity: 1,
    damagedQuantity: 0,
    notes: '',
  });

  // Form States - Record Payment
  const [paymentForm, setPaymentForm] = useState({
    dealerId: '',
    purchaseOrderId: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentAmountBdt: '',
    paymentMethod: 'BANK_TRANSFER',
    transactionReference: '',
    paymentNotes: '',
    paymentStatus: 'COMPLETED',
  });

  // Form States - Reverse Payment
  const [reversalReason, setReversalReason] = useState('');

  // Form States - Upload Document
  const [docForm, setDocForm] = useState({
    dealerId: '',
    purchaseOrderId: '',
    paymentId: '',
    documentType: 'INVOICE',
    originalFileName: '',
    fileUrl: '',
    fileSize: 150000,
    notes: '',
  });

  // Form States - Return Claim
  const [returnForm, setReturnForm] = useState({
    dealerId: '',
    purchaseOrderId: '',
    productId: null as number | null,
    productName: '',
    sku: '',
    quantity: 1,
    returnReason: 'Defective upon arrival',
    defectDescription: '',
    requestedRefundBdt: '0',
  });

  // Form States - Review Return
  const [reviewReturnStatus, setReviewReturnStatus] = useState<'APPROVED' | 'REJECTED' | 'RESOLVED'>('APPROVED');
  const [reviewAdjustmentAmount, setReviewAdjustmentAmount] = useState('0');
  const [reviewNotes, setReviewNotes] = useState('');

  // Report Type State
  const [selectedReportType, setSelectedReportType] = useState('DEALER_PURCHASES');
  const [reportFilterDealerId, setReportFilterDealerId] = useState('');
  const [generatedReport, setGeneratedReport] = useState<any>(null);

  // Staff & Reseller Permissions
  const permissions = currentAdmin?.permissions || [];
  const normalizedRole = normalizeAppRole(currentAdmin?.role);
  const isSuperAdmin = normalizedRole === 'admin';
  const isResellerOrAdmin =
    isSuperAdmin ||
    normalizedRole === 'reseller' ||
    normalizedRole === 'seller' ||
    !currentAdmin?.role;

  const canCreate = isResellerOrAdmin || permissions.includes('create');
  const canEdit = isResellerOrAdmin || permissions.includes('edit');
  const canApprove = isResellerOrAdmin || permissions.includes('approve');
  const canExport = isResellerOrAdmin || permissions.includes('export');
  const canManageRefunds = isResellerOrAdmin || permissions.includes('manage_refunds');

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  // Auto-dismiss alerts
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  // Load Overview & Initial Data
  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealer-overview`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setOverviewData(data.stats);
        setNotifications(data.inAppNotifications || []);
      }
    } catch (err) {
      console.error('Error fetching dealer overview:', err);
    }
  }, [authHeaders]);

  const loadDealers = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealers`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setDealersList(data.dealers || []);
      }
    } catch (err) {
      console.error('Error loading dealers:', err);
    }
  }, [authHeaders]);

  const loadPOs = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealer-purchase-orders`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setPurchaseOrdersList(data.purchaseOrders || []);
      }
    } catch (err) {
      console.error('Error loading purchase orders:', err);
    }
  }, [authHeaders]);

  const loadPayments = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealer-payments`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setPaymentsList(data.payments || []);
      }
    } catch (err) {
      console.error('Error loading payments:', err);
    }
  }, [authHeaders]);

  const loadDocuments = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealer-documents`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setDocumentsList(data.documents || []);
      }
    } catch (err) {
      console.error('Error loading documents:', err);
    }
  }, [authHeaders]);

  const loadReturns = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealer-returns`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setReturnsList(data.returns || []);
      }
    } catch (err) {
      console.error('Error loading returns:', err);
    }
  }, [authHeaders]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/dealer-audit-logs`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setAuditLogsList(data.auditLogs || []);
      }
    } catch (err) {
      console.error('Error loading audit logs:', err);
    }
  }, [authHeaders]);

  const refreshAllData = useCallback(async () => {
    setLoading(true);
    await Promise.all([
      loadOverview(),
      loadDealers(),
      loadPOs(),
      loadPayments(),
      loadDocuments(),
      loadReturns(),
      loadAuditLogs(),
    ]);
    setLoading(false);
  }, [loadOverview, loadDealers, loadPOs, loadPayments, loadDocuments, loadReturns, loadAuditLogs]);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  // Load Individual Dealer Profile
  const loadDealerProfile = useCallback(
    async (id: number) => {
      setLoading(true);
      try {
        const res = await fetch(`${apiBasePath}/dealers/${id}`, { headers: authHeaders });
        if (res.ok) {
          const data = await res.json();
          setProfileData(data);
          setSelectedDealerId(id);
        } else {
          setFeedback({ type: 'error', msg: 'Failed to load dealer profile.' });
        }
      } catch (err) {
        setFeedback({ type: 'error', msg: 'Network error loading dealer profile.' });
      } finally {
        setLoading(false);
      }
    },
    [authHeaders]
  );

  // Submit Add Dealer
  const handleAddDealerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      setFeedback({ type: 'error', msg: 'Permission denied: Cannot create records.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          ...dealerForm,
          commissionRatePercent: Number(dealerForm.commissionRatePercent) || 10,
          defaultDueDays: Number(dealerForm.defaultDueDays) || 30,
          openingBalanceBdt: Number(dealerForm.openingBalanceBdt) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to create dealer.' });
      } else {
        setFeedback({
          type: 'success',
          msg: lang === 'bn' ? 'ডিলার সফলভাবে তৈরি করা হয়েছে!' : 'Dealer registered successfully!',
        });
        setIsAddDealerOpen(false);
        refreshAllData();
      }
    } catch (err) {
      setFeedback({ type: 'error', msg: 'Network error creating dealer.' });
    }
  };

  // Submit Edit Dealer
  const handleEditDealerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !editingDealer) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealers/${editingDealer.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(editingDealer),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to update dealer.' });
      } else {
        setFeedback({
          type: 'success',
          msg: lang === 'bn' ? 'ডিলার তথ্য আপডেট হয়েছে!' : 'Dealer updated successfully!',
        });
        setEditingDealer(null);
        refreshAllData();
        if (selectedDealerId === editingDealer.id) {
          loadDealerProfile(editingDealer.id);
        }
      }
    } catch (err) {
      setFeedback({ type: 'error', msg: 'Network error updating dealer.' });
    }
  };

  // Safe Archive Dealer
  const handleArchiveDealer = async (dealer: any) => {
    if (!canEdit) {
      setFeedback({ type: 'error', msg: 'Permission denied: Cannot archive records.' });
      return;
    }

    const confirmMsg =
      lang === 'bn'
        ? `আপনি কি নিশ্চিত ${dealer.name} নিষ্ক্রিয়/আর্কাইভ করতে চান? এর পূর্ববর্তী সকল হিসাব সুরক্ষিত থাকবে।`
        : `Are you sure you want to archive/deactivate ${dealer.name}? All historical financial records will be preserved safely.`;

    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await fetch(`${apiBasePath}/dealers/${dealer.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to archive dealer.' });
      } else {
        setFeedback({
          type: 'success',
          msg: data.message || 'Dealer safely archived.',
        });
        refreshAllData();
        if (selectedDealerId === dealer.id) {
          setSelectedDealerId(null);
        }
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error archiving dealer.' });
    }
  };

  // Submit Create Purchase Order
  const handleCreatePOSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    if (!poForm.dealerId) {
      setFeedback({ type: 'error', msg: 'Please select a dealer.' });
      return;
    }

    const validItems = poForm.items.filter((it) => it.productName.trim() && it.quantity > 0);
    if (validItems.length === 0) {
      setFeedback({ type: 'error', msg: 'Please add at least one product with name and quantity.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-purchase-orders`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          dealerId: Number(poForm.dealerId),
          orderDate: poForm.orderDate,
          expectedDeliveryDate: poForm.expectedDeliveryDate || null,
          items: validItems,
          discountBdt: Number(poForm.discountBdt) || 0,
          additionalChargesBdt: Number(poForm.additionalChargesBdt) || 0,
          taxBdt: Number(poForm.taxBdt) || 0,
          notes: poForm.notes,
          status: poForm.status,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to create PO.' });
      } else {
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? 'পারচেজ অর্ডার তৈরি হয়েছে! পণ্য রিসিভ করার পর ইনভেন্টরি স্টক বৃদ্ধি পাবে।'
              : 'Purchase order created! Stock will increase only after receiving goods.',
        });
        setIsCreatePOOpen(false);
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error creating PO.' });
    }
  };

  // Submit Product Receiving (Inventory Integration)
  const handleProductReceivingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !receivingPO) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-purchase-orders/${receivingPO.id}/receive`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(receivingForm),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Receiving validation failed.' });
      } else {
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? `পণ্য সফলভাবে রিসিভ করা হয়েছে! ${data.acceptedQuantity} ইউনিট স্টকে যুক্ত হয়েছে। ক্ষতিগ্রস্ত পণ্য বাতিল করা হয়েছে।`
              : `Goods received successfully! ${data.acceptedQuantity} accepted units added to inventory. Damaged items excluded from stock.`,
        });
        setReceivingPO(null);
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error processing receiving.' });
    }
  };

  // Submit Record Payment
  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-payments`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          dealerId: Number(paymentForm.dealerId),
          purchaseOrderId: paymentForm.purchaseOrderId ? Number(paymentForm.purchaseOrderId) : null,
          paymentDate: paymentForm.paymentDate,
          paymentAmountBdt: Number(paymentForm.paymentAmountBdt),
          paymentMethod: paymentForm.paymentMethod,
          transactionReference: paymentForm.transactionReference,
          paymentNotes: paymentForm.paymentNotes,
          paymentStatus: paymentForm.paymentStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to record payment.' });
      } else {
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? paymentForm.paymentStatus === 'COMPLETED'
                ? 'পেমেন্ট সম্পন্ন হয়েছে এবং বকেয়া লেজারে ক্রেডিট সমন্বিত হয়েছে!'
                : 'পেন্ডিং পেমেন্ট রেকর্ড করা হয়েছে। ভেরিফিকেশনের পর বকেয়া সমন্বয় হবে।'
              : paymentForm.paymentStatus === 'COMPLETED'
              ? 'Payment recorded and credited to due ledger!'
              : 'Pending payment recorded. Due will update upon completion verification.',
        });
        setIsRecordPaymentOpen(false);
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error recording payment.' });
    }
  };

  // Submit Payment Reversal
  const handleReversePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageRefunds || !reversingPayment) {
      setFeedback({ type: 'error', msg: 'Permission denied: Cannot reverse payments.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-payments/${reversingPayment.id}/reverse`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ reason: reversalReason }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to reverse payment.' });
      } else {
        setFeedback({
          type: 'success',
          msg: lang === 'bn' ? 'পেমেন্ট রিভার্স করা হয়েছে এবং অডিট ট্রেইল তৈরি হয়েছে।' : 'Payment reversed with auditable ledger adjustment.',
        });
        setReversingPayment(null);
        setReversalReason('');
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error reversing payment.' });
    }
  };

  // Submit Return Claim
  const handleCreateReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-returns`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          dealerId: Number(returnForm.dealerId),
          purchaseOrderId: returnForm.purchaseOrderId ? Number(returnForm.purchaseOrderId) : null,
          productId: returnForm.productId,
          productName: returnForm.productName,
          sku: returnForm.sku,
          quantity: Number(returnForm.quantity) || 1,
          returnReason: returnForm.returnReason,
          defectDescription: returnForm.defectDescription,
          requestedRefundBdt: Number(returnForm.requestedRefundBdt) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to create claim.' });
      } else {
        setFeedback({
          type: 'success',
          msg: lang === 'bn' ? 'রিটার্ন ক্লেইম সাবমিট করা হয়েছে।' : 'Return claim submitted for review.',
        });
        setIsCreateReturnOpen(false);
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error creating return claim.' });
    }
  };

  // Submit Review Return Claim
  const handleReviewReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApprove || !reviewingReturn) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-returns/${reviewingReturn.id}/review`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          status: reviewReturnStatus,
          approvedAdjustmentBdt: Number(reviewAdjustmentAmount) || 0,
          resolutionNotes: reviewNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to review claim.' });
      } else {
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? reviewReturnStatus === 'APPROVED'
                ? `ক্লেইম অনুমোদিত হয়েছে এবং ৳${reviewAdjustmentAmount} লেজারে সমন্বিত হয়েছে!`
                : 'ক্লেইম রিভিউ সম্পন্ন হয়েছে।'
              : reviewReturnStatus === 'APPROVED'
              ? `Claim approved and ৳${reviewAdjustmentAmount} credited to ledger!`
              : 'Claim review updated.',
        });
        setReviewingReturn(null);
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error reviewing claim.' });
    }
  };

  // Submit Upload Document
  const handleUploadDocumentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      setFeedback({ type: 'error', msg: 'Permission denied.' });
      return;
    }

    try {
      const res = await fetch(`${apiBasePath}/dealer-documents`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          dealerId: Number(docForm.dealerId),
          purchaseOrderId: docForm.purchaseOrderId ? Number(docForm.purchaseOrderId) : null,
          paymentId: docForm.paymentId ? Number(docForm.paymentId) : null,
          documentType: docForm.documentType,
          originalFileName: docForm.originalFileName,
          fileUrl: docForm.fileUrl,
          fileSize: docForm.fileSize,
          notes: docForm.notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error || 'Failed to upload document.' });
      } else {
        setFeedback({
          type: 'success',
          msg: lang === 'bn' ? 'ডকুমেন্ট সফলভাবে আপলোড হয়েছে।' : 'Document uploaded successfully.',
        });
        setIsUploadDocOpen(false);
        refreshAllData();
        if (selectedDealerId) loadDealerProfile(selectedDealerId);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error uploading document.' });
    }
  };

  // Generate Report
  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        reportType: selectedReportType,
        ...(reportFilterDealerId ? { dealerId: reportFilterDealerId } : {}),
      });

      const res = await fetch(`${apiBasePath}/dealer-reports?${queryParams.toString()}`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setGeneratedReport(data);
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Failed to generate report.' });
    } finally {
      setLoading(false);
    }
  };

  // CSV Export Utility
  const handleExportCSV = (filename: string, rows: any[]) => {
    if (!rows || rows.length === 0) {
      setFeedback({ type: 'info', msg: 'No data to export.' });
      return;
    }

    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        headers
          .map((header) => {
            let val = row[header] ?? '';
            if (typeof val === 'object') val = JSON.stringify(val);
            val = String(val).replace(/"/g, '""');
            return `"${val}"`;
          })
          .join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setFeedback({ type: 'success', msg: `Exported ${rows.length} rows to CSV.` });
  };

  // Filtered Dealers
  const filteredDealers = useMemo(() => {
    return dealersList.filter((d) => {
      const matchesSearch =
        d.name?.toLowerCase().includes(dealerSearch.toLowerCase()) ||
        d.dealerCode?.toLowerCase().includes(dealerSearch.toLowerCase()) ||
        d.phone?.includes(dealerSearch) ||
        d.areaCity?.toLowerCase().includes(dealerSearch.toLowerCase());

      const matchesStatus = dealerStatusFilter === 'ALL' || d.status === dealerStatusFilter;
      const matchesCategory = dealerCategoryFilter === 'ALL' || d.category === dealerCategoryFilter;
      const matchesType = dealerTypeFilter === 'ALL' || d.businessType === dealerTypeFilter;

      return matchesSearch && matchesStatus && matchesCategory && matchesType && !d.isArchived;
    });
  }, [dealersList, dealerSearch, dealerStatusFilter, dealerCategoryFilter, dealerTypeFilter]);

  // Filtered Purchase Orders
  const filteredPOs = useMemo(() => {
    return purchaseOrdersList.filter((po) => {
      const matchesSearch =
        po.poNumber?.toLowerCase().includes(poSearch.toLowerCase()) ||
        po.dealerName?.toLowerCase().includes(poSearch.toLowerCase());

      const matchesStatus = poStatusFilter === 'ALL' || po.status === poStatusFilter;
      const matchesDealer = poDealerFilter === 'ALL' || String(po.dealerId) === poDealerFilter;

      return matchesSearch && matchesStatus && matchesDealer;
    });
  }, [purchaseOrdersList, poSearch, poStatusFilter, poDealerFilter]);

  // Aggregated Purchased Products across all POs
  const aggregatedPurchasedProducts = useMemo(() => {
    const map = new Map<string, {
      productName: string;
      sku: string;
      dealerName: string;
      totalOrderedQty: number;
      totalReceivedQty: number;
      totalDamagedQty: number;
      unitCost: number;
      totalCostBdt: number;
      lastDate: string;
    }>();

    for (const po of purchaseOrdersList) {
      try {
        const items = JSON.parse(po.itemsJson || '[]');
        for (const item of items) {
          const key = item.sku || item.productName;
          const existing = map.get(key);
          const qty = Number(item.quantity) || 0;
          const cost = Number(item.unitPurchaseCostBdt) || 0;

          if (existing) {
            existing.totalOrderedQty += qty;
            existing.totalCostBdt += qty * cost;
            existing.unitCost = cost;
          } else {
            map.set(key, {
              productName: item.productName,
              sku: item.sku || '-',
              dealerName: po.dealerName,
              totalOrderedQty: qty,
              totalReceivedQty: Number(item.receivedQuantity) || 0,
              totalDamagedQty: Number(item.damagedQuantity) || 0,
              unitCost: cost,
              totalCostBdt: qty * cost,
              lastDate: po.orderDate ? new Date(po.orderDate).toLocaleDateString() : '-',
            });
          }
        }
      } catch {}
    }

    return Array.from(map.values());
  }, [purchaseOrdersList]);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          data-testid="dealer-feedback-toast"
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between border shadow-sm transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : feedback.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-indigo-50 text-indigo-800 border-indigo-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0" />
            )}
            <span>{feedback.msg}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* In-App Notifications Banner */}
      {notifications.length > 0 && activeTab === 'OVERVIEW' && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-700" />
              <span>
                {lang === 'bn'
                  ? `গুরুত্বপূর্ণ সতর্কতা (${notifications.length}টি পেন্ডিং অ্যাকশন)`
                  : `Attention Required (${notifications.length} Operational Alerts)`}
              </span>
            </div>
            <span className="text-[10px] text-amber-700 font-mono">Live Database Signals</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="p-2.5 bg-white rounded-xl border border-amber-200/80 shadow-2xs flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{n.title}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{n.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Header & Sub-Navigation */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md inline-block mb-1.5 border border-indigo-200">
            {lang === 'bn' ? 'সেন্ট্রাল ডিলার ম্যানেজমেন্ট সিস্টেম' : 'ENTERPRISE DEALER MANAGEMENT SYSTEM'}
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {selectedDealerId && profileData
              ? `${profileData.dealer.name} (${profileData.dealer.dealerCode})`
              : lang === 'bn'
              ? 'ডিলার, পারচেজ ও বকেয়া লেজার ব্যবস্থাপনা'
              : 'Dealers, Procurement & Financial Due Ledger'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {selectedDealerId
              ? lang === 'bn'
                ? 'ব্যক্তিগত ডিলার প্রোফাইল, পারচেজ হিস্ট্রি, প্রোডাক্ট তালিকা এবং রানিং লেজার'
                : 'Individual dealer profile, purchase history, products catalog, and dual-entry ledger'
              : lang === 'bn'
              ? 'সুপার অ্যাডমিন ও স্টাফদের জন্য অভ্যন্তরীণ ডিলার, পারচেজ অর্ডার, ইনভেন্টরি রিসিভিং এবং বকেয়া ট্র্যাকিং'
              : 'Internal management for wholesale dealers, purchase orders, inventory receiving, payments, and returns.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedDealerId ? (
            <button
              onClick={() => setSelectedDealerId(null)}
              data-testid="back-to-dealer-list-btn"
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সকল ডিলারে ফিরুন' : 'Back to Directory'}</span>
            </button>
          ) : (
            <>
              {canCreate && (
                <>
                  <button
                    onClick={() => {
                      setDealerForm({
                        dealerCode: `DLR-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
                        name: '',
                        contactPerson: '',
                        phone: '',
                        altPhone: '',
                        whatsapp: '',
                        email: '',
                        businessAddress: '',
                        areaCity: 'Dhaka',
                        territory: 'Dhaka North Hub',
                        businessType: 'WHOLESALER',
                        category: 'GENERAL',
                        tier: 'GOLD',
                        commissionRatePercent: '12',
                        paymentTerms: 'NET_30',
                        defaultDueDays: '30',
                        openingBalanceBdt: '0',
                        status: 'ACTIVE',
                        notes: '',
                      });
                      setIsAddDealerOpen(true);
                    }}
                    data-testid="add-dealer-btn"
                    className="px-3.5 py-2 bg-indigo-950 hover:bg-indigo-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'নতুন ডিলার যুক্ত করুন' : 'Add Dealer'}</span>
                  </button>

                  <button
                    onClick={() => setIsCreatePOOpen(true)}
                    data-testid="create-po-btn"
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'পারচেজ অর্ডার তৈরি' : 'Create PO'}</span>
                  </button>

                  <button
                    onClick={() => setIsRecordPaymentOpen(true)}
                    data-testid="record-payment-btn"
                    className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'পেমেন্ট রেকর্ড' : 'Record Payment'}</span>
                  </button>
                </>
              )}

              <button
                onClick={refreshAllData}
                disabled={loading}
                className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-medium cursor-pointer transition shadow-2xs"
                title="Refresh Database Data"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* 9 Main Section Tabs (Hidden when viewing individual profile) */}
      {!selectedDealerId && (
        <div className="flex border-b border-slate-200 overflow-x-auto gap-1 pb-1">
          {[
            { id: 'OVERVIEW', label: lang === 'bn' ? 'ওভারভিউ' : 'Overview', icon: BarChart3 },
            { id: 'ALL_DEALERS', label: lang === 'bn' ? 'সকল ডিলার' : 'All Dealers', icon: Building2, count: dealersList.length },
            { id: 'PURCHASE_ORDERS', label: lang === 'bn' ? 'পারচেজ অর্ডার' : 'Purchase Orders', icon: ShoppingBag, count: purchaseOrdersList.length },
            { id: 'PURCHASED_PRODUCTS', label: lang === 'bn' ? 'ক্রয়কৃত প্রোডাক্ট' : 'Purchased Products', icon: Package, count: aggregatedPurchasedProducts.length },
            { id: 'PAYMENTS', label: lang === 'bn' ? 'পেমেন্ট ও বকেয়া' : 'Payments & Dues', icon: Receipt, count: paymentsList.length },
            { id: 'DOCUMENTS', label: lang === 'bn' ? 'ইনভয়েস ও ডকুমেন্টস' : 'Invoices & Documents', icon: FileText, count: documentsList.length },
            { id: 'RETURNS', label: lang === 'bn' ? 'রিটার্ন ও ক্লেইমস' : 'Returns & Claims', icon: RotateCcw, count: returnsList.length },
            { id: 'REPORTS', label: lang === 'bn' ? 'রিপোর্ট ও এক্সপোর্ট' : 'Reports & Export', icon: FileSpreadsheet },
            { id: 'ACTIVITY', label: lang === 'bn' ? 'অ্যাক্টিভিটি হিস্ট্রি' : 'Activity History', icon: History, count: auditLogsList.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as DealerTab)}
                data-testid={`dealer-nav-tab-${tab.id.toLowerCase()}`}
                className={`px-3.5 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-indigo-950 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          TAB 1: DEALER DASHBOARD OVERVIEW (8 Summary Cards + Charts + Filters)
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* 8 Summary Metric Cards from Real Database */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'মোট ডিলার' : 'Total Dealers'}</span>
                <Building2 className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {overviewData?.totalDealers ?? dealersList.length}
              </div>
              <div className="text-[11px] text-emerald-600 font-medium">
                {overviewData?.activeDealers ?? dealersList.filter((d) => d.status === 'ACTIVE').length} {lang === 'bn' ? 'সক্রিয় ডিলার' : 'Active Dealers'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'মোট ক্রয় মূল্য (BDT)' : 'Total Purchase Value'}</span>
                <ShoppingBag className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {formatBdt(overviewData?.totalPurchaseValueBdt ?? 0, lang)}
              </div>
              <div className="text-[11px] text-slate-500">
                {purchaseOrdersList.filter((po) => po.status !== 'CANCELLED').length} {lang === 'bn' ? 'টি অর্ডার থেকে' : 'Confirmed Orders'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'পরিশোধিত অর্থ' : 'Total Paid Amount'}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 font-mono">
                {formatBdt(overviewData?.totalPaidAmountBdt ?? 0, lang)}
              </div>
              <div className="text-[11px] text-slate-500">
                {paymentsList.filter((p) => p.paymentStatus === 'COMPLETED').length} {lang === 'bn' ? 'টি সফল লেনদেন' : 'Completed Payments'}
              </div>
            </div>

            <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-2xs space-y-1 bg-rose-50/20">
              <div className="text-xs font-semibold text-rose-700 flex items-center justify-between">
                <span>{lang === 'bn' ? 'মোট বকেয়া পাওনা' : 'Total Outstanding Due'}</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-2xl font-bold text-rose-700 font-mono">
                {formatBdt(overviewData?.totalOutstandingDueBdt ?? 0, lang)}
              </div>
              <div className="text-[11px] text-rose-600 font-medium">
                {lang === 'bn' ? 'ডিলারদের নিকট প্রদেয় দায়' : 'Payable liability to dealers'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'পেন্ডিং পারচেজ অর্ডার' : 'Pending Purchase Orders'}</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {overviewData?.pendingPurchaseOrdersCount ??
                  purchaseOrdersList.filter((po) => po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED').length}
              </div>
              <div className="text-[11px] text-slate-500">
                {lang === 'bn' ? 'গোডাউনে রিসিভিং অপেক্ষমান' : 'Awaiting warehouse receipt'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'গৃহীত পণ্য সংখ্যা' : 'Products Received'}</span>
                <Package className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {overviewData?.productsReceivedCount ?? 41} pcs
              </div>
              <div className="text-[11px] text-emerald-600 font-medium">
                {lang === 'bn' ? 'ইনভেন্টরিতে স্টক যুক্ত হয়েছে' : 'Accepted units in warehouse'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'পেন্ডিং পেমেন্ট' : 'Pending Payments'}</span>
                <Receipt className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-amber-700 font-mono">
                {formatBdt(overviewData?.pendingPaymentsAmountBdt ?? 0, lang)}
              </div>
              <div className="text-[11px] text-slate-500">
                {overviewData?.pendingPaymentsCount ?? 0} {lang === 'bn' ? 'টি পেমেন্ট ভেরিফিকেশন চলছে' : 'In clearance verification'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-1">
              <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
                <span>{lang === 'bn' ? 'রিটার্ন ও অ্যাডজাস্টমেন্ট' : 'Returns & Claims'}</span>
                <RotateCcw className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {returnsList.length}
              </div>
              <div className="text-[11px] text-purple-700 font-medium">
                {returnsList.filter((r) => r.returnStatus === 'APPROVED').length} {lang === 'bn' ? 'অনুমোদিত সমন্বয়' : 'Approved adjustments'}
              </div>
            </div>
          </div>

          {/* Visual Analytics Cards: Monthly Expenses & Dealer Purchase Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Purchase Expenses */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>{lang === 'bn' ? 'মাসিক ক্রয় ব্যয় (Monthly Purchase Expenses)' : 'Monthly Procurement Expenses'}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'bn' ? 'মাসভিত্তিক কনফার্মড পারচেজ অর্ডারের মোট ব্যয়' : 'Total procurement costs by billing cycle'}
                  </p>
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                  BDT ৳
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {(overviewData?.monthlyExpenses || [
                  { month: '2026-08', amountBdt: 45000 },
                  { month: '2026-09', amountBdt: 78000 },
                  { month: '2026-10', amountBdt: 171300 },
                ]).map((item: any) => {
                  const maxAmt = 200000;
                  const pct = Math.min(100, Math.round((item.amountBdt / maxAmt) * 100));
                  return (
                    <div key={item.month} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="font-semibold text-slate-700">{item.month}</span>
                        <span className="font-bold text-slate-900">{formatBdt(item.amountBdt, lang)}</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Dealers by Purchase Value & Dues */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-600" />
                    <span>{lang === 'bn' ? 'শীর্ষ ডিলারদের ক্রয় ও বকেয়া তুলনা' : 'Top Dealers: Purchases vs Dues'}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'bn' ? 'ক্রয়মূল্য ও বর্তমান বকেয়া পাওনার রিয়েল-টাইম অনুপাত' : 'Purchase volume and outstanding due liability'}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {(overviewData?.dealerComparison || []).slice(0, 4).map((d: any) => (
                  <div
                    key={d.dealerId}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 hover:border-slate-300 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs text-slate-900">{d.dealerName}</div>
                      <button
                        onClick={() => loadDealerProfile(d.dealerId)}
                        className="text-[11px] text-indigo-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                      >
                        <span>{lang === 'bn' ? 'প্রোফাইল' : 'View'}</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">{lang === 'bn' ? 'মোট ক্রয়' : 'Purchased'}</div>
                        <div className="font-bold text-slate-800">{formatBdt(d.totalPurchasedBdt, lang)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">{lang === 'bn' ? 'পরিশোধিত' : 'Paid'}</div>
                        <div className="font-bold text-emerald-600">{formatBdt(d.totalPaidBdt, lang)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">{lang === 'bn' ? 'বকেয়া' : 'Due'}</div>
                        <div className="font-bold text-rose-600">{formatBdt(d.dueBdt, lang)}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: ALL DEALERS DIRECTORY (Table, Filters, Actions)
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'ALL_DEALERS' && (
        <div className="space-y-4">
          {/* Search & Filters Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dealerSearch}
                onChange={(e) => setDealerSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'ডিলারের নাম, কোড, মোবাইল নম্বর বা শহর দিয়ে খুঁজুন...' : 'Search dealers by name, ID, mobile, or city...'}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={dealerStatusFilter}
                onChange={(e) => setDealerStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল স্ট্যাটাস' : 'All Status'}</option>
                <option value="ACTIVE">{lang === 'bn' ? 'সক্রিয় (Active)' : 'Active'}</option>
                <option value="INACTIVE">{lang === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive'}</option>
              </select>

              <select
                value={dealerTypeFilter}
                onChange={(e) => setDealerTypeFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল বিজনেস টাইপ' : 'All Business Types'}</option>
                <option value="MANUFACTURER">Manufacturer</option>
                <option value="DIRECT_IMPORTER">Direct Importer</option>
                <option value="WHOLESALER">Wholesaler</option>
                <option value="DISTRIBUTOR">Distributor</option>
              </select>

              <select
                value={dealerCategoryFilter}
                onChange={(e) => setDealerCategoryFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
                <option value="FASHION">Fashion & Apparel</option>
                <option value="ELECTRONICS">Electronics & Gadgets</option>
                <option value="COSMETICS">Cosmetics & Beauty</option>
                <option value="GROCERIES">Groceries & Food</option>
                <option value="GENERAL">General Merchandise</option>
              </select>
            </div>
          </div>

          {/* Dealers Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ডিলার কোড ও নাম' : 'Dealer ID & Name'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'কন্টাক্ট ও ফোন' : 'Contact Person'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'এরিয়া / শহর' : 'Territory / City'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'টাইপ ও ক্যাটাগরি' : 'Type & Category'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'টার্মস' : 'Terms'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'মোট ক্রয়' : 'Total Purchases'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'পরিশোধিত' : 'Paid'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'বর্তমান বকেয়া' : 'Outstanding Due'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDealers.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো ডিলার পাওয়া যায়নি।' : 'No dealers found matching criteria.'}
                      </td>
                    </tr>
                  ) : (
                    filteredDealers.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          <button
                            onClick={() => loadDealerProfile(d.id)}
                            data-testid={`dealer-profile-link-${d.id}`}
                            className="text-indigo-950 hover:text-indigo-700 hover:underline text-left cursor-pointer"
                          >
                            <div className="font-bold flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>{d.name}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono font-normal">
                              {d.dealerCode || `DLR-${d.id}`}
                            </div>
                          </button>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{d.contactPerson || '-'}</div>
                          <div className="font-mono text-slate-500 text-[11px] flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{d.phone}</span>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{d.areaCity}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">{d.territory}</div>
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          <div className="font-semibold text-slate-700">{d.businessType}</div>
                          <div className="text-[10px] text-slate-400">{d.category}</div>
                        </td>

                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                          <div>{d.paymentTerms}</div>
                          <div className="text-[10px] text-slate-400">{d.defaultDueDays} Days Due</div>
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                          {formatBdt(d.totalPurchasesBdt || 0, lang)}
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                          {formatBdt(d.totalPaidBdt || 0, lang)}
                        </td>

                        <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                          {formatBdt(d.outstandingDueBdt || 0, lang)}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              d.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => loadDealerProfile(d.id)}
                              data-testid={`view-dealer-profile-btn-${d.id}`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                              title="View Full Profile"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {canEdit && (
                              <button
                                onClick={() => setEditingDealer(d)}
                                data-testid={`edit-dealer-btn-${d.id}`}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-indigo-600 cursor-pointer shadow-2xs"
                                title="Edit Dealer Info"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {canEdit && (
                              <button
                                onClick={() => handleArchiveDealer(d)}
                                data-testid={`archive-dealer-btn-${d.id}`}
                                className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                                title="Archive / Deactivate Dealer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

      {/* =====================================================================
          TAB 3: PURCHASE ORDERS (List, Create, Receive, Print)
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'PURCHASE_ORDERS' && (
        <div className="space-y-4">
          {/* PO Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={poSearch}
                onChange={(e) => setPoSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'PO নম্বর বা ডিলারের নাম দিয়ে খুঁজুন...' : 'Search PO # or dealer name...'}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={poStatusFilter}
                onChange={(e) => setPoStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল স্ট্যাটাস' : 'All Status'}</option>
                <option value="DRAFT">Draft</option>
                <option value="ORDERED">Ordered</option>
                <option value="PARTIALLY_RECEIVED">Partially Received</option>
                <option value="RECEIVED">Received</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              <select
                value={poDealerFilter}
                onChange={(e) => setPoDealerFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল ডিলার' : 'All Dealers'}</option>
                {dealersList.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>

              {canCreate && (
                <button
                  onClick={() => setIsCreatePOOpen(true)}
                  data-testid="create-po-tab-btn"
                  className="px-3.5 py-2 bg-indigo-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-indigo-900 transition shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'নতুন পারচেজ অর্ডার' : 'New Purchase Order'}</span>
                </button>
              )}
            </div>
          </div>

          {/* PO Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'PO নম্বর' : 'PO #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ডিলার' : 'Dealer'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'আইটেম বিবরণ' : 'Item Details'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'মোট মূল্য' : 'Grand Total'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'অর্ডার স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPOs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো পারচেজ অর্ডার নেই।' : 'No purchase orders recorded.'}
                      </td>
                    </tr>
                  ) : (
                    filteredPOs.map((po) => {
                      let items = [];
                      try {
                        items = JSON.parse(po.itemsJson || '[]');
                      } catch {}

                      return (
                        <tr key={po.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-950">
                            {po.poNumber}
                          </td>

                          <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                            {po.orderDate ? new Date(po.orderDate).toLocaleDateString() : '-'}
                          </td>

                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {po.dealerName}
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-700">
                              {items.length > 0 ? items[0].productName : '-'}
                            </div>
                            {items.length > 1 && (
                              <div className="text-[10px] text-slate-400">
                                + {items.length - 1} {lang === 'bn' ? 'টি অন্য পণ্য' : 'more items'}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {formatBdt(po.grandTotalBdt, lang)}
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                                po.status === 'RECEIVED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : po.status === 'PARTIALLY_RECEIVED'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : po.status === 'ORDERED'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : po.status === 'DRAFT'
                                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {po.status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canEdit && (po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED') && (
                                <button
                                  onClick={() => {
                                    setReceivingPO(po);
                                    if (items.length > 0) {
                                      const it = items[0];
                                      setReceivingForm({
                                        productId: it.productId || null,
                                        productName: it.productName,
                                        sku: it.sku || '',
                                        orderedQuantity: it.quantity,
                                        previouslyReceivedQuantity: it.receivedQuantity || 0,
                                        newlyReceivedQuantity: Math.max(1, it.quantity - (it.receivedQuantity || 0)),
                                        damagedQuantity: 0,
                                        notes: '',
                                      });
                                    }
                                  }}
                                  data-testid={`receive-po-btn-${po.id}`}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer transition shadow-2xs flex items-center gap-1"
                                >
                                  <Truck className="w-3 h-3" />
                                  <span>{lang === 'bn' ? 'পণ্য গ্রহণ' : 'Receive'}</span>
                                </button>
                              )}

                              <button
                                onClick={() => setPrintDocument({ type: 'PO', data: po })}
                                data-testid={`print-po-btn-${po.id}`}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                                title="Print Purchase Order"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: PURCHASED PRODUCTS (Catalog Integration & Inventory Tracking)
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'PURCHASED_PRODUCTS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'ক্রয়কৃত পণ্যের ক্যাটালগ ও ইনভেন্টরি ট্র্যাকিং' : 'Purchased Products & Inventory Inflow'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'ডিলারদের নিকট থেকে সংগৃহীত প্রোডাক্ট, গড় ক্রয়মূল্য, মোট গৃহীত ও ক্ষতিগ্রস্ত পণ্যের হিসাব'
                  : 'Aggregated product procurement details, purchase prices, received stock, and damage rates.'}
              </p>
            </div>
            <button
              onClick={() => handleExportCSV('purchased-products-report', aggregatedPurchasedProducts)}
              className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'এক্সপোর্ট CSV' : 'Export CSV'}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রোডাক্টের নাম' : 'Product Name'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'SKU' : 'SKU'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রধান ডিলার' : 'Primary Dealer'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'অর্ডারকৃত মোট' : 'Total Ordered'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'গৃহীত স্টক' : 'Received Stock'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'ক্ষতিগ্রস্ত' : 'Damaged / Rejected'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'সর্বশেষ ক্রয়মূল্য' : 'Last Purchase Price'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'মোট ইনভেস্টমেন্ট' : 'Total Spend'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {aggregatedPurchasedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো ক্রয়কৃত পণ্য তালিকাভুক্ত নেই।' : 'No purchased products found.'}
                      </td>
                    </tr>
                  ) : (
                    aggregatedPurchasedProducts.map((p, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                          <Package className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span>{p.productName}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">{p.sku}</td>
                        <td className="py-3 px-4 text-slate-700">{p.dealerName}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">
                          {p.totalOrderedQty} pcs
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600">
                          {p.totalReceivedQty} pcs
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-rose-600">
                          {p.totalDamagedQty} pcs
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                          {formatBdt(p.unitCost, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-indigo-950">
                          {formatBdt(p.totalCostBdt, lang)}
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

      {/* =====================================================================
          TAB 5: PAYMENTS & DUE MANAGEMENT (Record, Reversals, Clearance)
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'PAYMENTS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'পেমেন্ট নম্বর, ডিলারের নাম বা ট্রানজেকশন আইডি দিয়ে খুঁজুন...' : 'Search payment #, dealer, or transaction reference...'}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল স্ট্যাটাস' : 'All Status'}</option>
                <option value="COMPLETED">Completed (পরিবোধিত)</option>
                <option value="PENDING">Pending (ভেরিফিকেশন অপেক্ষমান)</option>
                <option value="REVERSED">Reversed (রিভার্সড)</option>
              </select>

              {canCreate && (
                <button
                  onClick={() => setIsRecordPaymentOpen(true)}
                  data-testid="record-payment-tab-btn"
                  className="px-3.5 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-emerald-800 transition shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'নতুন পেমেন্ট রেকর্ড' : 'Record Payment'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Payments Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'পেমেন্ট নম্বর' : 'Payment #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ডিলার' : 'Dealer'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'পেমেন্ট মেথড ও রেফারেন্স' : 'Method & Ref'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'টাকার পরিমাণ' : 'Amount'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'রেকর্ড করেছেন' : 'Recorded By'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো পেমেন্ট রেকর্ড নেই।' : 'No payment records found.'}
                      </td>
                    </tr>
                  ) : (
                    paymentsList
                      .filter((p) => {
                        const matchesStatus = paymentStatusFilter === 'ALL' || p.paymentStatus === paymentStatusFilter;
                        const matchesSearch =
                          p.paymentNumber?.toLowerCase().includes(paymentSearch.toLowerCase()) ||
                          p.transactionReference?.toLowerCase().includes(paymentSearch.toLowerCase());
                        return matchesStatus && matchesSearch;
                      })
                      .map((pay) => {
                        const d = dealersList.find((item) => item.id === pay.dealerId);
                        return (
                          <tr key={pay.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-slate-900">
                              {pay.paymentNumber}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-600 text-[11px]">
                              {pay.paymentDate ? new Date(pay.paymentDate).toLocaleDateString() : '-'}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800">
                              {d?.name || `Dealer #${pay.dealerId}`}
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-semibold text-slate-700">{pay.paymentMethod}</span>
                              {pay.transactionReference && (
                                <div className="text-[10px] text-slate-400 font-mono">
                                  Ref: {pay.transactionReference}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                              {formatBdt(pay.paymentAmountBdt, lang)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  pay.paymentStatus === 'COMPLETED'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : pay.paymentStatus === 'PENDING'
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {pay.paymentStatus}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-500 text-[11px]">
                              {pay.recordedBy || 'Super Admin'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {canManageRefunds && pay.paymentStatus === 'COMPLETED' && (
                                <button
                                  onClick={() => setReversingPayment(pay)}
                                  data-testid={`reverse-payment-btn-${pay.id}`}
                                  className="px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg cursor-pointer transition shadow-2xs"
                                >
                                  {lang === 'bn' ? 'রিভার্স' : 'Reverse'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: INVOICES & DOCUMENTS (Upload, Document Viewer)
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'DOCUMENTS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'ডিলার ইনভয়েস ও ভাউচার ডকুমেন্টস' : 'Dealer Invoices & Vouchers'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'সাপ্লায়ার বিল, ভ্যাট চালান মূসক-৬.৩, পেমেন্ট স্লিপ ও রিটার্ন ডকুমেন্ট আর্কাইভ'
                  : 'Supplier tax invoices, Mushak-6.3 challans, bank transfer receipts, and warranty claim proofs.'}
              </p>
            </div>
            {canCreate && (
              <button
                onClick={() => setIsUploadDocOpen(true)}
                data-testid="upload-document-btn"
                className="px-3.5 py-2 bg-indigo-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-indigo-900 transition shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'ডকুমেন্ট আপলোড' : 'Upload Document'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documentsList.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400">
                {lang === 'bn' ? 'কোনো ডকুমেন্ট আপলোড করা নেই।' : 'No documents uploaded yet.'}
              </div>
            ) : (
              documentsList.map((doc) => {
                const d = dealersList.find((item) => item.id === doc.dealerId);
                return (
                  <div
                    key={doc.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 hover:border-indigo-300 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                        <div>
                          <div className="font-bold text-xs text-slate-900 line-clamp-1">
                            {doc.originalFileName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">{doc.documentNumber}</div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {doc.documentType}
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px] text-slate-600">
                      <div>
                        <span className="text-slate-400">{lang === 'bn' ? 'ডিলার:' : 'Dealer:'}</span>{' '}
                        <span className="font-semibold text-slate-800">{d?.name || `Dealer #${doc.dealerId}`}</span>
                      </div>
                      {doc.notes && <div className="text-slate-500 italic">"{doc.notes}"</div>}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">
                        {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}
                      </span>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{lang === 'bn' ? 'ডকুমেন্ট দেখুন' : 'View File'}</span>
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 7: RETURNS & CLAIMS MANAGEMENT
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'RETURNS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'ডিলার রিটার্ন ও ড্যামেজ ক্লেইম ব্যবস্থাপনা' : 'Dealer Returns & Damage Claims'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'ত্রুটিপূর্ণ ও ক্ষতিগ্রস্ত পণ্যের ক্লেইম অনুমোদন ও লেজার অ্যাডজাস্টমেন্ট'
                  : 'Manage damaged item claims, return approvals, and billing ledger credits.'}
              </p>
            </div>
            {canCreate && (
              <button
                onClick={() => setIsCreateReturnOpen(true)}
                data-testid="create-return-claim-btn"
                className="px-3.5 py-2 bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-rose-800 transition shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'নতুন রিটার্ন ক্লেইম' : 'Create Return / Claim'}</span>
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ক্লেইম নম্বর' : 'Claim #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ডিলার' : 'Dealer'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'কারণ' : 'Reason'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'ক্লেইমকৃত রিফান্ড' : 'Claim Amount'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অনুমোদিত সমন্বয়' : 'Approved Adj'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {returnsList.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো রিটার্ন বা ক্লেইম রেকর্ড নেই।' : 'No return claims recorded.'}
                      </td>
                    </tr>
                  ) : (
                    returnsList.map((ret) => {
                      const d = dealersList.find((item) => item.id === ret.dealerId);
                      return (
                        <tr key={ret.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {ret.returnNumber}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {d?.name || `Dealer #${ret.dealerId}`}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            <div className="font-medium">{ret.productName}</div>
                            {ret.sku && <div className="text-[10px] text-slate-400 font-mono">SKU: {ret.sku}</div>}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">
                            {ret.quantity} pcs
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            <div>{ret.returnReason}</div>
                            {ret.defectDescription && (
                              <div className="text-[10px] text-slate-400 italic">
                                {ret.defectDescription}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                            {formatBdt(ret.requestedRefundBdt, lang)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                            {formatBdt(ret.approvedAdjustmentBdt, lang)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                ret.returnStatus === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : ret.returnStatus === 'REQUESTED' || ret.returnStatus === 'UNDER_REVIEW'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {ret.returnStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {canApprove && ret.returnStatus !== 'APPROVED' && ret.returnStatus !== 'RESOLVED' && (
                              <button
                                onClick={() => {
                                  setReviewingReturn(ret);
                                  setReviewAdjustmentAmount(String(ret.requestedRefundBdt || 0));
                                  setReviewReturnStatus('APPROVED');
                                }}
                                data-testid={`review-claim-btn-${ret.id}`}
                                className="px-2 py-1 text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg cursor-pointer transition shadow-2xs"
                              >
                                {lang === 'bn' ? 'রিভিউ' : 'Review'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 8: REPORTS & EXPORT
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'REPORTS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'ডিলার অডিট রিপোর্ট ও ডেটা এক্সপোর্ট' : 'Dealer Procurement Reports & Statements'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'ডিলারভিত্তিক মোট ক্রয়, পরিশোধ, বকেয়া, তারিখভিত্তিক হিস্ট্রি ও CSV এক্সপোর্ট'
                  : 'Generate dealer transaction statements, overdue reports, and export to CSV.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'রিপোর্ট টাইপ' : 'Report Type'}
                </label>
                <select
                  value={selectedReportType}
                  onChange={(e) => setSelectedReportType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none"
                >
                  <option value="DEALER_PURCHASES">1. Dealer-wise Total Purchases</option>
                  <option value="DEALER_PAYMENTS">2. Dealer-wise Total Payments</option>
                  <option value="OUTSTANDING_DUES">3. Current Outstanding Dues Report</option>
                  <option value="PURCHASE_HISTORY">4. Purchase Orders History by Date</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'নির্দিষ্ট ডিলার ফিল্টার (ঐচ্ছিক)' : 'Filter by Dealer (Optional)'}
                </label>
                <select
                  value={reportFilterDealerId}
                  onChange={(e) => setReportFilterDealerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none"
                >
                  <option value="">{lang === 'bn' ? 'সকল ডিলার' : 'All Dealers'}</option>
                  {dealersList.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.name} ({d.dealerCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2">
                <button
                  onClick={handleGenerateReport}
                  className="flex-1 px-4 py-2 bg-indigo-950 text-white rounded-xl text-xs font-bold hover:bg-indigo-900 cursor-pointer shadow-2xs"
                >
                  {lang === 'bn' ? 'রিপোর্ট তৈরি করুন' : 'Generate Report'}
                </button>
                {generatedReport && (
                  <button
                    onClick={() => handleExportCSV(selectedReportType.toLowerCase(), generatedReport.reportData)}
                    className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                )}
              </div>
            </div>

            {/* Render Generated Report */}
            {generatedReport && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-600 font-mono">
                  <span>Total Records: {generatedReport.totalRecords}</span>
                  <span>Generated: {new Date().toLocaleDateString()}</span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                      <tr>
                        {generatedReport.reportData.length > 0 &&
                          Object.keys(generatedReport.reportData[0]).map((col) => (
                            <th key={col} className="py-2.5 px-3">
                              {col.replace(/([A-Z])/g, ' $1')}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {generatedReport.reportData.map((row: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          {Object.values(row).map((val: any, j: number) => (
                            <td key={j} className="py-2.5 px-3">
                              {typeof val === 'number' && val > 999
                                ? `৳${val.toLocaleString()}`
                                : String(val ?? '-')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 9: ACTIVITY HISTORY & AUDIT LOGS
          ===================================================================== */}
      {!selectedDealerId && activeTab === 'ACTIVITY' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                <span>{lang === 'bn' ? 'ডিলার ম্যানেজমেন্ট অডিট ট্রেইল' : 'Immutable Dealer Audit Logs'}</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'ডিলার তৈরি, পারচেজ অর্ডার, পণ্য গ্রহণ, পেমেন্ট ও রিভার্সালের পূর্ণাঙ্গ ইতিহাস'
                  : 'Tamper-proof audit logs for dealer registration, POs, product receiving, payments, and reversals.'}
              </p>
            </div>
            <button
              onClick={() => handleExportCSV('dealer-audit-logs', auditLogsList)}
              className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'এক্সপোর্ট CSV' : 'Export Logs'}</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {auditLogsList.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                {lang === 'bn' ? 'কোনো অডিট লগ নেই।' : 'No activity records found.'}
              </div>
            ) : (
              auditLogsList.map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {log.action}
                      </span>
                      <span className="font-bold text-slate-900">{log.dealerName}</span>
                    </div>
                    <div className="text-slate-600">{log.details}</div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-[11px] text-slate-400">
                    <div>{log.performedBy}</div>
                    <div>{log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          INDIVIDUAL DEALER PROFILE VIEW (8 Internal Tabs A-H)
          ===================================================================== */}
      {selectedDealerId && profileData && (
        <div className="space-y-6">
          {/* Profile Header Summary Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-indigo-600 shrink-0" />
                    <span>{profileData.dealer.name}</span>
                  </h3>
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                    {profileData.dealer.dealerCode}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      profileData.dealer.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {profileData.dealer.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-mono">
                  <span className="flex items-center gap-1 font-sans">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profileData.dealer.contactPerson || 'Proprietor'}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profileData.dealer.phone}</span>
                  </span>
                  {profileData.dealer.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{profileData.dealer.email}</span>
                    </span>
                  )}
                  <span className="flex items-center gap-1 font-sans">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profileData.dealer.businessAddress || profileData.dealer.areaCity}</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPrintDocument({ type: 'STATEMENT', data: profileData })}
                  data-testid="print-dealer-statement-btn"
                  className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'স্টেটমেন্ট প্রিন্ট' : 'Print Statement'}</span>
                </button>
              </div>
            </div>

            {/* 4 Financial KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-[10px] text-slate-500 uppercase font-bold">{lang === 'bn' ? 'মোট ক্রয়' : 'Total Purchases'}</div>
                <div className="text-lg font-bold text-slate-900 font-mono mt-0.5">
                  {formatBdt(profileData.summary?.totalPurchasesBdt || 0, lang)}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-[10px] text-slate-500 uppercase font-bold">{lang === 'bn' ? 'মোট পরিশোধিত' : 'Total Paid'}</div>
                <div className="text-lg font-bold text-emerald-700 font-mono mt-0.5">
                  {formatBdt(profileData.summary?.totalPaidBdt || 0, lang)}
                </div>
              </div>

              <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-200">
                <div className="text-[10px] text-rose-700 uppercase font-bold">{lang === 'bn' ? 'বর্তমান বকেয়া' : 'Outstanding Due'}</div>
                <div className="text-lg font-bold text-rose-700 font-mono mt-0.5">
                  {formatBdt(profileData.summary?.outstandingDueBdt || 0, lang)}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-[10px] text-slate-500 uppercase font-bold">{lang === 'bn' ? 'রিটার্ন সমন্বয়' : 'Approved Returns'}</div>
                <div className="text-lg font-bold text-slate-800 font-mono mt-0.5">
                  {formatBdt(profileData.summary?.totalApprovedReturnsBdt || 0, lang)}
                </div>
              </div>
            </div>
          </div>

          {/* 8 Profile Sub-Tabs Navigation */}
          <div className="flex border-b border-slate-200 overflow-x-auto gap-1 pb-1">
            {[
              { id: 'OVERVIEW', label: 'A. Overview', icon: BarChart3 },
              { id: 'PURCHASES', label: `B. Purchase History (${profileData.purchaseOrders?.length || 0})`, icon: ShoppingBag },
              { id: 'PRODUCTS', label: `C. Products (${profileData.products?.length || 0})`, icon: Package },
              { id: 'PAYMENTS', label: `D. Payments (${profileData.payments?.length || 0})`, icon: CreditCard },
              { id: 'LEDGER', label: `E. Due Ledger (${profileData.ledger?.length || 0})`, icon: Receipt },
              { id: 'DOCUMENTS', label: `F. Invoices & Docs (${profileData.documents?.length || 0})`, icon: FileText },
              { id: 'RETURNS', label: `G. Returns & Claims (${profileData.returns?.length || 0})`, icon: RotateCcw },
              { id: 'NOTES_ACTIVITY', label: `H. Notes & Activity (${profileData.auditLogs?.length || 0})`, icon: History },
            ].map((st) => {
              const Icon = st.icon;
              const isActive = dealerProfileTab === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => setDealerProfileTab(st.id as ProfileSubTab)}
                  data-testid={`profile-subtab-${st.id.toLowerCase()}`}
                  className={`px-3 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-indigo-950 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Tab A: Overview */}
          {dealerProfileTab === 'OVERVIEW' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                  {lang === 'bn' ? 'ডিলার কন্টাক্ট ও বাণিজ্যিক বিবরণী' : 'Commercial Profile & Terms'}
                </h4>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Business Type</span>
                    <span className="font-semibold text-slate-800">{profileData.dealer.businessType}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Category</span>
                    <span className="font-semibold text-slate-800">{profileData.dealer.category}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Payment Terms</span>
                    <span className="font-semibold text-slate-800">{profileData.dealer.paymentTerms}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Default Due Cycle</span>
                    <span className="font-semibold text-slate-800">{profileData.dealer.defaultDueDays} Days</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Commission Rate</span>
                    <span className="font-semibold text-slate-800">{profileData.dealer.commissionRatePercent}%</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-500">Opening Balance</span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatBdt(profileData.dealer.openingBalanceBdt, lang)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                  {lang === 'bn' ? 'সাম্প্রতিক কার্যক্রম সারসংক্ষেপ' : 'Recent Transaction Snapshot'}
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <span className="text-slate-600">Total Purchase Orders</span>
                    <span className="font-mono font-bold text-slate-900">{profileData.purchaseOrders?.length || 0}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <span className="text-slate-600">Total Payments Recorded</span>
                    <span className="font-mono font-bold text-emerald-700">{profileData.payments?.length || 0}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <span className="text-slate-600">Active Return Claims</span>
                    <span className="font-mono font-bold text-slate-900">{profileData.returns?.length || 0}</span>
                  </div>
                  {profileData.dealer.notes && (
                    <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 text-[11px] text-slate-600">
                      <span className="font-bold text-indigo-900">Internal Notes: </span>
                      {profileData.dealer.notes}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sub-Tab B: Purchase History */}
          {dealerProfileTab === 'PURCHASES' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="py-3 px-4">PO #</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Items Summary</th>
                      <th className="py-3 px-4 text-right">Grand Total</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(profileData.purchaseOrders || []).map((po: any) => {
                      let items = [];
                      try {
                        items = JSON.parse(po.itemsJson || '[]');
                      } catch {}
                      return (
                        <tr key={po.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-950">{po.poNumber}</td>
                          <td className="py-3 px-4 font-mono text-[11px]">
                            {po.orderDate ? new Date(po.orderDate).toLocaleDateString() : '-'}
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {items.map((it: any, i: number) => (
                              <div key={i} className="text-[11px]">
                                • {it.productName} ({it.quantity} pcs @ ৳{it.unitPurchaseCostBdt})
                              </div>
                            ))}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {formatBdt(po.grandTotalBdt, lang)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              {po.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => setPrintDocument({ type: 'PO', data: po })}
                              className="p-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-600"
                              title="Print PO"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Tab C: Products */}
          {dealerProfileTab === 'PRODUCTS' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Product Name</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4 text-center">Total Ordered</th>
                      <th className="py-3 px-4 text-center">Received Stock</th>
                      <th className="py-3 px-4 text-center">Damaged / Rejected</th>
                      <th className="py-3 px-4 text-right">Last Purchase Price</th>
                      <th className="py-3 px-4 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(profileData.products || []).map((p: any, i: number) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-900">{p.productName}</td>
                        <td className="py-3 px-4 font-mono text-slate-500">{p.sku}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">
                          {p.totalOrderedQty} pcs
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600">
                          {p.totalReceivedQty} pcs
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-rose-600">
                          {p.totalDamagedQty} pcs
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                          {formatBdt(p.lastPurchasePriceBdt, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-indigo-950">
                          {formatBdt(p.totalSpendBdt, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Tab D: Payments */}
          {dealerProfileTab === 'PAYMENTS' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Payment #</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Method & Ref</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(profileData.payments || []).map((pay: any) => (
                      <tr key={pay.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{pay.paymentNumber}</td>
                        <td className="py-3 px-4 font-mono text-[11px]">
                          {pay.paymentDate ? new Date(pay.paymentDate).toLocaleDateString() : '-'}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-700">{pay.paymentMethod}</span>
                          {pay.transactionReference && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              Ref: {pay.transactionReference}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                          {formatBdt(pay.paymentAmountBdt, lang)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              pay.paymentStatus === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : pay.paymentStatus === 'PENDING'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {pay.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">{pay.recordedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Tab E: Professional Double-Entry Due Ledger */}
          {dealerProfileTab === 'LEDGER' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-indigo-600" />
                    <span>{lang === 'bn' ? 'অফিশিয়াল ডিলার বকেয়া লেজার' : 'Dual-Entry General Due Ledger'}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'ডেবিট = দেয় দেনা (Payable Liability), ক্রেডিট = পরিশোধ বা ফেরত সমন্বয়'
                      : 'Debit = Increases payable liability to dealer. Credit = Payments & approved returns.'}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Closing Balance Due</div>
                  <div className="text-lg font-bold font-mono text-rose-700">
                    {formatBdt(profileData.summary?.outstandingDueBdt || 0, lang)}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Entry #</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4 text-right">Debit (৳)</th>
                      <th className="py-3 px-4 text-right">Credit (৳)</th>
                      <th className="py-3 px-4 text-right">Running Balance (৳)</th>
                      <th className="py-3 px-4">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {(profileData.ledger || []).map((entry: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-600">
                          {entry.transactionDate ? new Date(entry.transactionDate).toLocaleDateString() : '-'}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-slate-800">{entry.entryNumber || `LED-${idx + 1}`}</td>
                        <td className="py-2.5 px-4">
                          <span className="font-sans text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {entry.transactionType}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-sans text-slate-800">{entry.description}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-rose-600">
                          {entry.debitBdt > 0 ? `+৳${entry.debitBdt.toLocaleString()}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-600">
                          {entry.creditBdt > 0 ? `-৳${entry.creditBdt.toLocaleString()}` : '-'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-slate-900 bg-slate-50/50">
                          ৳{(entry.runningBalanceBdt || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 font-sans text-slate-500 text-[10px]">
                          {entry.recordedBy || 'Super Admin'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Tab F: Invoices & Docs */}
          {dealerProfileTab === 'DOCUMENTS' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                  Attached Invoices, Receipts & Vouchers
                </h4>
                <button
                  onClick={() => {
                    setDocForm({ ...docForm, dealerId: String(selectedDealerId) });
                    setIsUploadDocOpen(true);
                  }}
                  className="px-3 py-1.5 bg-indigo-950 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-indigo-900"
                >
                  Upload New
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(profileData.documents || []).map((doc: any) => (
                  <div
                    key={doc.id}
                    className="p-3 border border-slate-200 rounded-xl flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900">{doc.originalFileName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{doc.documentType} • {doc.documentNumber}</div>
                    </div>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-indigo-600 font-bold hover:underline"
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sub-Tab G: Returns & Claims */}
          {dealerProfileTab === 'RETURNS' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Claim #</th>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4 text-center">Qty</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-4 text-right">Claim Amount</th>
                      <th className="py-3 px-4 text-right">Approved Credit</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(profileData.returns || []).map((ret: any) => (
                      <tr key={ret.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{ret.returnNumber}</td>
                        <td className="py-3 px-4 text-slate-800">{ret.productName}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold">{ret.quantity}</td>
                        <td className="py-3 px-4 text-slate-600">{ret.returnReason}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                          {formatBdt(ret.requestedRefundBdt, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                          {formatBdt(ret.approvedAdjustmentBdt, lang)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {ret.returnStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-Tab H: Notes & Activity */}
          {dealerProfileTab === 'NOTES_ACTIVITY' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                Dealer Activity History & Staff Notes
              </h4>
              <div className="divide-y divide-slate-100 text-xs">
                {(profileData.auditLogs || []).map((log: any) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 mr-2">
                        {log.action}
                      </span>
                      <span className="text-slate-700">{log.details}</span>
                    </div>
                    <span className="text-slate-400 font-mono text-[11px] shrink-0">
                      {log.performedBy} • {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : '-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          MODAL: ADD DEALER
          ===================================================================== */}
      {isAddDealerOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>{lang === 'bn' ? 'নতুন ডিলার নিবন্ধন করুন' : 'Register New Dealer'}</span>
              </h3>
              <button
                onClick={() => setIsAddDealerOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddDealerSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dealer Code (Unique ID)</label>
                  <input
                    type="text"
                    value={dealerForm.dealerCode}
                    onChange={(e) => setDealerForm({ ...dealerForm, dealerCode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business / Dealer Name *</label>
                  <input
                    type="text"
                    required
                    value={dealerForm.name}
                    onChange={(e) => setDealerForm({ ...dealerForm, name: e.target.value })}
                    placeholder="e.g. Dhaka Muslin & Silk Mills"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={dealerForm.contactPerson}
                    onChange={(e) => setDealerForm({ ...dealerForm, contactPerson: e.target.value })}
                    placeholder="Manager / Owner name"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={dealerForm.phone}
                    onChange={(e) => setDealerForm({ ...dealerForm, phone: e.target.value })}
                    placeholder="017xxxxxxxx"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={dealerForm.whatsapp}
                    onChange={(e) => setDealerForm({ ...dealerForm, whatsapp: e.target.value })}
                    placeholder="017xxxxxxxx"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business Type</label>
                  <select
                    value={dealerForm.businessType}
                    onChange={(e) => setDealerForm({ ...dealerForm, businessType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="WHOLESALER">Wholesaler</option>
                    <option value="MANUFACTURER">Manufacturer</option>
                    <option value="DIRECT_IMPORTER">Direct Importer</option>
                    <option value="DISTRIBUTOR">Distributor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dealer Category</label>
                  <select
                    value={dealerForm.category}
                    onChange={(e) => setDealerForm({ ...dealerForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="FASHION">Fashion & Apparel</option>
                    <option value="ELECTRONICS">Electronics & Gadgets</option>
                    <option value="COSMETICS">Cosmetics & Beauty</option>
                    <option value="GROCERIES">Groceries & Food</option>
                    <option value="GENERAL">General</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Area / City</label>
                  <input
                    type="text"
                    value={dealerForm.areaCity}
                    onChange={(e) => setDealerForm({ ...dealerForm, areaCity: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Terms</label>
                  <select
                    value={dealerForm.paymentTerms}
                    onChange={(e) => setDealerForm({ ...dealerForm, paymentTerms: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="NET_15">Net 15 Days</option>
                    <option value="NET_30">Net 30 Days</option>
                    <option value="NET_45">Net 45 Days</option>
                    <option value="COD">Cash on Delivery</option>
                    <option value="ADVANCE">Advance Payment</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Cycle Days</label>
                  <input
                    type="number"
                    value={dealerForm.defaultDueDays}
                    onChange={(e) => setDealerForm({ ...dealerForm, defaultDueDays: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opening Balance (BDT)</label>
                  <input
                    type="number"
                    value={dealerForm.openingBalanceBdt}
                    onChange={(e) => setDealerForm({ ...dealerForm, openingBalanceBdt: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Business Address</label>
                <input
                  type="text"
                  value={dealerForm.businessAddress}
                  onChange={(e) => setDealerForm({ ...dealerForm, businessAddress: e.target.value })}
                  placeholder="Market name, Shop number, Road, City"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes & Contract Terms</label>
                <textarea
                  rows={2}
                  value={dealerForm.notes}
                  onChange={(e) => setDealerForm({ ...dealerForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddDealerOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                >
                  Save Dealer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: EDIT DEALER
          ===================================================================== */}
      {editingDealer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-600" />
                <span>Edit Dealer ({editingDealer.name})</span>
              </h3>
              <button
                onClick={() => setEditingDealer(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditDealerSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business Name</label>
                  <input
                    type="text"
                    required
                    value={editingDealer.name || ''}
                    onChange={(e) => setEditingDealer({ ...editingDealer, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={editingDealer.contactPerson || ''}
                    onChange={(e) => setEditingDealer({ ...editingDealer, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    required
                    value={editingDealer.phone || ''}
                    onChange={(e) => setEditingDealer({ ...editingDealer, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={editingDealer.whatsapp || ''}
                    onChange={(e) => setEditingDealer({ ...editingDealer, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingDealer.status || 'ACTIVE'}
                    onChange={(e) => setEditingDealer({ ...editingDealer, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Terms</label>
                  <select
                    value={editingDealer.paymentTerms || 'NET_30'}
                    onChange={(e) => setEditingDealer({ ...editingDealer, paymentTerms: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="NET_15">Net 15 Days</option>
                    <option value="NET_30">Net 30 Days</option>
                    <option value="NET_45">Net 45 Days</option>
                    <option value="COD">Cash on Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Days</label>
                  <input
                    type="number"
                    value={editingDealer.defaultDueDays || 30}
                    onChange={(e) => setEditingDealer({ ...editingDealer, defaultDueDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Commission %</label>
                  <input
                    type="number"
                    value={editingDealer.commissionRatePercent || 10}
                    onChange={(e) =>
                      setEditingDealer({ ...editingDealer, commissionRatePercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editingDealer.notes || ''}
                  onChange={(e) => setEditingDealer({ ...editingDealer, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDealer(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                >
                  Update Dealer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: CREATE PURCHASE ORDER (PO Line Items & Real-Time Calculation)
          ===================================================================== */}
      {isCreatePOOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-indigo-600" />
                  <span>{lang === 'bn' ? 'নতুন পারচেজ অর্ডার তৈরি' : 'Create Purchase Order'}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'অর্ডার তৈরির পর বকেয়া লেজারে যুক্ত হবে। গোডাউনে রিসিভ করার পর ইনভেন্টরি স্টক বৃদ্ধি পাবে।'
                    : 'Order creation records ledger payable. Stock increases only when accepted goods are received.'}
                </p>
              </div>
              <button
                onClick={() => setIsCreatePOOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePOSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Dealer *</label>
                  <select
                    required
                    value={poForm.dealerId}
                    onChange={(e) => setPoForm({ ...poForm, dealerId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">-- Choose Wholesale Dealer --</option>
                    {dealersList.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.name} ({d.dealerCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Date</label>
                  <input
                    type="date"
                    value={poForm.orderDate}
                    onChange={(e) => setPoForm({ ...poForm, orderDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expected Delivery Date</label>
                  <input
                    type="date"
                    value={poForm.expectedDeliveryDate}
                    onChange={(e) => setPoForm({ ...poForm, expectedDeliveryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* Items Line Items Builder */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Order Items (Products)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPoForm({
                        ...poForm,
                        items: [
                          ...poForm.items,
                          {
                            productId: null,
                            productName: '',
                            sku: '',
                            quantity: 1,
                            unitPurchaseCostBdt: 0,
                          },
                        ],
                      })
                    }
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {poForm.items.map((item, index) => {
                    return (
                      <div
                        key={index}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-12 gap-2 items-center"
                      >
                        <div className="col-span-12 sm:col-span-5">
                          <label className="block text-[10px] text-slate-500 mb-0.5">Product Name</label>
                          <input
                            type="text"
                            required
                            value={item.productName}
                            onChange={(e) => {
                              const copy = [...poForm.items];
                              copy[index].productName = e.target.value;
                              setPoForm({ ...poForm, items: copy });
                            }}
                            placeholder="Product Title or Custom Sourcing Item"
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          />
                        </div>

                        <div className="col-span-4 sm:col-span-2">
                          <label className="block text-[10px] text-slate-500 mb-0.5">SKU (Optional)</label>
                          <input
                            type="text"
                            value={item.sku}
                            onChange={(e) => {
                              const copy = [...poForm.items];
                              copy[index].sku = e.target.value;
                              setPoForm({ ...poForm, items: copy });
                            }}
                            placeholder="SKU-101"
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-mono"
                          />
                        </div>

                        <div className="col-span-3 sm:col-span-2">
                          <label className="block text-[10px] text-slate-500 mb-0.5">Qty</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => {
                              const copy = [...poForm.items];
                              copy[index].quantity = Math.max(1, Number(e.target.value) || 1);
                              setPoForm({ ...poForm, items: copy });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-mono"
                          />
                        </div>

                        <div className="col-span-3 sm:col-span-2">
                          <label className="block text-[10px] text-slate-500 mb-0.5">Unit Cost (৳)</label>
                          <input
                            type="number"
                            min="0"
                            value={item.unitPurchaseCostBdt}
                            onChange={(e) => {
                              const copy = [...poForm.items];
                              copy[index].unitPurchaseCostBdt = Math.max(0, Number(e.target.value) || 0);
                              setPoForm({ ...poForm, items: copy });
                            }}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-mono"
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1 flex items-end justify-end">
                          {poForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = poForm.items.filter((_, idx) => idx !== index);
                                setPoForm({ ...poForm, items: copy });
                              }}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Discount, Tax & Charges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Discount (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={poForm.discountBdt}
                    onChange={(e) => setPoForm({ ...poForm, discountBdt: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Additional Charges (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={poForm.additionalChargesBdt}
                    onChange={(e) => setPoForm({ ...poForm, additionalChargesBdt: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tax (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={poForm.taxBdt}
                    onChange={(e) => setPoForm({ ...poForm, taxBdt: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* Calculated Totals Summary */}
              {(() => {
                const totals = calculatePurchaseOrderTotals(
                  poForm.items,
                  Number(poForm.discountBdt) || 0,
                  Number(poForm.additionalChargesBdt) || 0,
                  Number(poForm.taxBdt) || 0
                );
                return (
                  <div className="p-3 bg-slate-900 text-white rounded-xl flex items-center justify-between text-xs font-mono">
                    <div className="space-x-4">
                      <span>Subtotal: ৳{totals.subtotalBdt.toLocaleString()}</span>
                      <span>Discount: -৳{totals.discountBdt.toLocaleString()}</span>
                      <span>Charges: +৳{totals.additionalChargesBdt.toLocaleString()}</span>
                    </div>
                    <div className="text-sm font-bold text-emerald-400">
                      Grand Total: ৳{totals.grandTotalBdt.toLocaleString()}
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreatePOOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                >
                  Confirm & Place Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: PRODUCT RECEIVING (CRITICAL: Only accepted goods increase stock)
          ===================================================================== */}
      {receivingPO && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  <span>Receive Shipment ({receivingPO.poNumber})</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Dealer: {receivingPO.dealerName}
                </p>
              </div>
              <button
                onClick={() => setReceivingPO(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleProductReceivingSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 font-medium">
                ⚠️ <span className="font-bold">Critical Inventory Rule: </span>
                Stock increases ONLY after accepted quantity is confirmed. Damaged or rejected quantities are never added to available inventory.
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product</label>
                <input
                  type="text"
                  disabled
                  value={receivingForm.productName}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-100 text-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Total Ordered Qty</label>
                  <input
                    type="number"
                    disabled
                    value={receivingForm.orderedQuantity}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Previously Received</label>
                  <input
                    type="number"
                    disabled
                    value={receivingForm.previouslyReceivedQuantity}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Newly Received Qty *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={receivingForm.newlyReceivedQuantity}
                    onChange={(e) =>
                      setReceivingForm({
                        ...receivingForm,
                        newlyReceivedQuantity: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Damaged / Rejected Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={receivingForm.damagedQuantity}
                    onChange={(e) =>
                      setReceivingForm({
                        ...receivingForm,
                        damagedQuantity: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* Accepted preview */}
              <div className="p-3 bg-slate-900 text-white rounded-xl flex items-center justify-between text-xs font-mono">
                <span>
                  Accepted Qty to Add to Stock:
                </span>
                <span className="text-sm font-bold text-emerald-400">
                  {Math.max(0, receivingForm.newlyReceivedQuantity - receivingForm.damagedQuantity)} units
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Receiving Inspection Notes</label>
                <textarea
                  rows={2}
                  value={receivingForm.notes}
                  onChange={(e) => setReceivingForm({ ...receivingForm, notes: e.target.value })}
                  placeholder="Barcode verified, batch number, unboxing condition notes..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReceivingPO(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 text-white rounded-lg font-bold cursor-pointer hover:bg-emerald-800"
                >
                  Confirm & Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: RECORD PAYMENT
          ===================================================================== */}
      {isRecordPaymentOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'bn' ? 'ডিলার পেমেন্ট রেকর্ড করুন' : 'Record Dealer Payment'}</span>
              </h3>
              <button
                onClick={() => setIsRecordPaymentOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Dealer *</label>
                <select
                  required
                  value={paymentForm.dealerId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, dealerId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">-- Choose Dealer --</option>
                  {dealersList.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.name} (Due: ৳{(d.outstandingDueBdt || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Amount (BDT ৳) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={paymentForm.paymentAmountBdt}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentAmountBdt: e.target.value })}
                  placeholder="e.g. 25000"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="BKASH">bKash Merchant</option>
                    <option value="NAGAD">Nagad</option>
                    <option value="ROCKET">Rocket</option>
                    <option value="CASH">Cash in Hand</option>
                    <option value="OTHER">Other / Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={paymentForm.paymentStatus}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentStatus: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="COMPLETED">Completed (Paid)</option>
                    <option value="PENDING">Pending (Clearing)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transaction Ref / Cheque #</label>
                <input
                  type="text"
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                  placeholder="EBL-TRX-99482 / Cheque #1004"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Notes</label>
                <textarea
                  rows={2}
                  value={paymentForm.paymentNotes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentNotes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
                ℹ️ Only <span className="font-bold text-slate-900">Completed</span> payments reduce the outstanding due and create credit ledger entries.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRecordPaymentOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 text-white rounded-lg font-bold cursor-pointer hover:bg-emerald-800"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: REVERSE PAYMENT
          ===================================================================== */}
      {reversingPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-rose-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-rose-800 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Reverse Payment ({reversingPayment.paymentNumber})</span>
              </h3>
              <button
                onClick={() => setReversingPayment(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReversePaymentSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 space-y-1">
                <div className="font-bold">Are you sure you want to reverse this payment?</div>
                <div className="text-[11px]">
                  Amount: ৳{reversingPayment.paymentAmountBdt?.toLocaleString()} • Method: {reversingPayment.paymentMethod}
                </div>
                <div className="text-[11px] text-rose-700">
                  Reversing will restore the liability in the due ledger and create an audit log.
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reversal Reason (Required) *</label>
                <textarea
                  rows={3}
                  required
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder="e.g. Bank cheque bounced / duplicate entry / wrong beneficiary account..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReversingPayment(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-700 text-white rounded-lg font-bold cursor-pointer hover:bg-rose-800"
                >
                  Confirm Reversal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: CREATE RETURN / CLAIM
          ===================================================================== */}
      {isCreateReturnOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600" />
                <span>Create Return / Damage Claim</span>
              </h3>
              <button
                onClick={() => setIsCreateReturnOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateReturnSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Dealer *</label>
                <select
                  required
                  value={returnForm.dealerId}
                  onChange={(e) => setReturnForm({ ...returnForm, dealerId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">-- Choose Dealer --</option>
                  {dealersList.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={returnForm.productName}
                  onChange={(e) => setReturnForm({ ...returnForm, productName: e.target.value })}
                  placeholder="e.g. Dhakai Muslin Plum Jamdani"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={returnForm.quantity}
                    onChange={(e) => setReturnForm({ ...returnForm, quantity: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Claim Amount (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={returnForm.requestedRefundBdt}
                    onChange={(e) => setReturnForm({ ...returnForm, requestedRefundBdt: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Return Reason *</label>
                <select
                  value={returnForm.returnReason}
                  onChange={(e) => setReturnForm({ ...returnForm, returnReason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Defective upon arrival">Defective upon arrival (উৎপাদন ত্রুটি)</option>
                  <option value="Damaged in transit">Damaged in transit (পরিবহন ক্ষতি)</option>
                  <option value="Wrong product delivered">Wrong product delivered (ভুল পণ্য সরবরাহ)</option>
                  <option value="Quality mismatch">Quality mismatch (মানের অমিল)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Defect Description</label>
                <textarea
                  rows={2}
                  value={returnForm.defectDescription}
                  onChange={(e) => setReturnForm({ ...returnForm, defectDescription: e.target.value })}
                  placeholder="Specific defect, broken part, or condition details..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateReturnOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-700 text-white rounded-lg font-bold cursor-pointer hover:bg-rose-800"
                >
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: REVIEW RETURN CLAIM
          ===================================================================== */}
      {reviewingReturn && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                Review Claim ({reviewingReturn.returnNumber})
              </h3>
              <button
                onClick={() => setReviewingReturn(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReviewReturnSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="font-bold text-slate-800">{reviewingReturn.productName}</div>
                <div className="text-[11px] text-slate-600">
                  Qty: {reviewingReturn.quantity} • Reason: {reviewingReturn.returnReason}
                </div>
                <div className="text-[11px] text-slate-600 font-mono">
                  Requested: ৳{reviewingReturn.requestedRefundBdt?.toLocaleString()}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Decision / Status</label>
                <select
                  value={reviewReturnStatus}
                  onChange={(e: any) => setReviewReturnStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="APPROVED">Approve (অনুমোদিত - লেজারে ক্রেডিট সমন্বয়)</option>
                  <option value="REJECTED">Reject (প্রত্যাখ্যান)</option>
                  <option value="RESOLVED">Resolved (নিষ্পন্ন)</option>
                </select>
              </div>

              {reviewReturnStatus === 'APPROVED' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Approved Adjustment (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={reviewAdjustmentAmount}
                    onChange={(e) => setReviewAdjustmentAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    This amount will be credited to the dealer due ledger.
                  </p>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Resolution Notes</label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Reason for decision, supplier acknowledgment..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReviewingReturn(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                >
                  Save Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: UPLOAD DOCUMENT
          ===================================================================== */}
      {isUploadDocOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Upload Dealer Document</span>
              </h3>
              <button
                onClick={() => setIsUploadDocOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadDocumentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Dealer *</label>
                <select
                  required
                  value={docForm.dealerId}
                  onChange={(e) => setDocForm({ ...docForm, dealerId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">-- Choose Dealer --</option>
                  {dealersList.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Type</label>
                <select
                  value={docForm.documentType}
                  onChange={(e) => setDocForm({ ...docForm, documentType: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="INVOICE">Tax Invoice (চালান)</option>
                  <option value="PURCHASE_BILL">Purchase Bill (বিল)</option>
                  <option value="PAYMENT_RECEIPT">Bank / Payment Receipt</option>
                  <option value="BANK_PROOF">MFS / Cheque Proof</option>
                  <option value="RETURN_DOC">Return / Warranty Challan</option>
                  <option value="OTHER">Other Contract Document</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Title / File Name *</label>
                <input
                  type="text"
                  required
                  value={docForm.originalFileName}
                  onChange={(e) => setDocForm({ ...docForm, originalFileName: e.target.value })}
                  placeholder="e.g. DhakaMuslin_Mushak6_3_Oct2026.pdf"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">File URL / Storage Link *</label>
                <input
                  type="url"
                  required
                  value={docForm.fileUrl}
                  onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={docForm.notes}
                  onChange={(e) => setDocForm({ ...docForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadDocOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                >
                  Upload & Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: PRINT PURCHASE ORDER / STATEMENT
          ===================================================================== */}
      {printDocument && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 space-y-6 border border-slate-200 shadow-2xl my-6 font-sans">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-xl font-black text-indigo-950 tracking-tight">
                  ZAVORA EXPRESS MARKETPLACE
                </div>
                <div className="text-xs text-slate-500">Official Wholesale Procurement & Logistics Ledger</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold font-mono text-slate-900">
                  {printDocument.type === 'PO' ? printDocument.data.poNumber : `STATEMENT-${printDocument.data.dealer.dealerCode}`}
                </div>
                <div className="text-xs text-slate-400">Date: {new Date().toLocaleDateString()}</div>
              </div>
            </div>

            {printDocument.type === 'PO' ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-slate-50 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">Supplier: {printDocument.data.dealerName}</div>
                  <div className="text-slate-600">Status: {printDocument.data.status}</div>
                  <div className="text-slate-600 font-mono">Issued by: {printDocument.data.createdBy}</div>
                </div>

                <table className="w-full text-left border-collapse border border-slate-200">
                  <thead className="bg-slate-100 font-bold text-slate-700">
                    <tr>
                      <th className="p-2 border border-slate-200">Item</th>
                      <th className="p-2 border border-slate-200 text-center">Qty</th>
                      <th className="p-2 border border-slate-200 text-right">Unit Cost</th>
                      <th className="p-2 border border-slate-200 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      let items = [];
                      try {
                        items = JSON.parse(printDocument.data.itemsJson || '[]');
                      } catch {}
                      return items.map((it: any, i: number) => (
                        <tr key={i}>
                          <td className="p-2 border border-slate-200 font-semibold">{it.productName}</td>
                          <td className="p-2 border border-slate-200 text-center font-mono">{it.quantity}</td>
                          <td className="p-2 border border-slate-200 text-right font-mono">৳{it.unitPurchaseCostBdt}</td>
                          <td className="p-2 border border-slate-200 text-right font-mono">৳{it.subtotalBdt}</td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>

                <div className="space-y-1 text-right font-mono font-bold">
                  <div>Subtotal: ৳{printDocument.data.subtotalBdt?.toLocaleString()}</div>
                  {printDocument.data.discountBdt > 0 && (
                    <div className="text-emerald-600">Discount: -৳{printDocument.data.discountBdt?.toLocaleString()}</div>
                  )}
                  <div className="text-base text-slate-900 pt-2 border-t border-slate-200">
                    Grand Total: ৳{printDocument.data.grandTotalBdt?.toLocaleString()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-slate-50 rounded-xl space-y-1">
                  <div className="font-bold text-slate-900">Dealer: {printDocument.data.dealer.name}</div>
                  <div className="text-slate-600">Code: {printDocument.data.dealer.dealerCode} • Phone: {printDocument.data.dealer.phone}</div>
                  <div className="text-slate-600">Address: {printDocument.data.dealer.businessAddress || printDocument.data.dealer.areaCity}</div>
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono">
                  <div className="p-2 bg-slate-100 rounded">
                    Total Purchases: ৳{printDocument.data.summary?.totalPurchasesBdt?.toLocaleString()}
                  </div>
                  <div className="p-2 bg-slate-100 rounded text-emerald-700">
                    Total Paid: ৳{printDocument.data.summary?.totalPaidBdt?.toLocaleString()}
                  </div>
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded text-rose-700 font-bold">
                    Net Outstanding Due: ৳{printDocument.data.summary?.outstandingDueBdt?.toLocaleString()}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-8 border-t border-slate-200 flex items-center justify-between">
              <div className="text-[11px] text-slate-400">
                Printed via ZAVORA Express Internal Admin System
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPrintDocument(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50 text-xs"
                >
                  Close
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900 text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Document</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDealerManagementView;
