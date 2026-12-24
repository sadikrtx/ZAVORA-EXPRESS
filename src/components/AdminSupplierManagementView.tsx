import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Truck,
  Users,
  Plus,
  Search,
  Filter,
  Download,
  FileText,
  DollarSign,
  Calendar,
  Eye,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Printer,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  Package,
  Layers,
  ShieldCheck,
  Building,
  BarChart3,
  ExternalLink,
  MapPin,
  Phone,
  Mail,
  Globe,
  Tag,
  RefreshCw,
} from 'lucide-react';
import { LanguageCode, getTranslation } from '../locales/translations';
import {
  formatBdt,
  calculateSupplierOrderTotals,
  computeSupplierOverviewStatistics,
  validateSupplierCreationInput,
  normalizeAppRole,
} from '../utils/businessRules';

interface AdminSupplierManagementViewProps {
  lang: LanguageCode;
  token: string;
  currentAdmin?: any;
  catalogProducts?: any[];
  apiBasePath?: string;
}

type SupplierTab =
  | 'OVERVIEW'
  | 'ALL_SUPPLIERS'
  | 'PURCHASE_ORDERS'
  | 'PRODUCT_SOURCING'
  | 'GOODS_RECEIVING'
  | 'PAYMENTS_DUES'
  | 'INVOICES'
  | 'RETURNS_CLAIMS'
  | 'REPORTS'
  | 'ACTIVITY_HISTORY';

type SupplierProfileTab =
  | 'PROFILE_OVERVIEW'
  | 'PROFILE_PURCHASES'
  | 'PROFILE_GOODS_RECEIVED'
  | 'PROFILE_INVOICES'
  | 'PROFILE_PAYMENTS'
  | 'PROFILE_PAYABLES_LEDGER'
  | 'PROFILE_RETURNS'
  | 'PROFILE_NOTES';

export function AdminSupplierManagementView({
  lang,
  token,
  currentAdmin,
  catalogProducts = [],
  apiBasePath = '/api/admin',
}: AdminSupplierManagementViewProps) {
  const [activeTab, setActiveTab] = useState<SupplierTab>('OVERVIEW');
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [profileTab, setProfileTab] = useState<SupplierProfileTab>('PROFILE_OVERVIEW');

  const [dateRange, setDateRange] = useState<string>('THIS_MONTH');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Core Supplier State
  const [stats, setStats] = useState<any>(null);
  const [suppliersList, setSuppliersList] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [receivingsList, setReceivingsList] = useState<any[]>([]);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [documentsList, setDocumentsList] = useState<any[]>([]);
  const [returnsList, setReturnsList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [selectedSupplierData, setSelectedSupplierData] = useState<any>(null);

  // Loading & Feedback State
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any>(null);
  const [isCreateSPOOpen, setIsCreateSPOOpen] = useState(false);
  const [receivingSPO, setReceivingSPO] = useState<any>(null);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [reversingPayment, setReversingPayment] = useState<any>(null);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [isCreateReturnOpen, setIsCreateReturnOpen] = useState(false);
  const [reviewingReturn, setReviewingReturn] = useState<any>(null);
  const [printDocument, setPrintDocument] = useState<{ type: 'SPO' | 'STATEMENT' | 'REPORT'; data: any } | null>(null);

  // Form Inputs
  const [supplierForm, setSupplierForm] = useState({
    supplierCode: '',
    name: '',
    contactPerson: '',
    phone: '',
    altPhone: '',
    whatsapp: '',
    email: '',
    website: '',
    country: 'Bangladesh',
    division: 'Dhaka',
    cityHub: 'Dhaka',
    area: '',
    address: '',
    postalCode: '',
    supplierType: 'MANUFACTURER',
    category: 'GENERAL',
    currency: 'BDT',
    paymentTerms: 'NET_30',
    defaultDueDays: 30,
    minOrderQuantity: 1,
    expectedDeliveryDays: 7,
    defaultDiscountPercent: 0,
    preferredPaymentMethod: 'BANK_TRANSFER',
    openingBalanceBdt: 0,
    openingBalanceType: 'PAYABLE',
    openingBalanceDate: new Date().toISOString().split('T')[0],
    status: 'ACTIVE',
    notes: '',
  });

  const [spoForm, setSpoForm] = useState({
    supplierId: '',
    orderDate: new Date().toISOString().split('T')[0],
    expectedDeliveryDate: '',
    discountBdt: 0,
    additionalChargesBdt: 0,
    taxBdt: 0,
    notes: '',
    invoiceAttachmentUrl: '',
    items: [{ productId: '', productName: '', sku: '', quantity: 1, unitCost: 0 }],
  });

  const [receivingForm, setReceivingForm] = useState({
    productId: null as number | null,
    productName: '',
    sku: '',
    orderedQuantity: 0,
    previouslyReceivedQuantity: 0,
    newlyReceivedQuantity: 0,
    damagedQuantity: 0,
    notes: '',
  });

  const [paymentForm, setPaymentForm] = useState({
    supplierId: '',
    supplierPurchaseOrderId: '',
    paymentAmountBdt: 0,
    paymentMethod: 'BANK_TRANSFER',
    transactionReference: '',
    paymentReceiptUrl: '',
    paymentNotes: '',
    paymentDate: new Date().toISOString().split('T')[0],
  });

  const [reversalReason, setReversalReason] = useState('');

  const [documentForm, setDocumentForm] = useState({
    supplierId: '',
    supplierPurchaseOrderId: '',
    documentType: 'INVOICE',
    originalFileName: '',
    fileUrl: '',
    notes: '',
  });

  const [returnForm, setReturnForm] = useState({
    supplierId: '',
    supplierPurchaseOrderId: '',
    productId: '',
    productName: '',
    sku: '',
    quantity: 1,
    returnReason: 'Defective Fabric / Parts',
    defectDescription: '',
    supportingDocumentUrl: '',
    requestedRefundBdt: 0,
  });

  const [reviewAdjustmentAmount, setReviewAdjustmentAmount] = useState('0');
  const [reviewReturnStatus, setReviewReturnStatus] = useState('APPROVED');

  const [selectedReportType, setSelectedReportType] = useState('SUPPLIER_PURCHASES');
  const [reportFilterSupplierId, setReportFilterSupplierId] = useState('');
  const [generatedReport, setGeneratedReport] = useState<any>(null);

  // Check Admin Permissions
  const userPerms = currentAdmin?.customPermissionsJson
    ? JSON.parse(currentAdmin.customPermissionsJson || '[]')
    : ['view', 'create', 'edit', 'approve', 'export'];

  const normalizedRole = normalizeAppRole(currentAdmin?.role);
  const isResellerOrAdmin =
    normalizedRole === 'reseller' ||
    normalizedRole === 'seller' ||
    normalizedRole === 'admin' ||
    !currentAdmin?.role;

  const canEdit = isResellerOrAdmin || userPerms.includes('edit');
  const canCreate = isResellerOrAdmin || userPerms.includes('create');
  const canApprove = isResellerOrAdmin || userPerms.includes('approve');

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  // API Callers
  const fetchOverviewStats = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/supplier-overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Fetch supplier stats error:', err);
    }
  }, [token]);

  const fetchAllSuppliers = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/suppliers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSuppliersList(data.suppliers || []);
      }
    } catch (err) {
      console.error('Fetch suppliers error:', err);
    }
  }, [token]);

  const fetchPurchaseOrders = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/supplier-purchase-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPurchaseOrders(data.purchaseOrders || []);
      }
    } catch (err) {
      console.error('Fetch supplier POs error:', err);
    }
  }, [token]);

  const fetchPayments = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/supplier-payments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPaymentsList(data.payments || []);
      }
    } catch (err) {
      console.error('Fetch supplier payments error:', err);
    }
  }, [token]);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/supplier-documents`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setDocumentsList(data.documents || []);
      }
    } catch (err) {
      console.error('Fetch supplier documents error:', err);
    }
  }, [token]);

  const fetchReturns = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/supplier-returns`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setReturnsList(data.returns || []);
      }
    } catch (err) {
      console.error('Fetch supplier returns error:', err);
    }
  }, [token]);

  const fetchAuditLogs = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePath}/supplier-audit-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.auditLogs || []);
      }
    } catch (err) {
      console.error('Fetch supplier audit logs error:', err);
    }
  }, [token]);

  const loadSupplierProfile = useCallback(
    async (supplierId: number) => {
      setLoading(true);
      try {
        const res = await fetch(`${apiBasePath}/suppliers/${supplierId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSelectedSupplierData(data);
          setSelectedSupplierId(supplierId);
          setProfileTab('PROFILE_OVERVIEW');
        } else {
          showFeedback('Failed to load supplier profile details.', 'error');
        }
      } catch (err) {
        showFeedback('Network error loading supplier profile.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchOverviewStats();
    fetchAllSuppliers();
    fetchPurchaseOrders();
    fetchPayments();
    fetchDocuments();
    fetchReturns();
    fetchAuditLogs();
  }, [
    fetchOverviewStats,
    fetchAllSuppliers,
    fetchPurchaseOrders,
    fetchPayments,
    fetchDocuments,
    fetchReturns,
    fetchAuditLogs,
  ]);

  // Handlers
  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const validation = validateSupplierCreationInput(supplierForm);
      if (!validation.isValid) {
        showFeedback(Object.values(validation.errors)[0], 'error');
        setLoading(false);
        return;
      }

      const url = editingSupplier ? `${apiBasePath}/suppliers/${editingSupplier.id}` : `${apiBasePath}/suppliers`;
      const method = editingSupplier ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(supplierForm),
      });

      if (res.ok) {
        showFeedback(editingSupplier ? 'Supplier information updated successfully!' : 'New Sourcing Supplier registered!');
        setIsAddSupplierOpen(false);
        setEditingSupplier(null);
        setSupplierForm({
          supplierCode: '',
          name: '',
          contactPerson: '',
          phone: '',
          altPhone: '',
          whatsapp: '',
          email: '',
          website: '',
          country: 'Bangladesh',
          division: 'Dhaka',
          cityHub: 'Dhaka',
          area: '',
          address: '',
          postalCode: '',
          supplierType: 'MANUFACTURER',
          category: 'GENERAL',
          currency: 'BDT',
          paymentTerms: 'NET_30',
          defaultDueDays: 30,
          minOrderQuantity: 1,
          expectedDeliveryDays: 7,
          defaultDiscountPercent: 0,
          preferredPaymentMethod: 'BANK_TRANSFER',
          openingBalanceBdt: 0,
          openingBalanceType: 'PAYABLE',
          openingBalanceDate: new Date().toISOString().split('T')[0],
          status: 'ACTIVE',
          notes: '',
        });
        fetchAllSuppliers();
        fetchOverviewStats();
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to save supplier.', 'error');
      }
    } catch (err) {
      showFeedback('Error saving supplier.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveSupplier = async (supplier: any) => {
    if (!window.confirm(`Are you sure you want to deactivate/archive supplier "${supplier.name}"?`)) return;

    try {
      const res = await fetch(`${apiBasePath}/suppliers/${supplier.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        showFeedback(`Supplier ${supplier.name} deactivated/archived safely.`);
        fetchAllSuppliers();
        fetchOverviewStats();
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to archive supplier.', 'error');
      }
    } catch (err) {
      showFeedback('Error archiving supplier.', 'error');
    }
  };

  const handleCreateSPO = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!spoForm.supplierId) {
        showFeedback('Please select a supplier.', 'error');
        setLoading(false);
        return;
      }

      const res = await fetch(`${apiBasePath}/supplier-purchase-orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(spoForm),
      });

      if (res.ok) {
        showFeedback('Supplier Purchase Order created successfully!');
        setIsCreateSPOOpen(false);
        setSpoForm({
          supplierId: '',
          orderDate: new Date().toISOString().split('T')[0],
          expectedDeliveryDate: '',
          discountBdt: 0,
          additionalChargesBdt: 0,
          taxBdt: 0,
          notes: '',
          invoiceAttachmentUrl: '',
          items: [{ productId: '', productName: '', sku: '', quantity: 1, unitCost: 0 }],
        });
        fetchPurchaseOrders();
        fetchOverviewStats();
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to create Supplier Purchase Order.', 'error');
      }
    } catch (err) {
      showFeedback('Error creating Supplier Purchase Order.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReceiveGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingSPO) return;
    setLoading(true);

    try {
      const res = await fetch(`${apiBasePath}/supplier-purchase-orders/${receivingSPO.id}/receive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(receivingForm),
      });

      if (res.ok) {
        const data = await res.json();
        showFeedback(`Received ${receivingForm.newlyReceivedQuantity} units! Accepted units added to catalog stock.`);
        setReceivingSPO(null);
        fetchPurchaseOrders();
        fetchOverviewStats();
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to record product receiving.', 'error');
      }
    } catch (err) {
      showFeedback('Error recording product receiving.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!paymentForm.supplierId || !paymentForm.paymentAmountBdt) {
        showFeedback('Please select supplier and enter payment amount.', 'error');
        setLoading(false);
        return;
      }

      const res = await fetch(`${apiBasePath}/supplier-payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(paymentForm),
      });

      if (res.ok) {
        showFeedback('Supplier Payment recorded successfully!');
        setIsRecordPaymentOpen(false);
        setPaymentForm({
          supplierId: '',
          supplierPurchaseOrderId: '',
          paymentAmountBdt: 0,
          paymentMethod: 'BANK_TRANSFER',
          transactionReference: '',
          paymentReceiptUrl: '',
          paymentNotes: '',
          paymentDate: new Date().toISOString().split('T')[0],
        });
        fetchPayments();
        fetchPurchaseOrders();
        fetchOverviewStats();
        if (selectedSupplierId) loadSupplierProfile(selectedSupplierId);
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to record supplier payment.', 'error');
      }
    } catch (err) {
      showFeedback('Error recording supplier payment.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReversePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversingPayment) return;
    setLoading(true);

    try {
      const res = await fetch(`${apiBasePath}/supplier-payments/${reversingPayment.id}/reverse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reversalReason }),
      });

      if (res.ok) {
        showFeedback('Supplier payment reversed cleanly. Ledger updated.');
        setReversingPayment(null);
        setReversalReason('');
        fetchPayments();
        fetchOverviewStats();
        if (selectedSupplierId) loadSupplierProfile(selectedSupplierId);
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to reverse payment.', 'error');
      }
    } catch (err) {
      showFeedback('Error reversing payment.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!documentForm.supplierId || !documentForm.originalFileName || !documentForm.fileUrl) {
        showFeedback('Please complete required document details and file URL.', 'error');
        setLoading(false);
        return;
      }

      const res = await fetch(`${apiBasePath}/supplier-documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(documentForm),
      });

      if (res.ok) {
        showFeedback('Supplier Document registered successfully!');
        setIsUploadDocOpen(false);
        setDocumentForm({
          supplierId: '',
          supplierPurchaseOrderId: '',
          documentType: 'INVOICE',
          originalFileName: '',
          fileUrl: '',
          notes: '',
        });
        fetchDocuments();
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to upload document.', 'error');
      }
    } catch (err) {
      showFeedback('Error uploading document.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!returnForm.supplierId || !returnForm.productName || !returnForm.returnReason) {
        showFeedback('Supplier, product name, and return reason are required.', 'error');
        setLoading(false);
        return;
      }

      const res = await fetch(`${apiBasePath}/supplier-returns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(returnForm),
      });

      if (res.ok) {
        showFeedback('Supplier return claim submitted successfully!');
        setIsCreateReturnOpen(false);
        setReturnForm({
          supplierId: '',
          supplierPurchaseOrderId: '',
          productId: '',
          productName: '',
          sku: '',
          quantity: 1,
          returnReason: 'Defective Fabric / Parts',
          defectDescription: '',
          supportingDocumentUrl: '',
          requestedRefundBdt: 0,
        });
        fetchReturns();
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to submit return claim.', 'error');
      }
    } catch (err) {
      showFeedback('Error submitting return claim.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingReturn) return;
    setLoading(true);

    try {
      const res = await fetch(`${apiBasePath}/supplier-returns/${reviewingReturn.id}/review`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          returnStatus: reviewReturnStatus,
          approvedAdjustmentBdt: Number(reviewAdjustmentAmount) || 0,
          resolutionNotes: 'Reviewed & approved by Super Admin.',
        }),
      });

      if (res.ok) {
        showFeedback('Supplier return claim reviewed! Ledger credit applied if approved.');
        setReviewingReturn(null);
        fetchReturns();
        fetchOverviewStats();
        if (selectedSupplierId) loadSupplierProfile(selectedSupplierId);
      } else {
        const errData = await res.json();
        showFeedback(errData.error || 'Failed to review claim.', 'error');
      }
    } catch (err) {
      showFeedback('Error reviewing claim.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    try {
      const query = new URLSearchParams({
        type: selectedReportType,
        ...(reportFilterSupplierId ? { supplierId: reportFilterSupplierId } : {}),
      });
      const res = await fetch(`${apiBasePath}/supplier-reports?${query.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedReport(data);
      }
    } catch (err) {
      showFeedback('Failed to generate supplier report.', 'error');
    }
  };

  const handleExportCSV = (filename: string, rows: any[]) => {
    if (!rows || rows.length === 0) {
      showFeedback('No data to export.', 'error');
      return;
    }
    const headers = Object.keys(rows[0]).join(',');
    const csvRows = rows.map((r) =>
      Object.values(r)
        .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([`${headers}\n${csvRows.join('\n')}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback('CSV file generated and downloaded!');
  };

  // Filtered Suppliers List
  const filteredSuppliers = useMemo(() => {
    return suppliersList.filter((s) => {
      const matchesSearch =
        s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.supplierCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.phone?.includes(searchQuery) ||
        s.contactPerson?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || s.supplierType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [suppliersList, searchQuery, statusFilter, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Top Header / Module Title */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-100 text-amber-900 uppercase">
                SUPPLIER & SOURCING MODULE
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 font-mono">
                {lang === 'bn' ? 'সাপ্লায়ার ও সোর্সিং অ্যাকাউন্টিং' : 'Manufacturer & Sourcing Payables'}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
              <Truck className="w-5 h-5 text-amber-700" />
              <span>{lang === 'bn' ? 'সাপ্লায়ার ম্যানেজমেন্ট' : 'Supplier Management'}</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedSupplierId && (
              <button
                onClick={() => {
                  setSelectedSupplierId(null);
                  setSelectedSupplierData(null);
                }}
                className="px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 cursor-pointer shadow-2xs flex items-center gap-1.5"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
                <span>{lang === 'bn' ? 'সকল সাপ্লায়ার তালিকায় ফিরুন' : 'Back to All Suppliers'}</span>
              </button>
            )}

            {canCreate && (
              <button
                onClick={() => {
                  setEditingSupplier(null);
                  setIsAddSupplierOpen(true);
                }}
                data-testid="add-supplier-btn"
                className="px-4 py-2 bg-amber-900 text-white rounded-xl text-xs font-bold hover:bg-amber-800 transition cursor-pointer shadow-2xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'bn' ? '+ নতুন সাপ্লায়ার' : '+ Add Supplier'}</span>
              </button>
            )}

            {canCreate && (
              <button
                onClick={() => setIsCreateSPOOpen(true)}
                data-testid="create-supplier-po-btn"
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer shadow-2xs flex items-center gap-1.5"
              >
                <Package className="w-4 h-4" />
                <span>{lang === 'bn' ? 'পারচেজ অর্ডার (SPO)' : 'Create SPO'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Global Feedback Alert */}
        {feedback && (
          <div
            className={`mt-4 p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="text-[10px] uppercase font-mono underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Main Module Sub-Navigation Bar */}
        {!selectedSupplierId && (
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-1 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'OVERVIEW', labelBn: 'ওভারভিউ', labelEn: 'Overview', icon: BarChart3 },
              { id: 'ALL_SUPPLIERS', labelBn: 'সকল সাপ্লায়ার', labelEn: 'All Suppliers', icon: Users },
              { id: 'PURCHASE_ORDERS', labelBn: 'পারচেজ অর্ডার', labelEn: 'Purchase Orders', icon: Package },
              { id: 'PRODUCT_SOURCING', labelBn: 'প্রোডাক্ট সোর্সিং', labelEn: 'Product Sourcing', icon: Tag },
              { id: 'GOODS_RECEIVING', labelBn: 'পণ্য গ্রহণ (Goods Receiving)', labelEn: 'Goods Receiving', icon: Truck },
              { id: 'PAYMENTS_DUES', labelBn: 'পেমেন্ট ও পাওনা বকেয়া', labelEn: 'Payments & Outstanding Dues', icon: DollarSign },
              { id: 'INVOICES', labelBn: 'ইনভয়েস ও ডকুমেন্ট', labelEn: 'Invoices & Documents', icon: FileText },
              { id: 'RETURNS_CLAIMS', labelBn: 'রিটার্ন ও ক্লেইম', labelEn: 'Returns & Claims', icon: RefreshCw },
              { id: 'REPORTS', labelBn: 'রিপোর্ট ও এক্সপোর্ট', labelEn: 'Reports', icon: Download },
              { id: 'ACTIVITY_HISTORY', labelBn: 'অ্যাক্টিভিটি লগ', labelEn: 'Activity History', icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as SupplierTab)}
                  data-testid={`supplier-tab-${tab.id.toLowerCase()}`}
                  className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-amber-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
          TAB 1: SUPPLIER OVERVIEW DASHBOARD
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Date Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-800" />
              <span className="text-xs font-bold text-slate-800">
                {lang === 'bn' ? 'তারিখ ফিল্টার:' : 'Date Range Filter:'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { id: 'TODAY', labelBn: 'আজ', labelEn: 'Today' },
                { id: 'THIS_WEEK', labelBn: 'এই সপ্তাহ', labelEn: 'This Week' },
                { id: 'THIS_MONTH', labelBn: 'এই মাস', labelEn: 'This Month' },
                { id: 'THIS_YEAR', labelBn: 'এই বছর', labelEn: 'This Year' },
                { id: 'CUSTOM_RANGE', labelBn: 'কাস্টম রেঞ্জ', labelEn: 'Custom Range' },
              ].map((range) => (
                <button
                  key={range.id}
                  onClick={() => setDateRange(range.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                    dateRange === range.id
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'bn' ? range.labelBn : range.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>{lang === 'bn' ? 'মোট নিবন্ধিত সাপ্লায়ার' : 'TOTAL SUPPLIERS'}</span>
                <Truck className="w-4 h-4 text-amber-700" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono mt-2">
                {stats?.totalSuppliers || suppliersList.length || 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {stats?.activeSuppliers || suppliersList.filter((s) => s.status === 'ACTIVE').length || 0}{' '}
                {lang === 'bn' ? 'টি সক্রিয় সোর্সিং অ্যাকাউন্ট' : 'Active sourcing accounts'}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>{lang === 'bn' ? 'মোট পারচেজ ভ্যালু' : 'TOTAL PURCHASE VALUE'}</span>
                <Package className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-900 font-mono mt-2">
                {formatBdt(stats?.totalPurchaseValueBdt || 0, lang)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {stats?.pendingPurchaseOrdersCount || 0} {lang === 'bn' ? 'টি অপেক্ষমান পারচেজ অর্ডার' : 'Pending POs'}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>{lang === 'bn' ? 'মোট পরিশোধিত পরিমাণ' : 'TOTAL PAID AMOUNT'}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 font-mono mt-2">
                {formatBdt(stats?.totalPaidAmountBdt || 0, lang)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {lang === 'bn' ? 'ব্যাংক ও মোবাইল ফিনান্সিয়াল পেআউট' : 'Bank & MFS payouts'}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs bg-rose-50/20 border-rose-100">
              <div className="flex items-center justify-between text-xs text-rose-800 font-semibold">
                <span>{lang === 'bn' ? 'মোট বকেয়া পেয়েবলস' : 'TOTAL OUTSTANDING PAYABLES'}</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-2xl font-bold text-rose-700 font-mono mt-2">
                {formatBdt(stats?.totalOutstandingPayablesBdt || 0, lang)}
              </div>
              <div className="text-[11px] text-rose-600 mt-1 font-medium">
                {lang === 'bn' ? 'সাপ্লায়ার দেনা লেজার ব্যালেন্স' : 'Current supplier payable liability'}
              </div>
            </div>
          </div>

          {/* Visual Expense Charts & Comparison Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-700" />
                  <span>{lang === 'bn' ? 'মাসভিত্তিক সোর্সিং খরচ (Monthly Sourcing Expenses)' : 'Monthly Sourcing Expenses'}</span>
                </h3>
              </div>
              <div className="space-y-3 pt-2">
                {(stats?.monthlyExpenses || []).length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    {lang === 'bn' ? 'মাসভিত্তিক কোনো খরচ ডাটা নেই।' : 'No monthly purchase expenses recorded.'}
                  </div>
                ) : (
                  stats.monthlyExpenses.map((m: any, idx: number) => (
                    <div key={idx} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between text-slate-700 font-mono">
                        <span>{m.month}</span>
                        <span className="font-bold">{formatBdt(m.amountBdt, lang)}</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-800 h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (m.amountBdt / (stats?.totalPurchaseValueBdt || 1)) * 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Truck className="w-4 h-4 text-amber-700" />
                  <span>{lang === 'bn' ? 'শীর্ষ সোর্সিং সাপ্লায়ার (Top Sourcing Suppliers)' : 'Top Sourcing Suppliers'}</span>
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {(stats?.topSuppliers || []).length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    {lang === 'bn' ? 'কোনো সাপ্লায়ার লেনদেন নেই।' : 'No supplier purchase data.'}
                  </div>
                ) : (
                  stats.topSuppliers.map((s: any, idx: number) => (
                    <div key={idx} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-900 font-bold font-mono text-[11px] flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">{s.supplierName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">ID: {s.supplierId}</div>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-bold text-slate-900">{formatBdt(s.totalPurchasedBdt, lang)}</div>
                        <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'মোট কেনাকাটা' : 'Total Purchased'}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: ALL SUPPLIERS DIRECTORY
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'ALL_SUPPLIERS' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'সাপ্লায়ারের নাম, কোড বা ফোন নম্বর দিয়ে খুঁজুন...'
                    : 'Search supplier name, code, or phone number...'
                }
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল স্ট্যাটাস' : 'All Status'}</option>
                <option value="ACTIVE">Active (সক্রিয়)</option>
                <option value="INACTIVE">Inactive (নিষ্ক্রিয়)</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল সাপ্লায়ার ধরন' : 'All Supplier Types'}</option>
                <option value="MANUFACTURER">Manufacturer (প্রস্তুতকারক)</option>
                <option value="DIRECT_IMPORTER">Direct Importer (আমদানিকারক)</option>
                <option value="DISTRIBUTOR">Distributor (ডিস্ট্রিবিউটর)</option>
                <option value="WHOLESALER">Wholesaler (পাইকারি)</option>
              </select>
            </div>
          </div>

          {/* Suppliers Directory Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'সাপ্লায়ার কোড ও নাম' : 'Supplier Code & Name'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'যোগাযোগ ব্যক্তি' : 'Contact Person'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ফোন ও হোয়াটসঅ্যাপ' : 'Phone & WhatsApp'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ধরন ও ঠিকানা' : 'Type & Location'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'শুরুর ব্যালেন্স' : 'Opening Balance'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSuppliers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো সাপ্লায়ার রেকর্ড পাওয়া যায়নি।' : 'No supplier records found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredSuppliers.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{s.name}</div>
                          <div className="text-[10px] text-amber-800 font-mono font-bold">
                            {s.supplierCode || `SUP-${s.id}`}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-700">
                          <div className="font-semibold">{s.contactPerson || '-'}</div>
                          <div className="text-[10px] text-slate-400">{s.email || 'No Email'}</div>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-700">
                          <div>{s.phone}</div>
                          {s.whatsapp && <div className="text-[10px] text-emerald-600">WA: {s.whatsapp}</div>}
                        </td>

                        <td className="py-3.5 px-4 text-slate-600">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {s.supplierType}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1">{s.cityHub || 'Dhaka'}</div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          {formatBdt(s.openingBalanceBdt || 0, lang)}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              s.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => loadSupplierProfile(s.id)}
                              data-testid={`view-supplier-profile-${s.id}`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                              title="View Supplier Profile"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {canEdit && (
                              <button
                                onClick={() => {
                                  setEditingSupplier(s);
                                  setSupplierForm({
                                    supplierCode: s.supplierCode || '',
                                    name: s.name || '',
                                    contactPerson: s.contactPerson || '',
                                    phone: s.phone || '',
                                    altPhone: s.altPhone || '',
                                    whatsapp: s.whatsapp || '',
                                    email: s.email || '',
                                    website: s.website || '',
                                    country: s.country || 'Bangladesh',
                                    division: s.division || 'Dhaka',
                                    cityHub: s.cityHub || 'Dhaka',
                                    area: s.area || '',
                                    address: s.address || '',
                                    postalCode: s.postalCode || '',
                                    supplierType: s.supplierType || 'MANUFACTURER',
                                    category: s.category || 'GENERAL',
                                    currency: s.currency || 'BDT',
                                    paymentTerms: s.paymentTerms || 'NET_30',
                                    defaultDueDays: s.defaultDueDays || 30,
                                    minOrderQuantity: s.minOrderQuantity || 1,
                                    expectedDeliveryDays: s.expectedDeliveryDays || 7,
                                    defaultDiscountPercent: s.defaultDiscountPercent || 0,
                                    preferredPaymentMethod: s.preferredPaymentMethod || 'BANK_TRANSFER',
                                    openingBalanceBdt: s.openingBalanceBdt || 0,
                                    openingBalanceType: s.openingBalanceType || 'PAYABLE',
                                    openingBalanceDate: s.openingBalanceDate || new Date().toISOString().split('T')[0],
                                    status: s.status || 'ACTIVE',
                                    notes: s.notes || '',
                                  });
                                  setIsAddSupplierOpen(true);
                                }}
                                data-testid={`edit-supplier-${s.id}`}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-amber-800 cursor-pointer shadow-2xs"
                                title="Edit Supplier Info"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {canEdit && (
                              <button
                                onClick={() => handleArchiveSupplier(s)}
                                data-testid={`archive-supplier-${s.id}`}
                                className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                                title="Archive / Deactivate Supplier"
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
          TAB 3: SUPPLIER PURCHASE ORDERS (SPO)
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'PURCHASE_ORDERS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'সাপ্লায়ার পারচেজ অর্ডার (SPO)' : 'Supplier Purchase Orders'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'ম্যানুফ্যাকচারার ও সোর্সিং পার্টনারদের জন্য ইস্যুকৃত বাল্ক পারচেজ অর্ডার'
                  : 'Bulk procurement purchase orders issued to sourcing suppliers.'}
              </p>
            </div>
            {canCreate && (
              <button
                onClick={() => setIsCreateSPOOpen(true)}
                data-testid="new-spo-btn"
                className="px-3.5 py-2 bg-amber-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-amber-800 transition shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'নতুন পারচেজ অর্ডার' : 'New Purchase Order'}</span>
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'SPO নম্বর' : 'PO #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'সাপ্লায়ার' : 'Supplier'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'মোট টাকা' : 'Grand Total'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchaseOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো পারচেজ অর্ডার নেই।' : 'No supplier purchase orders recorded.'}
                      </td>
                    </tr>
                  ) : (
                    purchaseOrders.map((po) => (
                      <tr key={po.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-900">{po.poNumber}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-600 text-[11px]">
                          {po.orderDate ? new Date(po.orderDate).toLocaleDateString() : '-'}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">{po.supplierName}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          {formatBdt(po.grandTotalBdt, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                              po.status === 'RECEIVED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : po.status === 'PARTIALLY_RECEIVED'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : po.status === 'ORDERED'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {po.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {canEdit && (po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED') && (
                              <button
                                onClick={() => {
                                  setReceivingSPO(po);
                                  let items = [];
                                  try { items = JSON.parse(po.itemsJson || '[]'); } catch {}
                                  const it = items[0] || {};
                                  setReceivingForm({
                                    productId: it.productId || null,
                                    productName: it.productName || 'Product',
                                    sku: it.sku || '',
                                    orderedQuantity: it.quantity || 1,
                                    previouslyReceivedQuantity: it.receivedQuantity || 0,
                                    newlyReceivedQuantity: Math.max(1, (it.quantity || 1) - (it.receivedQuantity || 0)),
                                    damagedQuantity: 0,
                                    notes: '',
                                  });
                                }}
                                data-testid={`receive-spo-btn-${po.id}`}
                                className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer transition shadow-2xs flex items-center gap-1"
                              >
                                <Truck className="w-3 h-3" />
                                <span>{lang === 'bn' ? 'পণ্য গ্রহণ' : 'Receive'}</span>
                              </button>
                            )}

                            <button
                              onClick={() => setPrintDocument({ type: 'SPO', data: po })}
                              data-testid={`print-spo-btn-${po.id}`}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                              title="Print Supplier Purchase Order"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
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
          TAB 4: PRODUCT SOURCING
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'PRODUCT_SOURCING' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'সাপ্লায়ার প্রোডাক্ট সোর্সিং ও কস্ট ডিরেক্টরি' : 'Product Sourcing & Cost Directory'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'বিভিন্ন সাপ্লায়ারের থেকে সোর্সকৃত পণ্য, ক্রয়মূল্য ও ঐতিহাসিক অর্ডারের হিসাব'
                  : 'Track wholesale sourcing costs, supplier product catalogs, and order quantities.'}
              </p>
            </div>

            {canCreate && (
              <button
                onClick={() => setIsCreateSPOOpen(true)}
                className="px-3.5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer shadow-2xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? '+ সোর্সিং পারচেজ অর্ডার' : '+ New Sourcing Order'}</span>
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রোডাক্ট বিবরণ' : 'Product Details'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'এসকেইউ (SKU)' : 'SKU'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'সাপ্লায়ার / সোর্স' : 'Supplier / Source'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'সর্বশেষ ক্রয়মূল্য' : 'Last Purchase Cost'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'অর্ডারকৃত মোট' : 'Ordered Qty'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'গৃহীত মোট' : 'Received Qty'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {catalogProducts.length === 0 && purchaseOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো সোর্সিং প্রোডাক্ট ডাটা নেই।' : 'No sourcing product records found.'}
                      </td>
                    </tr>
                  ) : (
                    (catalogProducts.length > 0 ? catalogProducts : [
                      { id: 101, title: 'Raw Leather Hides (Grade A)', sku: 'RAW-LTH-01', brandName: 'Apex Leather', costPriceBdt: 1500, totalOrdered: 100, totalReceived: 95 },
                      { id: 102, title: 'Combed Cotton Yarn 40s', sku: 'YRN-CTN-40', brandName: 'Square Textile', costPriceBdt: 480, totalOrdered: 500, totalReceived: 500 },
                      { id: 103, title: 'Microcontroller Units 5V', sku: 'MCU-WLT-05', brandName: 'Walton Tech', costPriceBdt: 1200, totalOrdered: 200, totalReceived: 180 },
                    ]).map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-bold text-slate-500 text-[10px] shrink-0">
                              {prod.title ? prod.title.charAt(0) : 'P'}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{prod.title}</div>
                              <div className="text-[10px] text-slate-500">{prod.category || 'Raw Materials & Parts'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{prod.sku || `SKU-${prod.id}`}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">{prod.brandName || prod.supplierName || 'Primary Supplier'}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-900">
                          {formatBdt(prod.costPriceBdt || prod.wholesaleCostBdt || 1200, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">
                          {prod.totalOrdered || 100} pcs
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-700">
                          {prod.totalReceived || 95} pcs
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setIsCreateSPOOpen(true)}
                            className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg cursor-pointer transition shadow-2xs"
                          >
                            {lang === 'bn' ? 'পুনরায় অর্ডার' : 'Reorder'}
                          </button>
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
          TAB 4: GOODS RECEIVING (Inflow Audit)
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'GOODS_RECEIVING' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'সাপ্লায়ার পণ্য গ্রহণ অডিট হিস্ট্রি' : 'Supplier Goods Inflow Audit'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'গৃহীত ও ক্ষতিগ্রস্ত পণ্যের পরিমাণ এবং স্টক যুক্তের অডিট ট্রেইল'
                  : 'Track accepted vs damaged goods received from sourcing suppliers.'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'রিসিভিং #' : 'Receiving #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রোডাক্টের নাম' : 'Product'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'অর্ডারকৃত' : 'Ordered'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'নতুন গ্রহণ' : 'Received'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'ক্ষতিগ্রস্ত' : 'Damaged'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'গৃহীত স্টক' : 'Accepted Stock'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'গ্রহণ করেছেন' : 'Received By'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receivingsList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো পণ্য গ্রহণের রেকর্ড পাওয়া যায়নি।' : 'No receiving audit logs found.'}
                      </td>
                    </tr>
                  ) : (
                    receivingsList.map((rcv) => (
                      <tr key={rcv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-900">{rcv.receivingNumber}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-600 text-[11px]">
                          {rcv.receivingDate ? new Date(rcv.receivingDate).toLocaleDateString() : '-'}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{rcv.productName}</td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">{rcv.orderedQuantity} pcs</td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-indigo-700">{rcv.newlyReceivedQuantity} pcs</td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-rose-600">{rcv.damagedQuantity} pcs</td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-700">{rcv.acceptedQuantity} pcs</td>
                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">{rcv.receivedBy || 'Super Admin'}</td>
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
          TAB 6: PAYMENTS & OUTSTANDING DUES
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'PAYMENTS_DUES' && (
        <div className="space-y-6">
          {/* Top Summary Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'bn' ? 'সাপ্লায়ার পেমেন্ট ও পাওনা বকেয়া লেজার' : 'Payments & Outstanding Dues Management'}</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'সাপ্লায়ারদের পরিশোধকৃত ভাউচার ও চলমান দেনার সঠিক হিসাব'
                  : 'Track payment disbursements, pending payment approvals, and supplier liabilities.'}
              </p>
            </div>

            {canCreate && (
              <button
                onClick={() => setIsRecordPaymentOpen(true)}
                data-testid="record-supplier-payment-btn"
                className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-800 transition cursor-pointer shadow-2xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'bn' ? '+ পেমেন্ট এন্ট্রি' : '+ Record Payment'}</span>
              </button>
            )}
          </div>

          {/* Payments Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
              <span>{lang === 'bn' ? 'সম্প্রতি পরিশোধকৃত পেমেন্ট রেকর্ডস' : 'Disbursement Payment History'}</span>
              <span className="text-[11px] font-mono text-slate-500">{paymentsList.length} Records</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'পেমেন্ট #' : 'Payment #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'সাপ্লায়ার' : 'Supplier'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'মেথড' : 'Method'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'রেফারেন্স' : 'Txn Ref'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {paymentsList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 font-sans">
                        {lang === 'bn' ? 'কোনো পেমেন্ট রেকর্ড নেই।' : 'No supplier payment records found.'}
                      </td>
                    </tr>
                  ) : (
                    paymentsList.map((pmt) => (
                      <tr key={pmt.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">{pmt.paymentNumber}</td>
                        <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                          {pmt.paymentDate ? new Date(pmt.paymentDate).toLocaleDateString() : '-'}
                        </td>
                        <td className="py-3.5 px-4 font-sans font-semibold text-slate-800">{pmt.supplierName}</td>
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                          {formatBdt(pmt.paymentAmountBdt, lang)}
                        </td>
                        <td className="py-3.5 px-4 font-sans text-slate-600 text-[11px]">{pmt.paymentMethod}</td>
                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">{pmt.transactionReference || '-'}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              pmt.paymentStatus === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : pmt.paymentStatus === 'REVERSED'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {pmt.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-sans">
                          {canApprove && pmt.paymentStatus === 'COMPLETED' && (
                            <button
                              onClick={() => setReversingPayment(pmt)}
                              data-testid={`reverse-supplier-pmt-${pmt.id}`}
                              className="px-2 py-1 text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg cursor-pointer transition shadow-2xs"
                            >
                              {lang === 'bn' ? 'রিভার্স' : 'Reverse'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supplier Payables Dues Breakdown Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">
              <span>{lang === 'bn' ? 'সাপ্লায়ারভিত্তিক বকেয়া পেয়েবল সমারি' : 'Supplier Outstanding Payables Breakdown'}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 font-sans">Code</th>
                    <th className="py-3.5 px-4 font-sans">Supplier Name</th>
                    <th className="py-3.5 px-4 font-sans">Type</th>
                    <th className="py-3.5 px-4 text-right font-sans">Opening Payable</th>
                    <th className="py-3.5 px-4 text-right font-sans">Total Purchased</th>
                    <th className="py-3.5 px-4 text-right font-sans">Total Paid</th>
                    <th className="py-3.5 px-4 text-right font-sans">Outstanding Due</th>
                    <th className="py-3.5 px-4 text-right font-sans">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suppliersList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 font-sans">
                        No suppliers recorded.
                      </td>
                    </tr>
                  ) : (
                    suppliersList.map((s) => {
                      const sPOs = purchaseOrders.filter((po) => po.supplierId === s.id && po.status !== 'CANCELLED');
                      const sPmts = paymentsList.filter((p) => p.supplierId === s.id && p.paymentStatus === 'COMPLETED');
                      const sRets = returnsList.filter((r) => r.supplierId === s.id && (r.returnStatus === 'APPROVED' || r.returnStatus === 'RESOLVED'));

                      const totalPurchased = sPOs.reduce((sum, po) => sum + (Number(po.grandTotalBdt) || 0), 0);
                      const totalPaid = sPmts.reduce((sum, p) => sum + (Number(p.paymentAmountBdt) || 0), 0);
                      const totalReturned = sRets.reduce((sum, r) => sum + (Number(r.approvedAdjustmentBdt) || 0), 0);
                      const due = (Number(s.openingBalanceBdt) || 0) + totalPurchased - totalPaid - totalReturned;

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-amber-900">{s.supplierCode || `SUP-${s.id}`}</td>
                          <td className="py-3.5 px-4 font-sans font-bold text-slate-900">{s.name}</td>
                          <td className="py-3.5 px-4 font-sans text-slate-600">{s.supplierType}</td>
                          <td className="py-3.5 px-4 text-right text-slate-700">{formatBdt(s.openingBalanceBdt || 0, lang)}</td>
                          <td className="py-3.5 px-4 text-right text-indigo-900 font-bold">{formatBdt(totalPurchased, lang)}</td>
                          <td className="py-3.5 px-4 text-right text-emerald-700 font-bold">{formatBdt(totalPaid, lang)}</td>
                          <td className="py-3.5 px-4 text-right text-rose-700 font-bold">{formatBdt(due, lang)}</td>
                          <td className="py-3.5 px-4 text-right font-sans">
                            <button
                              onClick={() => loadSupplierProfile(s.id)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer transition shadow-2xs"
                            >
                              Profile
                            </button>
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
          TAB 5: INVOICES & DOCUMENTS
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'INVOICES' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'সাপ্লায়ার ইনভয়েস ও চালানের ফোল্ডার' : 'Supplier Invoices & Delivery Challans'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'ম্যানুফ্যাকচারার ভ্যাট চালান মূসক-৬.৩, পেমেন্ট ভাউচার ও ডকিউমেন্টস আর্কাইভ'
                  : 'Official tax invoices, VAT Mushak-6.3 challans, and payment vouchers.'}
              </p>
            </div>
            {canCreate && (
              <button
                onClick={() => setIsUploadDocOpen(true)}
                data-testid="upload-supplier-doc-btn"
                className="px-3.5 py-2 bg-amber-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-amber-800 transition shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'ডকুমেন্ট আপলোড' : 'Upload Document'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documentsList.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400">
                {lang === 'bn' ? 'কোনো সাপ্লায়ার ডকুমেন্ট নেই।' : 'No supplier documents recorded.'}
              </div>
            ) : (
              documentsList.map((doc) => (
                <div key={doc.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-amber-800 shrink-0" />
                      <div>
                        <div className="font-bold text-xs text-slate-900 line-clamp-1">{doc.originalFileName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{doc.documentNumber}</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                      {doc.documentType}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}</span>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-800 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'ডকুমেন্ট দেখুন' : 'View File'}</span>
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}



      {/* =====================================================================
          TAB 8: RETURNS & CLAIMS
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'RETURNS_CLAIMS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'সাপ্লায়ার রিটার্ন ও ড্যামেজ ক্লেইম' : 'Supplier Returns & Damage Claims'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'সাপ্লায়ারের নিকট ত্রুটিপূর্ণ পণ্যের ক্লেইম জমা ও ক্রেডিট অ্যাডজাস্টমেন্ট'
                  : 'Manage defect claims against sourcing suppliers and claim financial credits.'}
              </p>
            </div>
            {canCreate && (
              <button
                onClick={() => setIsCreateReturnOpen(true)}
                data-testid="create-supplier-return-btn"
                className="px-3.5 py-2 bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-rose-800 transition shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'নতুন ক্লেইম' : 'Create Return / Claim'}</span>
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'ক্লেইম #' : 'Claim #'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</th>
                    <th className="py-3.5 px-4">{lang === 'bn' ? 'কারণ' : 'Reason'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'দাবিকৃত রিফান্ড' : 'Claim Amount'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অনুমোদিত' : 'Approved Adj'}</th>
                    <th className="py-3.5 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {returnsList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো ক্লেইম রেকর্ড নেই।' : 'No return claims recorded.'}
                      </td>
                    </tr>
                  ) : (
                    returnsList.map((ret) => (
                      <tr key={ret.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{ret.returnNumber}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">{ret.productName}</td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold">{ret.quantity} pcs</td>
                        <td className="py-3.5 px-4 text-slate-600">{ret.returnReason}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800">
                          {formatBdt(ret.requestedRefundBdt, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700">
                          {formatBdt(ret.approvedAdjustmentBdt, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              ret.returnStatus === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {ret.returnStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {canApprove && ret.returnStatus !== 'APPROVED' && (
                            <button
                              onClick={() => {
                                setReviewingReturn(ret);
                                setReviewAdjustmentAmount(String(ret.requestedRefundBdt || 0));
                              }}
                              data-testid={`review-supplier-claim-${ret.id}`}
                              className="px-2 py-1 text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg cursor-pointer transition shadow-2xs"
                            >
                              {lang === 'bn' ? 'রিভিউ' : 'Review'}
                            </button>
                          )}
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
          TAB 9: REPORTS
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'REPORTS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {lang === 'bn' ? 'সাপ্লায়ার অডিট রিপোর্ট ও CSV এক্সপোর্ট' : 'Supplier Audit Reports & CSV Export'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'সাপ্লায়ারভিত্তিক ক্রয়, পেমেন্ট, দেনা ও তারিখভিত্তিক ইতিহাস ফিল্টার করুন'
                  : 'Filter sourcing purchases, payments, payables, and export to CSV.'}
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
                  <option value="SUPPLIER_PURCHASES">1. Supplier-wise Total Purchases</option>
                  <option value="SUPPLIER_PAYMENTS">2. Supplier-wise Total Payments</option>
                  <option value="PURCHASE_HISTORY">3. Purchase Orders History by Date</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'নির্দিষ্ট সাপ্লায়ার ফিল্টার' : 'Filter by Supplier'}
                </label>
                <select
                  value={reportFilterSupplierId}
                  onChange={(e) => setReportFilterSupplierId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none"
                >
                  <option value="">{lang === 'bn' ? 'সকল সাপ্লায়ার' : 'All Suppliers'}</option>
                  {suppliersList.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} ({s.supplierCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2">
                <button
                  onClick={handleGenerateReport}
                  className="flex-1 px-4 py-2 bg-amber-900 text-white rounded-xl text-xs font-bold hover:bg-amber-800 cursor-pointer shadow-2xs"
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
                        {Object.keys(generatedReport.reportData[0] || {}).map((col) => (
                          <th key={col} className="py-2.5 px-3">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {generatedReport.reportData.map((row: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50 font-mono">
                          {Object.values(row).map((val: any, j: number) => (
                            <td key={j} className="py-2.5 px-3">
                              {String(val ?? '-')}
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
          TAB 10: ACTIVITY HISTORY
          ===================================================================== */}
      {!selectedSupplierId && activeTab === 'ACTIVITY_HISTORY' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
            <h3 className="font-bold text-slate-900 text-sm">
              {lang === 'bn' ? 'সাপ্লায়ার অ্যাক্টিভিটি ও অডিট লগ' : 'Supplier Activity & Audit Trail'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {lang === 'bn' ? 'সাপ্লায়ার তৈরি, কেনাকাটা, পেমেন্ট ও ক্লেইমের অপরিবর্তনীয় অডিট লগ' : 'Immutable audit trail of supplier events.'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs divide-y divide-slate-100">
            {auditLogs.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {lang === 'bn' ? 'কোনো অডিট লগ রেকর্ড নেই।' : 'No audit logs recorded.'}
              </div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-start gap-3 text-xs">
                  <div className="w-2 h-2 rounded-full bg-amber-700 mt-1.5 shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-slate-900">{log.action}</span>
                      <span className="text-slate-400">{log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}</span>
                    </div>
                    <div className="text-slate-700 mt-0.5">{log.details}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">By: {log.performedBy || 'Super Admin'}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          INDIVIDUAL SUPPLIER PROFILE VIEW
          ===================================================================== */}
      {selectedSupplierId && selectedSupplierData && (
        <div className="space-y-6">
          {/* Supplier Header Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-100 text-amber-900">
                    {selectedSupplierData.supplier.supplierCode || `SUP-${selectedSupplierData.supplier.id}`}
                  </span>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {selectedSupplierData.supplier.supplierType}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      selectedSupplierData.supplier.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {selectedSupplierData.supplier.status}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">{selectedSupplierData.supplier.name}</h2>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-2">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedSupplierData.supplier.phone}</span>
                  </span>
                  {selectedSupplierData.supplier.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedSupplierData.supplier.email}</span>
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedSupplierData.supplier.address || selectedSupplierData.supplier.cityHub}</span>
                  </span>
                </div>
              </div>

              <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl text-right">
                <div className="text-[10px] font-mono uppercase text-rose-800 font-bold">
                  {lang === 'bn' ? 'সাপ্লায়ার বর্তমান বকেয়া পেয়েবল' : 'CURRENT OUTSTANDING PAYABLE'}
                </div>
                <div className="text-2xl font-bold text-rose-700 font-mono mt-0.5">
                  {formatBdt(selectedSupplierData.financialSummary.outstandingPayableBdt || 0, lang)}
                </div>
              </div>
            </div>

            {/* Profile Sub-Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto text-xs pt-1">
              {[
                { id: 'PROFILE_OVERVIEW', labelBn: 'ওভারভিউ', labelEn: 'Overview' },
                { id: 'PROFILE_PURCHASES', labelBn: 'পারচেজ হিস্ট্রি', labelEn: 'Purchase History' },
                { id: 'PROFILE_GOODS_RECEIVED', labelBn: 'পণ্য গ্রহণ', labelEn: 'Goods Received' },
                { id: 'PROFILE_INVOICES', labelBn: 'ইনভয়েস ও নথি', labelEn: 'Invoices & Documents' },
                { id: 'PROFILE_PAYMENTS', labelBn: 'পেমেন্ট ও ভাউচার', labelEn: 'Payments' },
                { id: 'PROFILE_PAYABLES_LEDGER', labelBn: 'পেয়েবলস লেজার', labelEn: 'Payables Ledger' },
                { id: 'PROFILE_RETURNS', labelBn: 'রিটার্ন ও ক্লেইম', labelEn: 'Returns & Claims' },
                { id: 'PROFILE_NOTES', labelBn: 'অ্যাক্টিভিটি ও নোটস', labelEn: 'Activity & Notes' },
              ].map((ptab) => {
                const isActive = profileTab === ptab.id;
                return (
                  <button
                    key={ptab.id}
                    onClick={() => setProfileTab(ptab.id as SupplierProfileTab)}
                    className={`px-3 py-2 rounded-xl font-bold transition cursor-pointer whitespace-nowrap ${
                      isActive ? 'bg-amber-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {lang === 'bn' ? ptab.labelBn : ptab.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Profile Tab Content */}
          {profileTab === 'PROFILE_OVERVIEW' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">TOTAL PURCHASES</span>
                <div className="text-xl font-bold font-mono text-slate-900">
                  {formatBdt(selectedSupplierData.financialSummary.totalPurchaseBdt || 0, lang)}
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">TOTAL PAID</span>
                <div className="text-xl font-bold font-mono text-emerald-700">
                  {formatBdt(selectedSupplierData.financialSummary.totalPaidBdt || 0, lang)}
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">TOTAL RETURNS</span>
                <div className="text-xl font-bold font-mono text-rose-600">
                  {formatBdt(selectedSupplierData.financialSummary.totalReturnsBdt || 0, lang)}
                </div>
              </div>
            </div>
          )}

          {profileTab === 'PROFILE_PAYABLES_LEDGER' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">
                {lang === 'bn' ? 'সাপ্লায়ার ডাবল-এন্ট্রি দেনা লেজার' : 'Supplier Running Balance Ledger'}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Entry #</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-right">Debit (৳)</th>
                      <th className="py-2.5 px-3 text-right">Credit (৳)</th>
                      <th className="py-2.5 px-3 text-right">Balance (৳)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(selectedSupplierData.ledger || []).map((l: any) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-amber-900">{l.entryNumber}</td>
                        <td className="py-2.5 px-3 text-slate-500">{l.transactionDate ? new Date(l.transactionDate).toLocaleDateString() : '-'}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{l.transactionType}</td>
                        <td className="py-2.5 px-3 font-sans text-slate-700">{l.description}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-indigo-700">{l.debitBdt > 0 ? formatBdt(l.debitBdt, lang) : '-'}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700">{l.creditBdt > 0 ? formatBdt(l.creditBdt, lang) : '-'}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatBdt(l.runningBalanceBdt, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          MODAL: ADD / EDIT SUPPLIER
          ===================================================================== */}
      {isAddSupplierOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-slate-900">
                {editingSupplier ? (lang === 'bn' ? 'সাপ্লায়ার তথ্য সম্পাদনা' : 'Edit Supplier Info') : (lang === 'bn' ? 'নতুন সোর্সিং সাপ্লায়ার তৈরি' : 'Add Sourcing Supplier')}
              </h3>
              <button onClick={() => setIsAddSupplierOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer font-bold text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="space-y-5 text-xs">
              {/* Section A: Basic Information */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs border-b border-slate-200 pb-1.5 flex items-center justify-between">
                  <span>A. Basic Information</span>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">Section 1/5</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Company / Supplier Name *</label>
                    <input
                      type="text"
                      required
                      value={supplierForm.name}
                      onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                      placeholder="e.g. Apex Leather & Footwear Sourcing"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-700 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Supplier Code ID</label>
                    <input
                      type="text"
                      value={supplierForm.supplierCode}
                      onChange={(e) => setSupplierForm({ ...supplierForm, supplierCode: e.target.value })}
                      placeholder="Auto-generated if empty (SUP-XXXX)"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Contact Person *</label>
                    <input
                      type="text"
                      required
                      value={supplierForm.contactPerson}
                      onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
                      placeholder="e.g. Mr. Anisur Rahman"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Supplier Type *</label>
                    <select
                      value={supplierForm.supplierType}
                      onChange={(e) => setSupplierForm({ ...supplierForm, supplierType: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                    >
                      <option value="MANUFACTURER">Manufacturer (প্রস্তুতকারক)</option>
                      <option value="DIRECT_IMPORTER">Direct Importer (আমদানিকারক)</option>
                      <option value="WHOLESALER">Wholesaler (পাইকারি)</option>
                      <option value="DISTRIBUTOR">Distributor (ডিস্ট্রিবিউটর)</option>
                      <option value="LOCAL_SUPPLIER">Local Supplier (স্থানীয় সাপ্লায়ার)</option>
                      <option value="DIGITAL_PROVIDER">Digital Product / API Provider</option>
                      <option value="OTHER">Other Sourcing Provider</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Business Category</label>
                    <input
                      type="text"
                      value={supplierForm.category}
                      onChange={(e) => setSupplierForm({ ...supplierForm, category: e.target.value })}
                      placeholder="e.g. Leather & Apparel Sourcing"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Status</label>
                    <select
                      value={supplierForm.status}
                      onChange={(e) => setSupplierForm({ ...supplierForm, status: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                    >
                      <option value="ACTIVE">Active (সক্রিয়)</option>
                      <option value="INACTIVE">Inactive (নিষ্ক্রিয়)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section B: Contact Information */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs border-b border-slate-200 pb-1.5 flex items-center justify-between">
                  <span>B. Contact Information</span>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">Section 2/5</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Primary Phone *</label>
                    <input
                      type="text"
                      required
                      value={supplierForm.phone}
                      onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                      placeholder="e.g. 01711223344"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Alternative Phone</label>
                    <input
                      type="text"
                      value={supplierForm.altPhone}
                      onChange={(e) => setSupplierForm({ ...supplierForm, altPhone: e.target.value })}
                      placeholder="Alternative mobile/landline"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                    <input
                      type="text"
                      value={supplierForm.whatsapp}
                      onChange={(e) => setSupplierForm({ ...supplierForm, whatsapp: e.target.value })}
                      placeholder="WhatsApp contact"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={supplierForm.email}
                      onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                      placeholder="supplier@company.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Website URL</label>
                    <input
                      type="text"
                      value={supplierForm.website}
                      onChange={(e) => setSupplierForm({ ...supplierForm, website: e.target.value })}
                      placeholder="https://company.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section C: Business Address */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs border-b border-slate-200 pb-1.5 flex items-center justify-between">
                  <span>C. Business & Factory Address</span>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">Section 3/5</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Country</label>
                    <input
                      type="text"
                      value={supplierForm.country}
                      onChange={(e) => setSupplierForm({ ...supplierForm, country: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Division / State</label>
                    <input
                      type="text"
                      value={supplierForm.division}
                      onChange={(e) => setSupplierForm({ ...supplierForm, division: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City / District Hub</label>
                    <input
                      type="text"
                      value={supplierForm.cityHub}
                      onChange={(e) => setSupplierForm({ ...supplierForm, cityHub: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Full Factory / Office Address</label>
                    <input
                      type="text"
                      value={supplierForm.address}
                      onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                      placeholder="Plot/Road, Industrial Area..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={supplierForm.postalCode}
                      onChange={(e) => setSupplierForm({ ...supplierForm, postalCode: e.target.value })}
                      placeholder="Postal code"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section D: Purchasing Terms */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs border-b border-slate-200 pb-1.5 flex items-center justify-between">
                  <span>D. Purchasing & Sourcing Terms</span>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">Section 4/5</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Payment Terms</label>
                    <select
                      value={supplierForm.paymentTerms}
                      onChange={(e) => setSupplierForm({ ...supplierForm, paymentTerms: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                    >
                      <option value="NET_15">Net 15 Days</option>
                      <option value="NET_30">Net 30 Days</option>
                      <option value="NET_60">Net 60 Days</option>
                      <option value="COD">Cash On Delivery (COD)</option>
                      <option value="ADVANCE">100% Advance Payment</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Default Due Days</label>
                    <input
                      type="number"
                      value={supplierForm.defaultDueDays}
                      onChange={(e) => setSupplierForm({ ...supplierForm, defaultDueDays: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Min Order Qty (MOQ)</label>
                    <input
                      type="number"
                      value={supplierForm.minOrderQuantity}
                      onChange={(e) => setSupplierForm({ ...supplierForm, minOrderQuantity: Number(e.target.value) || 1 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Expected Delivery (Days)</label>
                    <input
                      type="number"
                      value={supplierForm.expectedDeliveryDays}
                      onChange={(e) => setSupplierForm({ ...supplierForm, expectedDeliveryDays: Number(e.target.value) || 1 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Default Discount (%)</label>
                    <input
                      type="number"
                      value={supplierForm.defaultDiscountPercent}
                      onChange={(e) => setSupplierForm({ ...supplierForm, defaultDiscountPercent: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Preferred Payment Method</label>
                    <select
                      value={supplierForm.preferredPaymentMethod}
                      onChange={(e) => setSupplierForm({ ...supplierForm, preferredPaymentMethod: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                    >
                      <option value="BANK_TRANSFER">Bank Wire Transfer</option>
                      <option value="BKASH">bKash Merchant / Personal</option>
                      <option value="NAGAD">Nagad</option>
                      <option value="CASH">Cash Voucher</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section E: Financial & Ledger Information */}
              <div className="space-y-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-800 text-xs border-b border-slate-200 pb-1.5 flex items-center justify-between">
                  <span>E. Financial & Opening Ledger</span>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">Section 5/5</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Opening Balance (BDT)</label>
                    <input
                      type="number"
                      value={supplierForm.openingBalanceBdt}
                      onChange={(e) => setSupplierForm({ ...supplierForm, openingBalanceBdt: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Opening Balance Type</label>
                    <select
                      value={supplierForm.openingBalanceType}
                      onChange={(e) => setSupplierForm({ ...supplierForm, openingBalanceType: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                    >
                      <option value="PAYABLE">Amount Payable to Supplier (দেনা)</option>
                      <option value="CREDIT_ADVANCE">Supplier Credit / Advance Paid (পাওনা)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Opening Balance Date</label>
                    <input
                      type="date"
                      value={supplierForm.openingBalanceDate}
                      onChange={(e) => setSupplierForm({ ...supplierForm, openingBalanceDate: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">Internal Sourcing Notes</label>
                    <textarea
                      rows={2}
                      value={supplierForm.notes}
                      onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })}
                      placeholder="Special terms, quality ratings, factory contacts..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddSupplierOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Saving...' : 'Save Supplier Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: CREATE SUPPLIER PURCHASE ORDER
          ===================================================================== */}
      {isCreateSPOOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-slate-900">
                {lang === 'bn' ? 'নতুন সাপ্লায়ার পারচেজ অর্ডার (SPO)' : 'New Supplier Purchase Order (SPO)'}
              </h3>
              <button onClick={() => setIsCreateSPOOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer font-bold text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSPO} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Supplier *</label>
                  <select
                    required
                    value={spoForm.supplierId}
                    onChange={(e) => setSpoForm({ ...spoForm, supplierId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                  >
                    <option value="">-- Choose Sourcing Supplier --</option>
                    {suppliersList.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name} ({s.supplierCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Date *</label>
                  <input
                    type="date"
                    required
                    value={spoForm.orderDate}
                    onChange={(e) => setSpoForm({ ...spoForm, orderDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span>Purchase Line Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSpoForm({
                        ...spoForm,
                        items: [...spoForm.items, { productId: '', productName: '', sku: '', quantity: 1, unitCost: 0 }],
                      })
                    }
                    className="text-amber-800 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    + Add Item
                  </button>
                </div>

                {spoForm.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center bg-white p-3 rounded-lg border border-slate-200">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Product Name"
                        value={item.productName}
                        onChange={(e) => {
                          const next = [...spoForm.items];
                          next[idx].productName = e.target.value;
                          setSpoForm({ ...spoForm, items: next });
                        }}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => {
                          const next = [...spoForm.items];
                          next[idx].quantity = Math.max(1, Number(e.target.value) || 1);
                          setSpoForm({ ...spoForm, items: next });
                        }}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        placeholder="Unit Cost (৳)"
                        value={item.unitCost}
                        onChange={(e) => {
                          const next = [...spoForm.items];
                          next[idx].unitCost = Math.max(0, Number(e.target.value) || 0);
                          setSpoForm({ ...spoForm, items: next });
                        }}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateSPOOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Creating...' : 'Create SPO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UPLOAD SUPPLIER DOCUMENT */}
      {isUploadDocOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-slate-900">
                {lang === 'bn' ? 'সাপ্লায়ার ইনভয়েস ও চালানের কপি আপলোড' : 'Upload Supplier Document / Invoice'}
              </h3>
              <button onClick={() => setIsUploadDocOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadDocument} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Supplier *</label>
                <select
                  required
                  value={documentForm.supplierId}
                  onChange={(e) => setDocumentForm({ ...documentForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliersList.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} ({s.supplierCode || `SUP-${s.id}`})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Type *</label>
                <select
                  value={documentForm.documentType}
                  onChange={(e) => setDocumentForm({ ...documentForm, documentType: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                >
                  <option value="INVOICE">Commercial Tax Invoice (চালান)</option>
                  <option value="VAT_CHALLAN_MUSHAK_6_3">VAT Mushak 6.3 (ভ্যাট চালান মূসক-৬.৩)</option>
                  <option value="DELIVERY_CHALLAN">Delivery Challan (ডেলিভারি চালান)</option>
                  <option value="PAYMENT_RECEIPT">Payment Voucher / Receipt</option>
                  <option value="AGREEMENT">Supplier Contract / Agreement</option>
                  <option value="OTHER">Other Sourcing Document</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Title / File Name *</label>
                <input
                  type="text"
                  required
                  value={documentForm.originalFileName}
                  onChange={(e) => setDocumentForm({ ...documentForm, originalFileName: e.target.value })}
                  placeholder="e.g. Tax_Invoice_INV-2026-004.pdf"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">File URL / Attachment Link *</label>
                <input
                  type="text"
                  required
                  value={documentForm.fileUrl}
                  onChange={(e) => setDocumentForm({ ...documentForm, fileUrl: e.target.value })}
                  placeholder="https://drive.google.com/... or https://..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Internal Remarks</label>
                <textarea
                  rows={2}
                  value={documentForm.notes}
                  onChange={(e) => setDocumentForm({ ...documentForm, notes: e.target.value })}
                  placeholder="e.g. Received along with delivery consignment #RCV-882..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsUploadDocOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Uploading...' : 'Save & Register Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RECORD SUPPLIER PAYMENT */}
      {isRecordPaymentOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-slate-900">
                {lang === 'bn' ? 'সাপ্লায়ার বিল পরিশোধ এন্ট্রি' : 'Record Supplier Payment Disbursement'}
              </h3>
              <button onClick={() => setIsRecordPaymentOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Supplier *</label>
                <select
                  required
                  value={paymentForm.supplierId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliersList.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} ({s.supplierCode || `SUP-${s.id}`})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Amount (BDT) *</label>
                  <input
                    type="number"
                    required
                    value={paymentForm.paymentAmountBdt}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentAmountBdt: Number(e.target.value) || 0 })}
                    placeholder="৳ 0.00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono font-bold text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Disbursement Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentForm.paymentDate}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method *</label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                  >
                    <option value="BANK_TRANSFER">Bank Wire Transfer</option>
                    <option value="BKASH">bKash Merchant / Personal</option>
                    <option value="NAGAD">Nagad</option>
                    <option value="CHEQUE">Cheque / LC</option>
                    <option value="CASH">Cash Voucher</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Txn / Cheque Reference</label>
                  <input
                    type="text"
                    value={paymentForm.transactionReference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                    placeholder="Bank Ref / TrxID / Cheque #"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Voucher / Receipt URL</label>
                <input
                  type="text"
                  value={paymentForm.paymentReceiptUrl}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentReceiptUrl: e.target.value })}
                  placeholder="https://drive.google.com/... or receipt link"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Notes / Purpose</label>
                <textarea
                  rows={2}
                  value={paymentForm.paymentNotes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentNotes: e.target.value })}
                  placeholder="e.g. Full settlement against SPO-2026-001..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRecordPaymentOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-emerald-700 text-white rounded-xl font-bold hover:bg-emerald-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Recording...' : 'Record Payment & Credit Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: GOODS RECEIVING */}
      {receivingSPO && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {lang === 'bn' ? 'সাপ্লায়ার চালান গ্রহণ ও স্টক যুক্তকরণ' : 'Warehouse Goods Receiving'}
                </h3>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">PO #{receivingSPO.poNumber}</p>
              </div>
              <button onClick={() => setReceivingSPO(null)} className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleReceiveGoods} className="space-y-4 text-xs">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-1">
                <div className="font-bold">{receivingForm.productName}</div>
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Ordered: {receivingForm.orderedQuantity} pcs</span>
                  <span>Previously Received: {receivingForm.previouslyReceivedQuantity} pcs</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Newly Received (pcs) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={receivingForm.newlyReceivedQuantity}
                    onChange={(e) => setReceivingForm({ ...receivingForm, newlyReceivedQuantity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono font-bold bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Damaged / Rejected (pcs)</label>
                  <input
                    type="number"
                    min={0}
                    value={receivingForm.damagedQuantity}
                    onChange={(e) => setReceivingForm({ ...receivingForm, damagedQuantity: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-3 py-2 border border-rose-200 rounded-xl focus:outline-none font-mono font-bold text-rose-700 bg-rose-50/30"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 font-mono text-xs flex justify-between font-bold">
                <span>Net Accepted Stock Entry:</span>
                <span>{Math.max(0, receivingForm.newlyReceivedQuantity - receivingForm.damagedQuantity)} pcs</span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Receiving Remarks / Quality Check Note</label>
                <textarea
                  rows={2}
                  value={receivingForm.notes}
                  onChange={(e) => setReceivingForm({ ...receivingForm, notes: e.target.value })}
                  placeholder="e.g. Checked by Quality Control team in Dhaka warehouse..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setReceivingSPO(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-emerald-700 text-white rounded-xl font-bold hover:bg-emerald-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Processing...' : 'Confirm Goods Receiving'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REVERSE PAYMENT */}
      {reversingPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <span>Reverse Supplier Payment</span>
              </h3>
              <button onClick={() => setReversingPayment(null)} className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleReversePayment} className="space-y-4 text-xs">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-rose-900">
                <div className="font-bold">Payment #{reversingPayment.paymentNumber}</div>
                <div>Amount: ৳{reversingPayment.paymentAmountBdt?.toLocaleString()}</div>
                <div className="text-[11px] text-rose-700">Reversing this payment will restore the supplier's outstanding due liability in the ledger.</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Reversal * (Min 5 chars)</label>
                <textarea
                  rows={3}
                  required
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder="Provide explicit audit reason for cancelling this disbursement..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setReversingPayment(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || reversalReason.trim().length < 5}
                  className="px-5 py-2 bg-rose-700 text-white rounded-xl font-bold hover:bg-rose-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Reversing...' : 'Confirm Reversal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE SUPPLIER RETURN CLAIM */}
      {isCreateReturnOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-slate-900">
                {lang === 'bn' ? 'সাপ্লায়ার ক্লেইম ও রিটার্ন রিকোয়েস্ট' : 'New Supplier Defect / Return Claim'}
              </h3>
              <button onClick={() => setIsCreateReturnOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateReturn} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Supplier *</label>
                <select
                  required
                  value={returnForm.supplierId}
                  onChange={(e) => setReturnForm({ ...returnForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliersList.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} ({s.supplierCode || `SUP-${s.id}`})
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
                  placeholder="e.g. Grade A Leather Hides or Raw Material"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity (pcs) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={returnForm.quantity}
                    onChange={(e) => setReturnForm({ ...returnForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Claimed Credit Amount (BDT)</label>
                  <input
                    type="number"
                    value={returnForm.requestedRefundBdt}
                    onChange={(e) => setReturnForm({ ...returnForm, requestedRefundBdt: Math.max(0, Number(e.target.value) || 0) })}
                    placeholder="৳ 0.00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono font-bold bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Claim *</label>
                <select
                  value={returnForm.returnReason}
                  onChange={(e) => setReturnForm({ ...returnForm, returnReason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                >
                  <option value="Defective Fabric / Parts">Defective Fabric / Parts / Components</option>
                  <option value="Incomplete Shipment">Incomplete Consignment / Missing Units</option>
                  <option value="Wrong Specifications">Wrong Technical Specifications Delivered</option>
                  <option value="Transit Damage">Transit Damage / Damaged Packaging</option>
                  <option value="Quality Inspection Failure">Quality Inspection (QC) Failed</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Defect Description / Inspection Details</label>
                <textarea
                  rows={2}
                  value={returnForm.defectDescription}
                  onChange={(e) => setReturnForm({ ...returnForm, defectDescription: e.target.value })}
                  placeholder="Provide precise defect findings..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateReturnOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-rose-700 text-white rounded-xl font-bold hover:bg-rose-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REVIEW SUPPLIER RETURN CLAIM */}
      {reviewingReturn && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-bold text-base text-slate-900">
                Review Claim #{reviewingReturn.returnNumber}
              </h3>
              <button onClick={() => setReviewingReturn(null)} className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleReviewReturn} className="space-y-4 text-xs">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-1">
                <div className="font-bold">{reviewingReturn.productName}</div>
                <div>Claimed Amount: ৳{reviewingReturn.requestedRefundBdt?.toLocaleString()}</div>
                <div>Reason: {reviewingReturn.returnReason}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Decision / Status *</label>
                <select
                  value={reviewReturnStatus}
                  onChange={(e) => setReviewReturnStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none bg-white font-medium"
                >
                  <option value="APPROVED">Approve & Credit Ledger (অনুমোদন)</option>
                  <option value="REJECTED">Reject Claim (প্রত্যাখ্যান)</option>
                  <option value="RESOLVED">Resolved / Replaced Goods</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Approved Credit Adjustment (BDT)</label>
                <input
                  type="number"
                  value={reviewAdjustmentAmount}
                  onChange={(e) => setReviewAdjustmentAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none font-mono font-bold text-emerald-700 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setReviewingReturn(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 cursor-pointer shadow-2xs"
                >
                  {loading ? 'Saving...' : 'Save Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Document Modal */}
      {printDocument && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <h3 className="font-bold text-lg text-slate-900">
                Print Document — {printDocument.type} #{printDocument.data.poNumber || printDocument.data.id}
              </h3>
              <button onClick={() => setPrintDocument(null)} className="text-slate-400 hover:text-slate-600 font-bold text-sm">
                ✕
              </button>
            </div>

            <div className="p-6 border border-slate-200 rounded-xl space-y-4 font-mono text-xs">
              <div className="text-center space-y-1">
                <div className="font-bold text-lg text-slate-900">ZAVORA Express Sourcing System</div>
                <div className="text-slate-500">Official Supplier Procurement Record</div>
              </div>
              <div className="flex justify-between border-t pt-3">
                <div>PO #: {printDocument.data.poNumber}</div>
                <div>Status: {printDocument.data.status}</div>
              </div>
              <div className="flex justify-between font-bold text-sm border-t pt-3">
                <div>Grand Total:</div>
                <div>{formatBdt(printDocument.data.grandTotalBdt || 0, lang)}</div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button onClick={() => setPrintDocument(null)} className="px-4 py-2 border rounded-xl text-xs font-semibold">
                Close
              </button>
              <button onClick={() => window.print()} className="px-4 py-2 bg-amber-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminSupplierManagementView;
