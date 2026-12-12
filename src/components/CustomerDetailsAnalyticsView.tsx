import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Shield,
  ShieldAlert,
  Star,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RotateCcw,
  DollarSign,
  TrendingUp,
  CreditCard,
  Truck,
  Package,
  FileText,
  Download,
  Edit3,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  Check,
  X,
  MessageCircle,
  Eye,
  AlertTriangle,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  CustomerProfileData,
  CustomerOrderRecord,
  CustomerInternalNote,
  parseOrderItems,
  computeCustomerSpendingBuckets,
  generateCustomerCsvReport,
} from '../utils/customerAnalytics';
import { LanguageCode, formatBdt, formatResellerWhatsAppUrl } from '../utils/businessRules';
import {
  RecoveryStatusType,
  UNIFIED_LOSS_DAMAGE_EVENT,
  addUnifiedDamageRecord,
  addUnifiedLostRecord,
  deleteUnifiedDamageRecord,
  deleteUnifiedLostRecord,
  getCustomerLossAndDamageData,
  updateUnifiedDamageRecovery,
  updateUnifiedLostRecovery,
} from '../utils/productCustomerLossDamageSync';

interface CustomerDetailsAnalyticsViewProps {
  customer: CustomerProfileData;
  lang: LanguageCode;
  storeName?: string;
  onBack: () => void;
  onUpdateCustomer?: (updated: CustomerProfileData) => void;
  onSelectOrder?: (order: CustomerOrderRecord) => void;
}

export const CustomerDetailsAnalyticsView: React.FC<CustomerDetailsAnalyticsViewProps> = ({
  customer: initialCustomer,
  lang,
  storeName = 'Store',
  onBack,
  onUpdateCustomer,
  onSelectOrder,
}) => {
  const [customer, setCustomer] = useState<CustomerProfileData>(initialCustomer);
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'landingPage'
    | 'orders'
    | 'products'
    | 'spending'
    | 'payments'
    | 'delivery'
    | 'returns'
    | 'lostDamage'
    | 'timeline'
    | 'notes'
  >('overview');

  // Spending analytics range
  const [spendingPeriod, setSpendingPeriod] = useState<'7D' | '30D' | '90D' | '12M' | 'ALL'>('30D');

  // Order filters
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');

  // Product sort
  const [productSortBy, setProductSortBy] = useState<'qty' | 'spend' | 'recent'>('qty');

  // Modals
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteCategory, setNewNoteCategory] = useState<CustomerInternalNote['category']>('GENERAL');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(customer.name);
  const [editPhone, setEditPhone] = useState(customer.phone);
  const [editAltPhone, setEditAltPhone] = useState(customer.altPhone || '');
  const [editEmail, setEditEmail] = useState(customer.email || '');
  const [editAddress, setEditAddress] = useState(customer.address);
  const [editCityZone, setEditCityZone] = useState(customer.cityZone || 'INSIDE_DHAKA');

  const [isRestrictModalOpen, setIsRestrictModalOpen] = useState(false);
  const [restrictionReason, setRestrictionReason] = useState('');

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportSections, setExportSections] = useState({
    profile: true,
    orders: true,
    products: true,
    payments: true,
    delivery: true,
    notes: true,
  });

  const [selectedTimelineOrder, setSelectedTimelineOrder] = useState<CustomerOrderRecord | null>(null);

  // Customer Lost & Damage Sync State
  const [custLossDamageTick, setCustLossDamageTick] = useState<number>(0);
  const [custIssueType, setCustIssueType] = useState<'LOST' | 'DAMAGE'>('LOST');
  const [custIssueOrderNum, setCustIssueOrderNum] = useState<string>(
    customer.orders[0]?.orderNumber || ''
  );
  const [custIssueDate, setCustIssueDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [custIssueCourier, setCustIssueCourier] = useState<string>('Steadfast Courier');
  const [custIssueNote, setCustIssueNote] = useState<string>('');
  const [custIssueRecoveryStatus, setCustIssueRecoveryStatus] =
    useState<RecoveryStatusType>('UNRECOVERED');
  const [custIssueNotice, setCustIssueNotice] = useState<string | null>(null);

  useEffect(() => {
    const onSync = () => setCustLossDamageTick((t) => t + 1);
    window.addEventListener(UNIFIED_LOSS_DAMAGE_EVENT, onSync);
    return () => window.removeEventListener(UNIFIED_LOSS_DAMAGE_EVENT, onSync);
  }, []);

  const customerLossDamage = useMemo(() => {
    return getCustomerLossAndDamageData({
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: customer.address,
      orders: customer.orders,
    });
  }, [customer.name, customer.phone, customer.address, customer.orders, custLossDamageTick]);

  const customerLossDamageMetrics = useMemo(() => {
    const lostOrdersCount = customerLossDamage.lostRecords.length;
    const damagedItemsCount = customerLossDamage.damageRecords.reduce(
      (acc, r) => acc + Number(r.quantity || 1),
      0
    );
    const totalLostBdt = customerLossDamage.lostRecords.reduce(
      (acc, r) => acc + Number(r.totalLostBdt || 0),
      0
    );
    const totalDamageBdt = customerLossDamage.damageRecords.reduce(
      (acc, r) => acc + Number(r.totalDamageBdt || 0),
      0
    );
    const totalRecoveredBdt =
      customerLossDamage.lostRecords.reduce((acc, r) => acc + Number(r.recoveredAmountBdt || 0), 0) +
      customerLossDamage.damageRecords.reduce((acc, r) => acc + Number(r.recoveredAmountBdt || 0), 0);
    return {
      lostOrdersCount,
      damagedItemsCount,
      totalIncidents: lostOrdersCount + customerLossDamage.damageRecords.length,
      totalLostBdt,
      totalDamageBdt,
      combinedLossDamageBdt: totalLostBdt + totalDamageBdt,
      totalRecoveredBdt,
    };
  }, [customerLossDamage]);

  const handleQuickReportCustomerOrderIssue = (
    ord: CustomerOrderRecord,
    issueMode: 'LOST' | 'DAMAGE',
    customNote?: string
  ) => {
    const items = parseOrderItems(ord.itemsSnapshotJson);
    const firstItem = items[0] || ({} as any);
    const prodTitle =
      firstItem.title || firstItem.name || (lang === 'bn' ? 'অর্ডারকৃত প্রোডাক্ট' : 'Ordered Product');
    const qty = Math.max(1, Number(firstItem.quantity) || 1);
    const totalAmt = Number(ord.totalAmountBdt || 1200);
    const unitPrice = Math.round(totalAmt / qty);

    if (issueMode === 'LOST') {
      addUnifiedLostRecord({
        productId: String(firstItem.productId || '1'),
        productTitle: prodTitle,
        sku: firstItem.sku || `SKU-${ord.orderNumber}`,
        variant: firstItem.variant || 'Standard',
        quantity: qty,
        unitPriceBdt: unitPrice,
        totalLostBdt: totalAmt,
        lostDate: custIssueDate || new Date().toISOString().slice(0, 10),
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerAddress: ord.shippingAddress || customer.address,
        courierName: custIssueCourier || 'Steadfast Courier',
        trackingId: `TRK-${ord.orderNumber}`,
        customerDidNotReceive: true,
        note:
          customNote ||
          (lang === 'bn'
            ? 'কাস্টমারের কাছে ডেলিভারি অর্ডার পাঠানোর পর প্রোডাক্টটি লস্ট হয়েছে—কাস্টমার প্রোডাক্টটি হাতে পাননি।'
            : 'Delivery order lost in transit — customer did not receive the product.'),
        recoveryStatus: custIssueRecoveryStatus,
        recoveredAmountBdt: custIssueRecoveryStatus === 'RECOVERED' ? totalAmt : 0,
        recoveryNote: '',
      });
      setCustIssueNotice(
        lang === 'bn'
          ? `অর্ডার #${ord.orderNumber} লস্ট (কাস্টমার হাতে পায়নি) হিসেবে রিপোর্ট করা হয়েছে!`
          : `Order #${ord.orderNumber} reported as Lost (Customer did not receive)!`
      );
    } else {
      addUnifiedDamageRecord({
        productId: String(firstItem.productId || '1'),
        productTitle: prodTitle,
        sku: firstItem.sku || `SKU-${ord.orderNumber}`,
        variant: firstItem.variant || 'Standard',
        quantity: qty,
        unitPriceBdt: unitPrice,
        totalDamageBdt: totalAmt,
        damageDate: custIssueDate || new Date().toISOString().slice(0, 10),
        damageCategory: 'Damaged on Customer Delivery',
        note:
          customNote ||
          (lang === 'bn'
            ? 'কাস্টমারের কাছে ডেলিভারির সময় প্রোডাক্টটি ড্যামেজ হয়েছে।'
            : 'Product arrived damaged during customer delivery.'),
        recoveryStatus: custIssueRecoveryStatus,
        recoveredAmountBdt: custIssueRecoveryStatus === 'RECOVERED' ? totalAmt : 0,
        recoveryNote: '',
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerAddress: ord.shippingAddress || customer.address,
        courierName: custIssueCourier || 'Steadfast Courier',
      });
      setCustIssueNotice(
        lang === 'bn'
          ? `অর্ডার #${ord.orderNumber} প্রোডাক্ট ড্যামেজ হিসেবে নোট করা হয়েছে!`
          : `Order #${ord.orderNumber} recorded as Product Damaged!`
      );
    }

    setCustLossDamageTick((t) => t + 1);
    setActiveTab('lostDamage');
    setTimeout(() => setCustIssueNotice(null), 4000);
  };

  // Spending buckets for trend chart
  const spendingBuckets = useMemo(() => {
    return computeCustomerSpendingBuckets(customer.orders, spendingPeriod);
  }, [customer.orders, spendingPeriod]);

  const maxBucketAmount = useMemo(() => {
    const max = Math.max(...spendingBuckets.map((b) => b.amountBdt), 1000);
    return max;
  }, [spendingBuckets]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return customer.orders.filter((o) => {
      const matchSearch =
        !orderSearchQuery.trim() ||
        o.orderNumber.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
        (o.shippingAddress && o.shippingAddress.toLowerCase().includes(orderSearchQuery.toLowerCase()));
      const matchStatus =
        orderStatusFilter === 'ALL' || (o.orderStatus || '').toUpperCase() === orderStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [customer.orders, orderSearchQuery, orderStatusFilter]);

  // Sorted products
  const sortedProducts = useMemo(() => {
    const prods = [...customer.products];
    if (productSortBy === 'qty') {
      return prods.sort((a, b) => b.totalOrderedQty - a.totalOrderedQty);
    }
    if (productSortBy === 'spend') {
      return prods.sort((a, b) => b.netItemSpending - a.netItemSpending);
    }
    return prods.sort((a, b) => new Date(b.lastPurchaseDate).getTime() - new Date(a.lastPurchaseDate).getTime());
  }, [customer.products, productSortBy]);

  // Chronological activity timeline
  const activityTimeline = useMemo(() => {
    const events: Array<{
      id: string;
      date: string;
      type: 'REGISTERED' | 'ORDER_PLACED' | 'ORDER_DELIVERED' | 'ORDER_CANCELLED' | 'NOTE' | 'STATUS_CHANGE';
      title: string;
      description: string;
      actor: string;
      badgeColor: string;
    }> = [];

    // Registration event
    events.push({
      id: 'reg',
      date: customer.registeredDate,
      type: 'REGISTERED',
      title: lang === 'bn' ? 'কাস্টমার প্রোফাইল তৈরি হয়েছে' : 'Customer Account Created',
      description: `${customer.name} (${customer.phone})`,
      actor: lang === 'bn' ? 'সিস্টেম' : 'System',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    });

    // Orders events
    for (const ord of customer.orders) {
      events.push({
        id: `ord_${ord.id}`,
        date: ord.createdAt,
        type: 'ORDER_PLACED',
        title: lang === 'bn' ? `অর্ডার প্রদান: #${ord.orderNumber}` : `Order Placed: #${ord.orderNumber}`,
        description: `${formatBdt(ord.totalAmountBdt, lang)} • ${ord.paymentMethod} • ${ord.orderStatus}`,
        actor: customer.name,
        badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      });

      if (ord.orderStatus === 'DELIVERED') {
        events.push({
          id: `del_${ord.id}`,
          date: ord.updatedAt || ord.createdAt,
          type: 'ORDER_DELIVERED',
          title: lang === 'bn' ? `অর্ডার সফলভাবে ডেলিভারি হয়েছে: #${ord.orderNumber}` : `Order Delivered: #${ord.orderNumber}`,
          description: `${lang === 'bn' ? 'সম্পূর্ণ কেনাকাটা' : 'Completed delivery to'} ${ord.shippingAddress}`,
          actor: lang === 'bn' ? 'কুরিয়ার ও স্টোর' : 'Courier & Store',
          badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        });
      } else if (['CANCELLED', 'CANCELED', 'FAKE_ORDER'].includes(ord.orderStatus)) {
        events.push({
          id: `can_${ord.id}`,
          date: ord.updatedAt || ord.createdAt,
          type: 'ORDER_CANCELLED',
          title: lang === 'bn' ? `অর্ডার বাতিল: #${ord.orderNumber}` : `Order Cancelled: #${ord.orderNumber}`,
          description: `${lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}: ${ord.orderStatus}`,
          actor: lang === 'bn' ? 'অ্যাডমিন / কাস্টমার' : 'Admin / Customer',
          badgeColor: 'bg-red-50 text-red-700 border-red-200',
        });
      }
    }

    // Notes events
    for (const note of customer.notes) {
      events.push({
        id: `note_${note.id}`,
        date: note.createdAt,
        type: 'NOTE',
        title: lang === 'bn' ? `অভ্যন্তরীণ নোট যুক্ত করা হয়েছে (${note.category})` : `Internal Note Added (${note.category})`,
        description: note.note,
        actor: note.author,
        badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      });
    }

    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [customer, lang]);

  // Handlers
  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    const newNote: CustomerInternalNote = {
      id: `note_${Date.now()}`,
      category: newNoteCategory,
      note: newNoteText.trim(),
      author: 'Store Admin',
      createdAt: new Date().toISOString(),
    };

    const updated = {
      ...customer,
      notes: [newNote, ...customer.notes],
    };

    setCustomer(updated);
    if (onUpdateCustomer) onUpdateCustomer(updated);
    setNewNoteText('');
    setIsNoteModalOpen(false);
  };

  const handleDeleteNote = (noteId: string) => {
    const updated = {
      ...customer,
      notes: customer.notes.filter((n) => n.id !== noteId),
    };
    setCustomer(updated);
    if (onUpdateCustomer) onUpdateCustomer(updated);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...customer,
      name: editName.trim() || customer.name,
      phone: editPhone.trim() || customer.phone,
      altPhone: editAltPhone.trim() || undefined,
      email: editEmail.trim(),
      address: editAddress.trim() || customer.address,
      cityZone: editCityZone,
    };
    setCustomer(updated);
    if (onUpdateCustomer) onUpdateCustomer(updated);
    setIsEditModalOpen(false);
  };

  const handleToggleRestriction = () => {
    const isNowRestricted = customer.accountStatus !== 'RESTRICTED';
    const updated = {
      ...customer,
      accountStatus: (isNowRestricted ? 'RESTRICTED' : 'ACTIVE') as 'ACTIVE' | 'RESTRICTED',
      restrictionReason: isNowRestricted ? restrictionReason.trim() || 'Admin manual restriction' : undefined,
    };
    setCustomer(updated);
    if (onUpdateCustomer) onUpdateCustomer(updated);
    setIsRestrictModalOpen(false);
    setRestrictionReason('');
  };

  const handleExportCsv = () => {
    const csvContent = generateCustomerCsvReport({
      customer,
      sections: exportSections,
    });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Customer_${customer.customerId}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsExportModalOpen(false);
  };

  const segmentLabels: Record<string, { en: string; bn: string; color: string }> = {
    ALL: { en: 'All Customers', bn: 'সকল কাস্টমার', color: 'bg-slate-100 text-slate-700' },
    NEW: { en: 'New Customer', bn: 'নতুন কাস্টমার', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    REPEAT: { en: 'Repeat Buyer', bn: 'রিপিট কাস্টমার', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    HIGH_VALUE: { en: 'High-Value VIP', bn: 'হাই-ভ্যালু ভিআইপি', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    INACTIVE: { en: 'Inactive Buyer', bn: 'নিষ্ক্রিয় কাস্টমার', color: 'bg-slate-100 text-slate-600 border-slate-200' },
    FREQUENT: { en: 'Frequent Buyer', bn: 'নিয়মিত ক্রেতা', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    AT_RISK: { en: 'At-Risk Buyer', bn: 'ঝুঁকিপূর্ণ ক্রেতা', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    RESTRICTED: { en: 'Restricted Account', bn: 'সীমাবদ্ধ একাউন্ট', color: 'bg-red-50 text-red-700 border-red-200' },
  };

  return (
    <div className="space-y-6 font-sans pb-16" data-testid="customer-details-analytics-page">
      {/* ============================================================================
          1. BREADCRUMB & BACK ACTION
      ============================================================================ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-indigo-600 font-semibold cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'কাস্টমার তালিকায় ফিরে যান' : 'Back to Customers'}</span>
          </button>
          <span className="text-slate-300">/</span>
          <span className="font-mono text-slate-400">{customer.customerId}</span>
          <span className="text-slate-300">/</span>
          <span className="font-bold text-slate-800 truncate max-w-xs">{customer.name}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
            STORE-ISOLATED • {storeName}
          </span>
        </div>
      </div>

      {/* ============================================================================
          2. PROFILE HEADER CARD
      ============================================================================ */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Avatar, Name, Segment & Meta */}
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-md">
                {customer.name.slice(0, 1).toUpperCase()}
              </div>
              {customer.accountStatus === 'RESTRICTED' ? (
                <div
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-red-600 border-2 border-white flex items-center justify-center text-white"
                  title="Restricted Account"
                >
                  <AlertTriangle className="w-3 h-3" />
                </div>
              ) : (
                <div
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white"
                  title="Active Customer"
                >
                  <Check className="w-3 h-3" />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900 leading-tight">{customer.name}</h1>
                <span className="px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {customer.customerId}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    segmentLabels[customer.segment]?.color || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {lang === 'bn'
                    ? segmentLabels[customer.segment]?.bn || customer.segment
                    : segmentLabels[customer.segment]?.en || customer.segment}
                </span>
                {customer.accountStatus === 'RESTRICTED' && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    {lang === 'bn' ? 'সীমাবদ্ধ' : 'Restricted'}
                  </span>
                )}
              </div>

              {/* Contact and address row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-1 font-mono">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <a href={`tel:${customer.phone}`} className="hover:text-indigo-600 hover:underline">
                    {customer.phone}
                  </a>
                  {customer.altPhone && (
                    <span className="text-slate-400">({customer.altPhone})</span>
                  )}
                </div>
                {customer.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <a href={`mailto:${customer.email}`} className="hover:text-indigo-600 hover:underline">
                      {customer.email}
                    </a>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{customer.address}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 ml-1">
                    {customer.cityZone}
                  </span>
                </div>
              </div>

              {/* First seen & last order */}
              <div className="flex flex-wrap items-center gap-x-4 text-[11px] text-slate-400 pt-0.5">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {lang === 'bn' ? 'প্রথম কেনাকাটা:' : 'First Order:'}{' '}
                  {customer.analytics.firstOrderDate
                    ? new Date(customer.analytics.firstOrderDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'N/A'}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {lang === 'bn' ? 'সর্বশেষ অর্ডার:' : 'Last Order:'}{' '}
                  {customer.analytics.lastOrderDate
                    ? new Date(customer.analytics.lastOrderDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'N/A'}
                </span>
                {customer.notes.length > 0 && (
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[10px]">
                    {customer.notes.length} {lang === 'bn' ? 'টি ইন্টারনাল নোট' : 'internal note(s)'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0">
            {/* WhatsApp Contact */}
            {customer.phone && (
              <a
                href={formatResellerWhatsAppUrl(
                  customer.phone,
                  `হ্যালো ${customer.name}, ${storeName}-এ কেনাকাটার জন্য আপনাকে ধন্যবাদ!`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}

            {/* Add Note Button */}
            <button
              type="button"
              onClick={() => setIsNoteModalOpen(true)}
              data-testid="add-customer-note-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              <span>{lang === 'bn' ? 'নোট যুক্ত করুন' : 'Add Note'}</span>
            </button>

            {/* Edit Customer Button */}
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              data-testid="edit-customer-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500" />
              <span>{lang === 'bn' ? 'এডিট প্রোফাইল' : 'Edit Profile'}</span>
            </button>

            {/* Restrict / Unrestrict Button */}
            <button
              type="button"
              onClick={() => setIsRestrictModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                customer.accountStatus === 'RESTRICTED'
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 hover:bg-red-100 text-red-700 border-red-200'
              }`}
            >
              {customer.accountStatus === 'RESTRICTED' ? (
                <>
                  <Shield className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'আনরেস্ট্রিক্ট করুন' : 'Unrestrict'}</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'সীমাবদ্ধ করুন' : 'Restrict'}</span>
                </>
              )}
            </button>

            {/* Export Report Button */}
            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              data-testid="export-customer-report-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'রিপোর্ট এক্সপোর্ট (CSV)' : 'Export Report'}</span>
            </button>
          </div>
        </div>

        {/* Restriction Alert if Restricted */}
        {customer.accountStatus === 'RESTRICTED' && (
          <div className="mt-4 p-3.5 rounded-xl bg-red-50/90 border border-red-200 flex items-center gap-2.5 text-xs text-red-800">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <div>
              <span className="font-bold">{lang === 'bn' ? 'অ্যাকাউন্ট সীমাবদ্ধ রয়েছে:' : 'Account Restricted:'}</span>{' '}
              {customer.restrictionReason || (lang === 'bn' ? 'অ্যাডমিন কর্তৃক সীমাবদ্ধ' : 'Restricted by Admin')}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================================
          3. 10 ANALYTICAL KPI SUMMARY CARDS
      ============================================================================ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Total Orders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {lang === 'bn' ? 'মোট অর্ডার' : 'Total Orders'}
            </span>
            <ShoppingBag className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold font-mono text-slate-900 leading-none">
              {customer.analytics.totalOrders}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {customer.analytics.repeatPurchaseCount > 0
                ? `${customer.analytics.repeatPurchaseCount} ${lang === 'bn' ? 'টি রিপিট ক্রয়' : 'repeat buys'}`
                : lang === 'bn' ? 'প্রথম ক্রয়' : 'First order'}
            </div>
          </div>
        </div>

        {/* Card 2: Delivered Orders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {lang === 'bn' ? 'ডেলিভার্ড' : 'Delivered'}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold font-mono text-emerald-700 leading-none">
              {customer.analytics.deliveredOrders}
            </div>
            <div className="text-[10px] text-emerald-600/80 mt-1 font-mono">
              {customer.analytics.deliverySuccessRatePct}% {lang === 'bn' ? 'সাকসেস রেট' : 'success rate'}
            </div>
          </div>
        </div>

        {/* Card 3: Pending Orders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              {lang === 'bn' ? 'চলমান / পেন্ডিং' : 'Pending'}
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold font-mono text-amber-700 leading-none">
              {customer.analytics.pendingOrders}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' ? 'প্রসেসিং বা শিপড' : 'In fulfillment'}
            </div>
          </div>
        </div>

        {/* Card 4: Cancelled Orders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">
              {lang === 'bn' ? 'বাতিল অর্ডার' : 'Cancelled'}
            </span>
            <XCircle className="w-4 h-4 text-red-500" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold font-mono text-red-600 leading-none">
              {customer.analytics.cancelledOrders}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              {customer.analytics.cancellationRatePct}% {lang === 'bn' ? 'বাতিল হার' : 'cancel rate'}
            </div>
          </div>
        </div>

        {/* Card 5: Returned Orders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {lang === 'bn' ? 'রিটার্ন / রিফান্ড' : 'Returned'}
            </span>
            <RotateCcw className="w-4 h-4 text-slate-500" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold font-mono text-slate-700 leading-none">
              {customer.analytics.returnedOrders}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              {customer.analytics.returnRatePct}% {lang === 'bn' ? 'রিটার্ন হার' : 'return rate'}
            </div>
          </div>
        </div>

        {/* Card 6: Confirmed Spending */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              {lang === 'bn' ? 'সম্পন্ন কেনাকাটা' : 'Confirmed Spend'}
            </span>
            <DollarSign className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-extrabold font-mono text-emerald-700 leading-none">
              {formatBdt(customer.analytics.totalConfirmedSpendingBdt, lang)}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' ? 'নেট সফল ট্রানজেকশন' : 'Net delivered value'}
            </div>
          </div>
        </div>

        {/* Card 7: Average Order Value (AOV) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              {lang === 'bn' ? 'গড় অর্ডার মূল্য (AOV)' : 'Avg Order Value'}
            </span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-extrabold font-mono text-indigo-700 leading-none">
              {formatBdt(customer.analytics.averageOrderValueBdt, lang)}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' ? 'প্রতি সফল অর্ডারে গড়' : 'Per completed order'}
            </div>
          </div>
        </div>

        {/* Card 8: Last Purchase */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {lang === 'bn' ? 'সর্বশেষ কেনাকাটা' : 'Last Purchase'}
            </span>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2">
            <div className="text-sm font-extrabold font-mono text-slate-900 leading-tight">
              {customer.analytics.lastOrderDate
                ? new Date(customer.analytics.lastOrderDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'N/A'}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 truncate">
              {customer.orders[customer.orders.length - 1]?.orderStatus || 'N/A'}
            </div>
          </div>
        </div>

        {/* Card 9: First Purchase */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {lang === 'bn' ? 'প্রথম কেনাকাটা' : 'First Purchase'}
            </span>
            <Sparkles className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2">
            <div className="text-sm font-extrabold font-mono text-slate-900 leading-tight">
              {customer.analytics.firstOrderDate
                ? new Date(customer.analytics.firstOrderDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'N/A'}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' ? 'অ্যাকাউন্ট বয়স' : 'Relationship start'}
            </div>
          </div>
        </div>

        {/* Card 10: Customer Lifetime Value (CLV) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
              {lang === 'bn' ? 'লাইফটাইম ভ্যালু (CLV)' : 'Lifetime Value'}
            </span>
            <Star className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-extrabold font-mono text-purple-700 leading-none">
              {formatBdt(customer.analytics.customerLifetimeValueBdt, lang)}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' ? 'মোট অর্জিত নিট মান' : 'Net customer value'}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================================
          4. NAVIGATION TABS BAR
      ============================================================================ */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-2xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {[
            { id: 'overview', label: lang === 'bn' ? 'ওভারভিউ' : 'Overview', icon: User },
            { id: 'landingPage', label: lang === 'bn' ? 'ল্যান্ডিং পেজ অর্ডার' : 'Landing Page Orders', icon: Sparkles },
            { id: 'orders', label: `${lang === 'bn' ? 'অর্ডার হিস্ট্রি' : 'Order History'} (${customer.orders.length})`, icon: ShoppingBag },
            { id: 'products', label: `${lang === 'bn' ? 'ক্রয়কৃত প্রোডাক্ট' : 'Purchased Products'} (${customer.products.length})`, icon: Package },
            { id: 'spending', label: lang === 'bn' ? 'স্পেন্ডিং অ্যানালিটিক্স' : 'Spending Analytics', icon: TrendingUp },
            { id: 'payments', label: lang === 'bn' ? 'পেমেন্ট ও ফাইন্যান্স' : 'Payments & Financials', icon: CreditCard },
            { id: 'delivery', label: lang === 'bn' ? 'ডেলিভারি হিস্ট্রি' : 'Delivery History', icon: Truck },
            { id: 'returns', label: `${lang === 'bn' ? 'রিটার্ন ও ইস্যুস' : 'Returns & Issues'} (${customer.analytics.returnedOrders})`, icon: RotateCcw },
            { id: 'lostDamage', label: `${lang === 'bn' ? 'লস্ট ও ড্যামেজ' : 'Lost & Damage'} (${customerLossDamageMetrics.totalIncidents})`, icon: AlertTriangle },
            { id: 'timeline', label: lang === 'bn' ? 'অ্যাক্টিভিটি টাইমলাইন' : 'Activity Timeline', icon: Clock },
            { id: 'notes', label: `${lang === 'bn' ? 'ইন্টারনাল নোটস' : 'Internal Notes'} (${customer.notes.length})`, icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                data-testid={`customer-tab-${tab.id}`}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================================
          5. TAB 1: OVERVIEW
      ============================================================================ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Spending Trend Preview & Recent Orders */}
            <div className="lg:col-span-2 space-y-6">
              {/* Spending Trend Preview Card */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {lang === 'bn' ? 'কেনাকাটা প্রবণতা (Spending Trend)' : 'Spending Trend (Last 30 Days)'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {lang === 'bn'
                        ? 'কাস্টমারের সম্পন্ন কেনাকাটা এবং অর্ডারের পরিসংখ্যান'
                        : 'Historical completed spend and order frequency'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('spending')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>{lang === 'bn' ? 'বিস্তারিত অ্যানালিটিক্স' : 'View Full Analytics'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* SVG Visual Bars */}
                <div className="pt-2">
                  <div className="h-36 flex items-end gap-2 border-b border-slate-100 pb-2">
                    {spendingBuckets.map((bucket, idx) => {
                      const heightPct = Math.round((bucket.amountBdt / maxBucketAmount) * 100);
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                          <div className="w-full bg-slate-100 rounded-t-md relative flex items-end justify-center h-28 overflow-hidden">
                            <div
                              className="w-full bg-indigo-600 hover:bg-indigo-700 transition-all rounded-t-md"
                              style={{ height: `${Math.max(heightPct, 4)}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 truncate w-full text-center">
                            {bucket.label.slice(0, 3)}
                          </span>

                          {/* Hover Tooltip */}
                          <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute bottom-full mb-1 z-20 bg-slate-900 text-white text-[11px] px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-lg">
                            <div className="font-bold">{bucket.label}</div>
                            <div className="text-emerald-400 font-mono">
                              {formatBdt(bucket.amountBdt, lang)} ({bucket.ordersCount} {lang === 'bn' ? 'অর্ডার' : 'orders'})
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent Orders Table */}
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {lang === 'bn' ? 'সাম্প্রতিক অর্ডারসমূহ (Recent Orders)' : 'Recent Orders'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>{lang === 'bn' ? 'সকল অর্ডার দেখুন' : 'View All Orders'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                        <th className="py-3 px-5">Order ID</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Items</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customer.orders.slice(0, 5).map((ord) => {
                        const items = parseOrderItems(ord.itemsSnapshotJson);
                        return (
                          <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-5 font-mono font-bold text-indigo-600">
                              #{ord.orderNumber}
                            </td>
                            <td className="py-3 px-4 text-slate-500 font-mono">
                              {new Date(ord.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {items.length} {lang === 'bn' ? 'আইটেম' : 'item(s)'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                              {formatBdt(ord.totalAmountBdt, lang)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                  ord.orderStatus === 'DELIVERED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : ['CANCELLED', 'CANCELED', 'FAKE_ORDER'].includes(ord.orderStatus)
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {ord.orderStatus}
                              </span>
                            </td>
                            <td className="py-3 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedTimelineOrder(ord)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                              >
                                {lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right 1 Col: Top Products & Profile Details */}
            <div className="space-y-6">
              {/* Profile Details Card */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {lang === 'bn' ? 'কাস্টমার প্রোফাইল তথ্য' : 'Customer Profile Summary'}
                </h3>
                <div className="space-y-2.5 text-xs divide-y divide-slate-100">
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-slate-500">Customer ID</span>
                    <span className="font-mono font-bold text-slate-800">{customer.customerId}</span>
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-slate-500">Phone</span>
                    <span className="font-mono text-slate-800">{customer.phone}</span>
                  </div>
                  {customer.altPhone && (
                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-slate-500">Alternative Phone</span>
                      <span className="font-mono text-slate-800">{customer.altPhone}</span>
                    </div>
                  )}
                  {customer.email && (
                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-slate-500">Email</span>
                      <span className="text-slate-800">{customer.email}</span>
                    </div>
                  )}
                  <div className="pt-2 flex items-start justify-between gap-3">
                    <span className="text-slate-500 shrink-0">Address</span>
                    <span className="text-right text-slate-800">{customer.address}</span>
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-slate-500">Delivery Zone</span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {customer.cityZone}
                    </span>
                  </div>
                </div>
              </div>

              {/* Frequently Purchased Products */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {lang === 'bn' ? 'পছন্দের পণ্যসমূহ' : 'Top Purchased Products'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    {lang === 'bn' ? 'সকল দেখুন' : 'View all'}
                  </button>
                </div>

                <div className="space-y-3 pt-1">
                  {customer.products.slice(0, 4).map((p, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-5 h-5 text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs text-slate-800 truncate">{p.title}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {p.totalOrderedQty} {lang === 'bn' ? 'টি অর্ডার' : 'ordered'} • {formatBdt(p.netItemSpending, lang)}
                        </div>
                      </div>
                    </div>
                  ))}
                  {customer.products.length === 0 && (
                    <div className="text-center py-6 text-xs text-slate-400">
                      {lang === 'bn' ? 'কোনো পণ্য রেকর্ড নেই' : 'No purchased products yet'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          6. TAB 2: ORDER HISTORY
      ============================================================================ */}
      {activeTab === 'orders' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden space-y-4 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'কাস্টমারের সম্পূর্ণ অর্ডার হিস্ট্রি' : 'Complete Customer Order History'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'এই কাস্টমারের সকল অর্ডার, ডেলিভারি ও পেমেন্ট স্ট্যাটাস এবং টাইমলাইন'
                  : 'All individual orders placed by this customer in your store'}
              </p>
            </div>

            {/* Search and Status filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  placeholder={lang === 'bn' ? 'অর্ডার নম্বর খুঁজুন...' : 'Search order number...'}
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 w-44 sm:w-56"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="PROCESSING">Processing</option>
                <option value="SHIPPED">Shipped</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="RETURNED">Returned</option>
              </select>
            </div>
          </div>

          {/* Mobile View Cards (< sm screens) */}
          <div className="block sm:hidden space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                {lang === 'bn' ? 'কোনো অর্ডার মেলেনি' : 'No matching orders found'}
              </div>
            ) : (
              filteredOrders.map((ord) => {
                const items = parseOrderItems(ord.itemsSnapshotJson);
                return (
                  <div key={ord.id} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="font-mono font-bold text-indigo-600 text-xs">#{ord.orderNumber}</div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          ord.orderStatus === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ['CANCELLED', 'CANCELED', 'FAKE_ORDER'].includes(ord.orderStatus)
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ord.orderStatus}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-800">{items.length} {lang === 'bn' ? 'টি পণ্য' : 'item(s)'}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[200px] mt-0.5">
                          {items.map((i) => i.title || i.name).filter(Boolean).join(', ')}
                        </div>
                      </div>
                      <div className="text-right font-mono font-bold text-slate-900">
                        {formatBdt(ord.totalAmountBdt, lang)}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedTimelineOrder(ord)}
                        className="flex-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs text-center cursor-pointer transition"
                      >
                        {lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}
                      </button>
                      {onSelectOrder && (
                        <button
                          type="button"
                          onClick={() => onSelectOrder(ord)}
                          className="flex-1 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs text-center cursor-pointer transition"
                        >
                          {lang === 'bn' ? 'বিস্তারিত' : 'Open'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table View (>= sm screens) */}
          <div className="hidden sm:block overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID & Date</th>
                  <th className="py-3 px-4">Products / Summary</th>
                  <th className="py-3 px-4">Delivery Address</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-center">Order Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      {lang === 'bn' ? 'কোনো অর্ডার মেলেনি' : 'No matching orders found'}
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => {
                    const items = parseOrderItems(ord.itemsSnapshotJson);
                    return (
                      <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-indigo-600">#{ord.orderNumber}</div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {new Date(ord.createdAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">
                            {items.length} {lang === 'bn' ? 'টি পণ্য' : 'item(s)'}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                            {items.map((i) => i.title || i.name).filter(Boolean).join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <div>{ord.shippingAddress}</div>
                          <span className="text-[10px] font-mono text-slate-400">{ord.cityZone}</span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-slate-700">{ord.paymentMethod}</div>
                          <span
                            className={`inline-block mt-0.5 text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                              ord.paymentStatus === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          <div>{formatBdt(ord.totalAmountBdt, lang)}</div>
                          {ord.discountBdt > 0 && (
                            <div className="text-[10px] text-red-500">
                              -{formatBdt(ord.discountBdt, lang)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              ord.orderStatus === 'DELIVERED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ['CANCELLED', 'CANCELED', 'FAKE_ORDER'].includes(ord.orderStatus)
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                            <button
                              type="button"
                              onClick={() => handleQuickReportCustomerOrderIssue(ord, 'LOST')}
                              title={lang === 'bn' ? 'প্রোডাক্ট লস্ট (কাস্টমার হাতে পায়নি)' : 'Report Lost (Customer did not receive)'}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#990000] border border-rose-200 font-bold text-[10px] cursor-pointer"
                            >
                              {lang === 'bn' ? 'লস্ট (পায়নি)' : 'Lost'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickReportCustomerOrderIssue(ord, 'DAMAGE')}
                              title={lang === 'bn' ? 'প্রোডাক্ট ড্যামেজ হয়েছে' : 'Report Product Damaged'}
                              className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[10px] cursor-pointer"
                            >
                              {lang === 'bn' ? 'ড্যামেজ' : 'Damaged'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedTimelineOrder(ord)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
                            >
                              {lang === 'bn' ? 'টাইমলাইন' : 'Timeline'}
                            </button>
                            {onSelectOrder && (
                              <button
                                type="button"
                                onClick={() => onSelectOrder(ord)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] cursor-pointer"
                              >
                                {lang === 'bn' ? 'বিস্তারিত' : 'Open'}
                              </button>
                            )}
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
      )}

      {/* ============================================================================
          7. TAB 3: PURCHASED PRODUCTS
      ============================================================================ */}
      {activeTab === 'products' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden space-y-4 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'কাস্টমারের ক্রয়কৃত পণ্যসমূহের তালিকা' : 'Purchased Products Directory'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'এই কাস্টমার কোন পণ্য কতবার ক্রয় করেছেন, ডেলিভারি ও নিট খরচের বিবরণ'
                  : 'Breakdown of products ordered, delivered, and net spend per product'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{lang === 'bn' ? 'সর্ট করুন:' : 'Sort by:'}</span>
              <select
                value={productSortBy}
                onChange={(e) => setProductSortBy(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 cursor-pointer"
              >
                <option value="qty">Most Frequently Ordered</option>
                <option value="spend">Highest Net Spending</option>
                <option value="recent">Recently Purchased</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">Product Details</th>
                  <th className="py-3 px-4">Variant & SKU</th>
                  <th className="py-3 px-4 text-center">Ordered Qty</th>
                  <th className="py-3 px-4 text-center">Delivered</th>
                  <th className="py-3 px-4 text-center">Orders Count</th>
                  <th className="py-3 px-4 text-right">Net Spending</th>
                  <th className="py-3 px-4">First & Last Purchase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      {lang === 'bn' ? 'কোনো ক্রয়কৃত পণ্য পাওয়া যায়নি' : 'No purchased products found'}
                    </td>
                  </tr>
                ) : (
                  sortedProducts.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                            ) : (
                              <Package className="w-5 h-5 text-slate-300" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{p.title}</div>
                            <div className="font-mono text-[10px] text-slate-400">ID: {p.productId}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-700">{p.variant}</div>
                        <div className="font-mono text-[10px] text-slate-400">{p.sku}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                        {p.totalOrderedQty}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-emerald-700">
                        {p.deliveredQty}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-indigo-600">
                        {p.distinctOrdersCount} {lang === 'bn' ? 'টি অর্ডারে' : 'order(s)'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                        {formatBdt(p.netItemSpending, lang)}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-500 font-mono">
                        <div>
                          First: {new Date(p.firstPurchaseDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div className="text-slate-400">
                          Last: {new Date(p.lastPurchaseDate).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================================
          8. TAB 4: SPENDING ANALYTICS
      ============================================================================ */}
      {activeTab === 'spending' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn' ? 'কাস্টমার স্পেন্ডিং ও ক্রয় আচরণ অ্যানালিটিক্স' : 'Customer Spending & Purchase Analytics'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {lang === 'bn'
                    ? 'কাস্টমারের কেনাকাটা প্যাটার্ন, সময়ের সাথে ব্যয় এবং ডেলিভারি সফলতা'
                    : 'Analyze spending trends over time, delivery performance, and return rate'}
                </p>
              </div>

              {/* Period Selector */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(['7D', '30D', '90D', '12M', 'ALL'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setSpendingPeriod(period)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      spendingPeriod === period
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>

            {/* SVG Visual Bars */}
            <div className="pt-2">
              <div className="h-44 flex items-end gap-2 border-b border-slate-100 pb-3">
                {spendingBuckets.map((bucket, idx) => {
                  const heightPct = Math.round((bucket.amountBdt / maxBucketAmount) * 100);
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                      <div className="w-full bg-slate-100 rounded-t-md relative flex items-end justify-center h-36 overflow-hidden">
                        <div
                          className="w-full bg-gradient-to-t from-indigo-600 to-indigo-500 hover:to-indigo-400 transition-all rounded-t-md"
                          style={{ height: `${Math.max(heightPct, 4)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 truncate w-full text-center">
                        {bucket.label}
                      </span>

                      {/* Hover Tooltip */}
                      <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute bottom-full mb-1 z-20 bg-slate-900 text-white text-[11px] px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-lg">
                        <div className="font-bold">{bucket.label}</div>
                        <div className="text-emerald-400 font-mono">
                          {formatBdt(bucket.amountBdt, lang)} ({bucket.ordersCount} {lang === 'bn' ? 'অর্ডার' : 'orders'})
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">
                  {lang === 'bn' ? 'ডেলিভারি সাকসেস রেট' : 'Delivery Success Rate'}
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
                  {customer.analytics.deliverySuccessRatePct}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {customer.analytics.deliveredOrders} of {customer.analytics.deliveredOrders + customer.analytics.returnedOrders} closed shipments
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">
                  {lang === 'bn' ? 'বাতিলের হার (Cancellation Rate)' : 'Order Cancellation Rate'}
                </div>
                <div className="text-2xl font-extrabold font-mono text-red-600 mt-1">
                  {customer.analytics.cancellationRatePct}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {customer.analytics.cancelledOrders} of {customer.analytics.totalOrders} total orders
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">
                  {lang === 'bn' ? 'রিটার্ন হার (Return Rate)' : 'Product Return Rate'}
                </div>
                <div className="text-2xl font-extrabold font-mono text-slate-700 mt-1">
                  {customer.analytics.returnRatePct}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {customer.analytics.returnedOrders} return requests recorded
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          9. TAB 5: PAYMENTS & FINANCIAL HISTORY
      ============================================================================ */}
      {activeTab === 'payments' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden space-y-4 p-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'পেমেন্ট ও ফাইন্যান্সিয়াল হিস্ট্রি' : 'Payments & Financial History'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'কাস্টমারের প্রতিটি অর্ডারের সংগৃহীত অর্থ, পেমেন্ট মাধ্যম এবং রিফান্ড হিসাব'
                : 'Verified payments, COD collections, and refund transactions for this customer'}
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Order Amount</th>
                  <th className="py-3 px-4">Amount Collected</th>
                  <th className="py-3 px-4">Refund Amount</th>
                  <th className="py-3 px-4 text-center">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customer.orders.map((ord) => {
                  const isPaid = ord.paymentStatus === 'PAID';
                  const collected = isPaid ? ord.totalAmountBdt : 0;
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                        #{ord.orderNumber}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {new Date(ord.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800">{ord.paymentMethod}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {formatBdt(ord.totalAmountBdt, lang)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                        {formatBdt(collected, lang)}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {ord.refundAmountBdt && ord.refundAmountBdt > 0 ? (
                          <span className="text-red-600 font-bold">
                            {formatBdt(ord.refundAmountBdt, lang)}
                          </span>
                        ) : (
                          '৳0'
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================================
          10. TAB 6: DELIVERY & FULFILLMENT HISTORY
      ============================================================================ */}
      {activeTab === 'delivery' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden space-y-4 p-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'ডেলিভারি ও ফুলফিলমেন্ট হিস্ট্রি' : 'Delivery & Fulfillment History'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'অর্ডার অনুযায়ী ডেলিভারি ঠিকানা, কুরিয়ার ও শিপমেন্ট ট্র্যাকিং রেকর্ড'
                : 'Detailed delivery addresses, zones, couriers, and shipment completion'}
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Delivery Address</th>
                  <th className="py-3 px-4">Zone</th>
                  <th className="py-3 px-4">Courier / Service</th>
                  <th className="py-3 px-4 text-right">Delivery Charge</th>
                  <th className="py-3 px-4 text-center">Delivery Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customer.orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                      #{ord.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-800">{ord.shippingAddress}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {ord.cityZone}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">STEADFAST / PATHAO</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-800">
                      {formatBdt(ord.shippingChargeBdt, lang)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          ord.orderStatus === 'DELIVERED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ['CANCELLED', 'CANCELED'].includes(ord.orderStatus)
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {ord.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================================
          11. TAB 7: RETURNS & ISSUES
      ============================================================================ */}
      {activeTab === 'returns' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden space-y-4 p-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'রিটার্ন, রিফান্ড ও কমপ্লেইনসমূহ' : 'Returns, Refunds & Complaints'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'এই কাস্টমারের কোনো প্রোডাক্ট রিটার্ন বা অভিযোগ সংক্রান্ত তথ্য'
                : 'All customer-initiated returns, disputes, and resolved issues'}
            </p>
          </div>

          {customer.analytics.returnedOrders === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                {lang === 'bn' ? 'কোনো রিটার্ন বা অভিযোগ নেই' : 'No recorded returns or customer complaints'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {lang === 'bn'
                  ? 'এই কাস্টমার সম্পূর্ণ সন্তুষ্ট, কোনো সক্রিয় রিটার্ন বা বিরোধ নেই।'
                  : 'This customer has zero disputes, returns, or active complaints.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {customer.orders
                .filter((o) => ['RETURNED', 'REFUNDED'].includes(o.orderStatus))
                .map((ord) => (
                  <div key={ord.id} className="py-4 flex items-center justify-between">
                    <div>
                      <div className="font-mono font-bold text-slate-900">#{ord.orderNumber}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {ord.customerNotes || 'Customer requested return and refund.'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-red-600">
                        {formatBdt(ord.refundAmountBdt || ord.totalAmountBdt, lang)}
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-50 text-red-700">
                        {ord.orderStatus}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================================
          12. TAB 8: ACTIVITY TIMELINE
      ============================================================================ */}
      {activeTab === 'timeline' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs p-6 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'সম্পূর্ণ কাস্টমার অ্যাক্টিভিটি টাইমলাইন' : 'Chronological Customer Activity Timeline'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'অ্যাকাউন্ট সৃষ্টি থেকে শুরু করে সকল অর্ডার, ডেলিভারি ও স্ট্যাটাস পরিবর্তনের ইতিহাস'
                : 'Full audit history of customer orders, status changes, and staff interactions'}
            </p>
          </div>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {activityTimeline.map((ev) => (
              <div key={ev.id} className="relative">
                <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-indigo-600" />
                <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900">{ev.title}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(ev.date).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{ev.description}</p>
                  <div className="text-[10px] text-slate-400">
                    {lang === 'bn' ? 'উৎস / অ্যাক্টর:' : 'Actor / Source:'} <span className="font-semibold text-slate-600">{ev.actor}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================================
          13. TAB 9: INTERNAL STAFF NOTES
      ============================================================================ */}
      {activeTab === 'notes' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'অভ্যন্তরীণ অ্যাডমিন নোটস' : 'Internal Staff Notes'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'এই নোটগুলি শুধুমাত্র অ্যাডমিন ও মডারেটরদের জন্য দৃশ্যমান, কাস্টমার দেখতে পারবে না'
                  : 'Private staff notes regarding delivery instructions, customer preferences, or follow-ups'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsNoteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'নতুন নোট' : 'Add Note'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {customer.notes.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400">
                {lang === 'bn' ? 'কোনো অভ্যন্তরীণ নোট যুক্ত করা হয়নি' : 'No internal notes added yet'}
              </div>
            ) : (
              customer.notes.map((note) => (
                <div key={note.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold">
                        {note.category}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600">{note.author}</span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(note.createdAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-800">{note.note}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    className="text-slate-400 hover:text-red-600 p-1 cursor-pointer transition-colors"
                    title="Delete Note"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ============================================================================
          TAB: LANDING PAGE ORDERS & INSIGHTS
      ============================================================================ */}
      {activeTab === 'landingPage' && (() => {
        const lpOrders = customer.orders.filter((o: any) =>
          String(o.sourceChannel || '').toUpperCase() === 'LANDING_PAGE' ||
          Number(o.landingPageId || 0) > 0 ||
          Boolean(o.landingPageSlug) ||
          String(o.notes || '').includes('[Landing Page Order]')
        );
        const lpTotalSpend = lpOrders.reduce((s, o) => s + Number(o.totalAmountBdt || (o as any).totalAmount || 0), 0);
        const campaigns = Array.from(
          new Set(
            lpOrders
              .map((o: any) => o.landingPageTitle || o.landingPageSlug || (lang === 'bn' ? 'ল্যান্ডিং পেজ ক্যাম্পেইন' : 'Landing Page Campaign'))
              .filter(Boolean)
          )
        );

        return (
          <div data-testid="customer-landing-page-analytics-panel" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-2xs">
                <div className="text-xs font-bold text-[#990000]">
                  {lang === 'bn' ? 'ল্যান্ডিং পেজ অর্ডার সংখ্যা' : 'Landing Page Orders'}
                </div>
                <div className="text-2xl font-extrabold font-mono text-[#990000] mt-1.5">
                  {lpOrders.length}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {lang === 'bn'
                    ? `মোট ${customer.orders.length} টি অর্ডারের মধ্যে`
                    : `Out of ${customer.orders.length} total orders`}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-2xs">
                <div className="text-xs font-bold text-emerald-700">
                  {lang === 'bn' ? 'ল্যান্ডিং পেজে মোট খরচ' : 'Landing Page Total Spend'}
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1.5">
                  {formatBdt(lpTotalSpend, lang)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {lang === 'bn' ? 'কাস্টমারের সরাসরি ল্যান্ডিং পেজ কেনাকাটা' : 'Direct landing page purchases'}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-2xs">
                <div className="text-xs font-bold text-indigo-700">
                  {lang === 'bn' ? 'অংশগ্রহণকৃত ক্যাম্পেইন' : 'Campaigns Ordered From'}
                </div>
                <div className="text-2xl font-extrabold font-mono text-indigo-700 mt-1.5">
                  {campaigns.length}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 truncate">
                  {campaigns.length > 0
                    ? campaigns.join(', ')
                    : (lang === 'bn' ? 'কোনো ক্যাম্পেইন নেই' : 'No campaigns yet')}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {lang === 'bn'
                      ? `${customer.name}-এর ল্যান্ডিং পেজ অর্ডার হিস্ট্রি`
                      : `${customer.name}'s Landing Page Order History`}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'এই কাস্টমার কোন কোন ল্যান্ডিং পেজ থেকে কী প্রোডাক্ট ও প্যাকেজ অর্ডার করেছেন'
                      : 'Which landing pages, products, and packages this customer ordered from'}
                  </p>
                </div>
              </div>

              {lpOrders.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'এই কাস্টমার এখনো কোনো ল্যান্ডিং পেজ থেকে অর্ডার করেননি (রেগুলার স্টোর কাস্টমার)।'
                    : 'This customer has not placed any orders from a landing page yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase">
                        <th className="py-3 px-4">{lang === 'bn' ? 'অর্ডার নং ও তারিখ' : 'Order & Date'}</th>
                        <th className="py-3 px-4">{lang === 'bn' ? 'ল্যান্ডিং পেজ ক্যাম্পেইন' : 'Landing Page Campaign'}</th>
                        <th className="py-3 px-4">{lang === 'bn' ? 'অর্ডারকৃত আইটেম' : 'Ordered Items'}</th>
                        <th className="py-3 px-4 text-right">{lang === 'bn' ? 'মোট বিল' : 'Total Bill'}</th>
                        <th className="py-3 px-4 text-center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {lpOrders.map((ord: any) => {
                        const items = parseOrderItems(ord.itemsJson);
                        return (
                          <tr
                            key={ord.id}
                            onClick={() => onSelectOrder && onSelectOrder(ord)}
                            className="hover:bg-slate-50/80 transition cursor-pointer"
                          >
                            <td className="py-3 px-4">
                              <div className="font-mono font-bold text-slate-900">{ord.orderNumber || `#${ord.id}`}</div>
                              <div className="text-[11px] text-slate-400">
                                {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US') : ''}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-[#990000] border border-rose-200 text-[11px] font-bold">
                                🎯 {ord.landingPageTitle || ord.landingPageSlug || (lang === 'bn' ? 'ল্যান্ডিং পেজ' : 'Landing Page')}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="space-y-0.5">
                                {items.map((it, idx) => (
                                  <div key={idx} className="text-xs font-semibold text-slate-800">
                                    {(it as any).productName || (it as any).name || 'Product'} <span className="text-slate-500 font-mono">×{it.quantity}</span>
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                              {formatBdt(ord.totalAmount || 0, lang)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                                {ord.orderStatus}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ============================================================================
          TAB 11: CUSTOMER LOST & DAMAGE REPORT (কাস্টমার প্রোডাক্ট হাতে না পেলে / লস্ট বা ড্যামেজ হলে)
      ============================================================================ */}
      {activeTab === 'lostDamage' && (
        <div className="space-y-6" data-testid="customer-lost-damage-panel">
          {custIssueNotice && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{custIssueNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setCustIssueNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 4 Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {lang === 'bn' ? 'লস্ট অর্ডার (কাস্টমার হাতে পায়নি)' : 'Lost Orders (Not Received)'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#990000] flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono mt-2">
                {customerLossDamageMetrics.lostOrdersCount}{' '}
                <span className="text-xs font-semibold text-slate-500">
                  {lang === 'bn' ? 'টি অর্ডার' : 'orders'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {lang === 'bn'
                  ? `মোট লস্ট মূল্য: ${formatBdt(customerLossDamageMetrics.totalLostBdt, lang)}`
                  : `Lost order value: ${formatBdt(customerLossDamageMetrics.totalLostBdt, lang)}`}
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {lang === 'bn' ? 'ড্যামেজ প্রোডাক্ট সংখ্যা' : 'Damaged Units on Delivery'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-mono mt-2">
                {customerLossDamageMetrics.damagedItemsCount}{' '}
                <span className="text-xs font-semibold text-slate-500">
                  {lang === 'bn' ? 'পিস' : 'pcs'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {lang === 'bn'
                  ? `মোট ড্যামেজ মূল্য: ${formatBdt(customerLossDamageMetrics.totalDamageBdt, lang)}`
                  : `Damaged value: ${formatBdt(customerLossDamageMetrics.totalDamageBdt, lang)}`}
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {lang === 'bn' ? 'টোটাল লস্ট ও ড্যামেজ অ্যামাউন্ট' : 'Total Lost & Damaged Value'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#990000] flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-[#990000] font-mono mt-2">
                {formatBdt(customerLossDamageMetrics.combinedLossDamageBdt, lang)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {lang === 'bn'
                  ? 'এই কাস্টমারের অর্ডারে মোট লস্ট ও ড্যামেজ'
                  : 'Combined loss & damage across customer orders'}
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {lang === 'bn' ? 'রিকভার / সমাধানকৃত টাকা' : 'Recovered / Resolved Value'}
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 font-mono mt-2">
                {formatBdt(customerLossDamageMetrics.totalRecoveredBdt, lang)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {lang === 'bn'
                  ? 'কুরিয়ার ক্লেইম বা রিপ্লেসমেন্ট রিকভারি'
                  : 'Recovered via courier claim or replacement'}
              </p>
            </div>
          </div>

          {/* Report Customer Order Lost / Damaged Form Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'কাস্টমার ডেলিভারি অর্ডার লস্ট বা ড্যামেজ রিপোর্ট করুন'
                    : 'Report Customer Order Lost (Not Received) or Damaged'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'কাস্টমারের কাছে ডেলিভারি পাঠানোর পর যদি প্রোডাক্টটি লস্ট হয়ে যায় (কাস্টমার হাতে না পায়) অথবা প্রোডাক্টটি ড্যামেজ হয়, তবে এখানে নোট করুন। এটি অটোমেটিক প্রোডাক্ট পারফরম্যান্সেও যুক্ত হবে।'
                    : 'Record when a customer did not receive an order because it was lost in transit, or if the product arrived damaged.'}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const targetOrd =
                  customer.orders.find((o) => o.orderNumber === custIssueOrderNum) ||
                  customer.orders[0];
                if (targetOrd) {
                  handleQuickReportCustomerOrderIssue(targetOrd, custIssueType, custIssueNote);
                  setCustIssueNote('');
                }
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'সমস্যার ধরন (লস্ট নাকি ড্যামেজ) *' : 'Issue Type (Lost or Damaged) *'}
                  </label>
                  <select
                    value={custIssueType}
                    onChange={(e) => setCustIssueType(e.target.value as 'LOST' | 'DAMAGE')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-900 focus:outline-none focus:border-[#990000]"
                  >
                    <option value="LOST">
                      {lang === 'bn'
                        ? '🚨 প্রোডাক্ট লস্ট — কাস্টমার হাতে পায়নি'
                        : 'Lost — Customer Did Not Receive'}
                    </option>
                    <option value="DAMAGE">
                      {lang === 'bn'
                        ? '⚠️ প্রোডাক্ট ড্যামেজ হয়েছে (Damaged)'
                        : 'Damaged — Product Arrived Damaged'}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'কাস্টমারের অর্ডার নির্বাচন করুন *' : 'Select Customer Order *'}
                  </label>
                  <select
                    value={custIssueOrderNum}
                    onChange={(e) => setCustIssueOrderNum(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:border-[#990000]"
                  >
                    {customer.orders.map((o) => (
                      <option key={o.id} value={o.orderNumber}>
                        #{o.orderNumber} · {formatBdt(o.totalAmountBdt, lang)} ({o.orderStatus})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'কত তারিখে হয়েছে *' : 'Incident Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={custIssueDate}
                    onChange={(e) => setCustIssueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 font-mono text-slate-900 focus:outline-none focus:border-[#990000]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'রিকভারি স্ট্যাটাস' : 'Recovery Status'}
                  </label>
                  <select
                    value={custIssueRecoveryStatus}
                    onChange={(e) => setCustIssueRecoveryStatus(e.target.value as RecoveryStatusType)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none"
                  >
                    <option value="UNRECOVERED">
                      {lang === 'bn' ? '❌ রিকভার হয়নি' : 'Not Recovered'}
                    </option>
                    <option value="PARTIAL">
                      {lang === 'bn' ? '⚡ আংশিক রিকভার' : 'Partially Recovered'}
                    </option>
                    <option value="RECOVERED">
                      {lang === 'bn' ? '✅ রিকভার / সমাধান হয়েছে' : 'Recovered / Resolved'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'বিস্তারিত নোট (কুরিয়ার বা ডেলিভারি বিবরণ)' : 'Incident Details / Note'}
                  </label>
                  <input
                    type="text"
                    value={custIssueNote}
                    onChange={(e) => setCustIssueNote(e.target.value)}
                    placeholder={
                      custIssueType === 'LOST'
                        ? lang === 'bn'
                          ? 'যেমন: ডেলিভারি অর্ডার পাঠানোর পর পার্সেলটি হারিয়ে গেছে, কাস্টমার প্রোডাক্টটি হাতে পাননি...'
                          : 'e.g. Parcel lost during delivery, customer did not receive the order...'
                        : lang === 'bn'
                        ? 'যেমন: কাস্টমার পার্সেল খোলার পর প্রোডাক্ট ড্যামেজ অবস্থায় পেয়েছেন...'
                        : 'e.g. Product was found damaged upon delivery to customer...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:outline-none focus:border-[#990000]"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    className="w-full px-5 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7f0000] text-white font-bold transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {lang === 'bn' ? 'লস্ট / ড্যামেজ রেকর্ড যুক্ত করুন' : 'Save Customer Report'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Customer Lost & Damaged Orders Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? `${customer.name}-এর লস্ট ও ড্যামেজ অর্ডার তালিকা`
                    : `Lost & Damaged Orders for ${customer.name}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'কাস্টমার যে প্রোডাক্টগুলো লস্ট হওয়ার কারণে হাতে পাননি এবং যে প্রোডাক্টগুলো ড্যামেজ হয়েছে তার সম্পূর্ণ বিবরণ'
                    : 'Complete record of orders not received due to loss or products that arrived damaged'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">{lang === 'bn' ? 'অর্ডার ও তারিখ' : 'Order & Date'}</th>
                    <th className="py-3 px-4">{lang === 'bn' ? 'ধরন (লস্ট / ড্যামেজ)' : 'Issue Type'}</th>
                    <th className="py-3 px-4">{lang === 'bn' ? 'প্রোডাক্ট ও ভেরিয়েন্ট' : 'Product & Variant'}</th>
                    <th className="py-3 px-4 text-center">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</th>
                    <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যামাউন্ট (৳)' : 'Amount'}</th>
                    <th className="py-3 px-4">{lang === 'bn' ? 'বিবরণ / নোট' : 'Details / Note'}</th>
                    <th className="py-3 px-4 text-center">{lang === 'bn' ? 'রিকভারি স্ট্যাটাস' : 'Recovery Status'}</th>
                    <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerLossDamage.lostRecords.length === 0 &&
                  customerLossDamage.damageRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        {lang === 'bn'
                          ? 'এই কাস্টমারের কোনো লস্ট বা ড্যামেজ অর্ডারের রেকর্ড নেই।'
                          : 'No lost or damaged order records found for this customer.'}
                      </td>
                    </tr>
                  ) : (
                    <>
                      {customerLossDamage.lostRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 font-mono whitespace-nowrap">
                            <div className="font-bold text-indigo-600">#{rec.orderNumber}</div>
                            <div className="text-[11px] text-slate-500">{rec.lostDate}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-[#990000] border border-rose-200 text-[11px] font-bold">
                              🚨 {lang === 'bn' ? 'লস্ট (কাস্টমার হাতে পায়নি)' : 'LOST (Not Received)'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{rec.productTitle}</div>
                            <div className="text-[11px] text-slate-500">
                              {rec.variant} · {rec.courierName}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                            {rec.quantity}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-[#990000]">
                            {formatBdt(rec.totalLostBdt, lang)}
                          </td>
                          <td className="py-3 px-4 max-w-xs text-slate-700">{rec.note}</td>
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
                                setCustLossDamageTick((t) => t + 1);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                rec.recoveryStatus === 'RECOVERED'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : rec.recoveryStatus === 'PARTIAL'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-rose-50 text-[#990000] border-rose-200'
                              }`}
                            >
                              <option value="UNRECOVERED">
                                {lang === 'bn' ? '❌ রিকভার হয়নি' : 'Unrecovered'}
                              </option>
                              <option value="PARTIAL">
                                {lang === 'bn' ? '⚡ আংশিক রিকভার' : 'Partial'}
                              </option>
                              <option value="RECOVERED">
                                {lang === 'bn' ? '✅ রিকভার হয়েছে' : 'Recovered'}
                              </option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                deleteUnifiedLostRecord(rec.id);
                                setCustLossDamageTick((t) => t + 1);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-500 text-[11px] font-semibold cursor-pointer"
                            >
                              {lang === 'bn' ? 'মুছুন' : 'Delete'}
                            </button>
                          </td>
                        </tr>
                      ))}

                      {customerLossDamage.damageRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 font-mono whitespace-nowrap">
                            <div className="font-bold text-indigo-600">
                              #{rec.orderNumber || 'DMG'}
                            </div>
                            <div className="text-[11px] text-slate-500">{rec.damageDate}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                              ⚠️ {lang === 'bn' ? 'প্রোডাক্ট ড্যামেজ হয়েছে' : 'PRODUCT DAMAGED'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{rec.productTitle}</div>
                            <div className="text-[11px] text-slate-500">
                              {rec.variant} · {rec.damageCategory}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                            {rec.quantity}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-amber-800">
                            {formatBdt(rec.totalDamageBdt, lang)}
                          </td>
                          <td className="py-3 px-4 max-w-xs text-slate-700">{rec.note}</td>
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
                                setCustLossDamageTick((t) => t + 1);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                rec.recoveryStatus === 'RECOVERED'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : rec.recoveryStatus === 'PARTIAL'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-rose-50 text-[#990000] border-rose-200'
                              }`}
                            >
                              <option value="UNRECOVERED">
                                {lang === 'bn' ? '❌ রিকভার হয়নি' : 'Unrecovered'}
                              </option>
                              <option value="PARTIAL">
                                {lang === 'bn' ? '⚡ আংশিক রিকভার' : 'Partial'}
                              </option>
                              <option value="RECOVERED">
                                {lang === 'bn' ? '✅ রিকভার হয়েছে' : 'Recovered'}
                              </option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                deleteUnifiedDamageRecord(rec.id);
                                setCustLossDamageTick((t) => t + 1);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-500 text-[11px] font-semibold cursor-pointer"
                            >
                              {lang === 'bn' ? 'মুছুন' : 'Delete'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          MODAL 1: ADD INTERNAL NOTE
      ============================================================================ */}
      {isNoteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'নতুন অভ্যন্তরীণ নোট যুক্ত করুন' : 'Add Internal Staff Note'}
              </h3>
              <button
                type="button"
                onClick={() => setIsNoteModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddNote} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                </label>
                <select
                  value={newNoteCategory}
                  onChange={(e) => setNewNoteCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="GENERAL">General</option>
                  <option value="DELIVERY_ISSUE">Delivery Issue</option>
                  <option value="SUPPORT">Customer Support</option>
                  <option value="CUSTOMER_PREFERENCE">Customer Preference</option>
                  <option value="FOLLOW_UP">Follow-up Required</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'নোটের বিবরণ' : 'Note Description'}
                </label>
                <textarea
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  rows={4}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: কাস্টমার সন্ধ্যা ৬টার পর ডেলিভারি নিতে চান...'
                      : 'e.g. Customer prefers delivery after 6 PM, verified address...'
                  }
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================================
          MODAL 2: EDIT CUSTOMER DETAILS
      ============================================================================ */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'কাস্টমার প্রোফাইল সম্পাদনা' : 'Edit Customer Profile'}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Full Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Alt Phone (Optional)</label>
                  <input
                    type="text"
                    value={editAltPhone}
                    onChange={(e) => setEditAltPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Default Shipping Address</label>
                <textarea
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  rows={2}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">City Zone</label>
                <select
                  value={editCityZone}
                  onChange={(e) => setEditCityZone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                >
                  <option value="INSIDE_DHAKA">Inside Dhaka (ঢাকা সিটি)</option>
                  <option value="DHAKA_SUBURBS">Dhaka Suburbs (ঢাকা উপশহর / সাভার / গাজীপুর)</option>
                  <option value="OUTSIDE_DHAKA">Outside Dhaka (ঢাকার বাইরে)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {lang === 'bn' ? 'আপডেট করুন' : 'Update Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================================
          MODAL 3: RESTRICT / UNRESTRICT ACCOUNT
      ============================================================================ */}
      {isRestrictModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {customer.accountStatus === 'RESTRICTED'
                    ? lang === 'bn' ? 'কাস্টমার আনরেস্ট্রিক্ট করুন' : 'Unrestrict Customer Account'
                    : lang === 'bn' ? 'কাস্টমার অ্যাকাউন্ট সীমাবদ্ধ করুন' : 'Restrict Customer Account'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {customer.name} ({customer.phone})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              {customer.accountStatus === 'RESTRICTED'
                ? lang === 'bn'
                  ? 'আপনি কি এই কাস্টমারের অ্যাকাউন্ট সীমাবদ্ধতা প্রত্যাহার করতে চান? প্রত্যাহার করলে তিনি স্বাভাবিকভাবে অর্ডার করতে পারবেন।'
                  : 'Are you sure you want to remove restrictions on this account? The customer will be able to place orders normally.'
                : lang === 'bn'
                  ? 'অ্যাকাউন্ট সীমাবদ্ধ করলে এই কাস্টমার আর কোনো ফেক বা নতুন অর্ডার দিতে পারবেন না।'
                  : 'Restricting this account will flag the customer and require admin confirmation before any future orders.'}
            </p>

            {customer.accountStatus !== 'RESTRICTED' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'সীমাবদ্ধ করার কারণ (Reason)' : 'Restriction Reason'}
                </label>
                <input
                  type="text"
                  value={restrictionReason}
                  onChange={(e) => setRestrictionReason(e.target.value)}
                  placeholder="e.g. Repeated fake orders or harassment"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRestrictModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleToggleRestriction}
                className={`px-5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                  customer.accountStatus === 'RESTRICTED'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {customer.accountStatus === 'RESTRICTED'
                  ? lang === 'bn' ? 'হ্যাঁ, আনরেস্ট্রিক্ট করুন' : 'Confirm Unrestrict'
                  : lang === 'bn' ? 'হ্যাঁ, সীমাবদ্ধ করুন' : 'Confirm Restrict'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          MODAL 4: EXPORT REPORT MODAL
      ============================================================================ */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'কাস্টমার ডাটা রিপোর্ট এক্সপোর্ট (CSV)' : 'Export Customer Data Report (CSV)'}
              </h3>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              {lang === 'bn'
                ? 'যে যে সেকশনের তথ্য রিপোর্টে অন্তর্ভুক্ত করতে চান তা নির্বাচন করুন:'
                : 'Select the sections you want to include in the exported CSV report:'}
            </p>

            <div className="space-y-2.5 text-xs">
              {[
                { id: 'profile', label: 'Customer Profile & Metrics Summary' },
                { id: 'orders', label: 'Complete Order History' },
                { id: 'products', label: 'Purchased Products List' },
                { id: 'notes', label: 'Internal Staff Notes' },
              ].map((item) => (
                <label key={item.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(exportSections as any)[item.id]}
                    onChange={(e) =>
                      setExportSections((prev) => ({ ...prev, [item.id]: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-medium text-slate-700">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'ডাউনলোড CSV' : 'Download CSV'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================================
          MODAL 5: ORDER TIMELINE MODAL
      ============================================================================ */}
      {selectedTimelineOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                  ORDER TIMELINE
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  #{selectedTimelineOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTimelineOrder(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-slate-400">Order Amount</div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                    {formatBdt(selectedTimelineOrder.totalAmountBdt, lang)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-400">Status</div>
                  <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold bg-indigo-100 text-indigo-800">
                    {selectedTimelineOrder.orderStatus}
                  </span>
                </div>
              </div>

              {/* Status sequence */}
              <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                <div className="relative">
                  <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-indigo-600 border-2 border-white" />
                  <div className="font-bold text-slate-800">Order Placed</div>
                  <div className="text-slate-400 text-[11px] font-mono">
                    {new Date(selectedTimelineOrder.createdAt).toLocaleString()}
                  </div>
                </div>
                {selectedTimelineOrder.orderStatus !== 'CANCELLED' && (
                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-indigo-600 border-2 border-white" />
                    <div className="font-bold text-slate-800">Order Confirmed & Processing</div>
                    <div className="text-slate-400 text-[11px]">Assigned to store fulfillment</div>
                  </div>
                )}
                {selectedTimelineOrder.orderStatus === 'DELIVERED' && (
                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-emerald-600 border-2 border-white" />
                    <div className="font-bold text-emerald-700">Order Delivered Successfully</div>
                    <div className="text-slate-400 text-[11px]">Customer received parcel via courier</div>
                  </div>
                )}
                {selectedTimelineOrder.orderStatus === 'CANCELLED' && (
                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-red-600 border-2 border-white" />
                    <div className="font-bold text-red-600">Order Cancelled</div>
                    <div className="text-slate-400 text-[11px]">Cancelled by admin or customer request</div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedTimelineOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
