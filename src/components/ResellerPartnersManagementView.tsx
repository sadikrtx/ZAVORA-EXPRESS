import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Package,
  ShoppingBag,
  Truck,
  Wallet,
  RotateCcw,
  FileText,
  MessageSquare,
  BarChart3,
  Download,
  ExternalLink,
  Copy,
  Edit3,
  Eye,
  Trash2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Save,
  ShieldCheck,
  Building2,
  Share2,
  ClipboardList,
  Upload,
  Calendar,
  Ban,
  Play,
} from 'lucide-react';
import { LanguageCode, formatBdt } from '../utils/businessRules';
import {
  PartnerSubTabKey,
  PartnerRecord,
  PartnerProductRecord,
  PartnerOrderRecord,
  PartnerOrderStatus,
  PartnerSettlementRecord,
  PartnerReturnComplaintRecord,
  PartnerDocumentRecord,
  PartnerNoteActivityRecord,
  PartnerCategoryType,
  PartnerStatusType,
  SocialPlatformType,
  PARTNER_CATEGORIES,
  PARTNER_RELATIONSHIP_TYPES,
  BANGLADESH_DISTRICTS,
  createEmptyPartnerDraft,
} from '../types/partner';
import {
  loadResellerPartnerWorkspace,
  saveResellerPartnerWorkspace,
  getDraftStorageKey,
} from '../utils/partnerStore';

interface ResellerPartnersManagementViewProps {
  lang: LanguageCode;
  resellerId: string;
  resellerName?: string;
  storeName?: string;
  activeSubTab: PartnerSubTabKey;
  onSelectSubTab: (subTab: PartnerSubTabKey) => void;
  storeOrders?: any[];
  onShowNotice?: (type: 'success' | 'error', message: string) => void;
}

type ProfileTabKey =
  | 'OVERVIEW'
  | 'BUSINESS'
  | 'SOCIAL'
  | 'PRODUCTS'
  | 'ORDERS'
  | 'FULFILLMENT'
  | 'SETTLEMENTS'
  | 'RETURNS'
  | 'DOCUMENTS'
  | 'NOTES';

const SUBPAGE_META: Array<{
  key: PartnerSubTabKey;
  labelEn: string;
  labelBn: string;
}> = [
  { key: 'partnersOverview', labelEn: '1. Partners Overview', labelBn: '১. পার্টনার্স ওভারভিউ' },
  { key: 'partnersAll', labelEn: '2. All Partners', labelBn: '২. সকল পার্টনার' },
  { key: 'partnersAdd', labelEn: '3. Add New Partner', labelBn: '৩. নতুন পার্টনার যোগ' },
  { key: 'partnersProducts', labelEn: '4. Partner Products', labelBn: '৪. পার্টনার প্রোডাক্টস' },
  { key: 'partnersOrders', labelEn: '5. Partner Orders', labelBn: '৫. পার্টনার অর্ডারস' },
  { key: 'partnersFulfillment', labelEn: '6. Fulfillment & Tracking', labelBn: '৬. ফুলফিলমেন্ট ও ট্র্যাকিং' },
  { key: 'partnersSettlements', labelEn: '7. Payments & Settlements', labelBn: '৭. পেমেন্ট ও সেটেলমেন্ট' },
  { key: 'partnersReturns', labelEn: '8. Returns & Complaints', labelBn: '৮. রিটার্ন ও অভিযোগ' },
  { key: 'partnersDocuments', labelEn: '9. Partner Documents', labelBn: '৯. পার্টনার ডকুমেন্টস' },
  { key: 'partnersNotes', labelEn: '10. Notes & Activity', labelBn: '১০. নোটস ও অ্যাক্টিভিটি' },
  { key: 'partnersReports', labelEn: '11. Reports & Analytics', labelBn: '১১. রিপোর্টস ও অ্যানালিটিক্স' },
];

const SOCIAL_PLATFORMS: SocialPlatformType[] = [
  'Facebook Page',
  'Facebook Profile',
  'TikTok',
  'Instagram',
  'WhatsApp Business',
  'WhatsApp Group/Channel',
  'Telegram',
  'Telegram Channel/Group',
  'YouTube',
  'Website',
  'Other',
];

export const ResellerPartnersManagementView: React.FC<ResellerPartnersManagementViewProps> = ({
  lang,
  resellerId,
  resellerName = 'Reseller Admin',
  storeName = 'Zavora Store',
  activeSubTab,
  onSelectSubTab,
  storeOrders = [],
  onShowNotice,
}) => {
  const effectiveResellerId = resellerId || 'default_reseller';

  // Workspace Data State (Strictly isolated per resellerId)
  const [workspace, setWorkspace] = useState(() =>
    loadResellerPartnerWorkspace(effectiveResellerId)
  );

  // Reload if resellerId changes
  useEffect(() => {
    setWorkspace(loadResellerPartnerWorkspace(effectiveResellerId));
  }, [effectiveResellerId]);

  // Persist on update
  const updateWorkspace = (
    updater: (prev: typeof workspace) => typeof workspace,
    auditLog?: { partnerId: string; partnerBusinessName: string; summary: string }
  ) => {
    setWorkspace((prev) => {
      const next = updater(prev);
      if (auditLog) {
        const auditEntry: PartnerNoteActivityRecord = {
          id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          resellerId: effectiveResellerId,
          partnerId: auditLog.partnerId,
          partnerBusinessName: auditLog.partnerBusinessName,
          entryKind: 'SYSTEM_ACTIVITY',
          category: 'System Audit',
          summary: auditLog.summary,
          createdBy: resellerName,
          createdAt: new Date().toISOString(),
        };
        next.notes = [auditEntry, ...next.notes];
      }
      saveResellerPartnerWorkspace(effectiveResellerId, next);
      return next;
    });
  };

  const notify = (type: 'success' | 'error', message: string) => {
    if (onShowNotice) {
      onShowNotice(type, message);
    }
  };

  // ============================================================================
  // FILTERS & UI STATE
  // ============================================================================
  const [overviewDateFilter, setOverviewDateFilter] = useState<'ALL' | '7D' | '30D' | 'THIS_MONTH'>('ALL');
  const [overviewPartnerFilter, setOverviewPartnerFilter] = useState<string>('ALL');

  // Directory State
  const [dirSearch, setDirSearch] = useState('');
  const [dirCategoryFilter, setDirCategoryFilter] = useState<string>('ALL');
  const [dirBusinessTypeFilter, setDirBusinessTypeFilter] = useState<string>('ALL');
  const [dirStatusFilter, setDirStatusFilter] = useState<string>('ALL');
  const [dirDistrictFilter, setDirDistrictFilter] = useState<string>('ALL');
  const [dirSocialFilter, setDirSocialFilter] = useState<string>('ALL');
  const [dirSortBy, setDirSortBy] = useState<'NEWEST' | 'NAME' | 'ORDERS' | 'PAYABLE'>('NEWEST');
  const [dirViewMode, setDirViewMode] = useState<'TABLE' | 'GRID'>('TABLE');
  const [dirPage, setDirPage] = useState(1);
  const ITEMS_PER_PAGE = 8;

  // Dedicated Partner Profile View State
  const [viewingPartnerId, setViewingPartnerId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<ProfileTabKey>('OVERVIEW');

  // Confirmation Dialog State for Deactivate / Reactivate / Archive
  const [confirmDialog, setConfirmDialog] = useState<{
    partner: PartnerRecord;
    nextStatus: PartnerStatusType;
    title: string;
    message: string;
  } | null>(null);

  // ============================================================================
  // ADD / EDIT PARTNER FORM STATE
  // ============================================================================
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [formSection, setFormSection] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'>('A');
  const [partnerForm, setPartnerForm] = useState<PartnerRecord>(() =>
    createEmptyPartnerDraft(effectiveResellerId, workspace.partners.length + 1)
  );

  // Structured social link builder inside Section B
  const [newSocialPlatform, setNewSocialPlatform] = useState<SocialPlatformType>('Facebook Page');
  const [newSocialAccountName, setNewSocialAccountName] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  const [editingSocialId, setEditingSocialId] = useState<string | null>(null);

  // Initial Note & Initial Document inside Section F & G of Add Partner Form
  const [formInitDocTitle, setFormInitDocTitle] = useState('');
  const [formInitDocType, setFormInitDocType] = useState<PartnerDocumentRecord['documentType']>('Agreement / Contract');
  const [formInitDocExpiry, setFormInitDocExpiry] = useState('');
  const [formInitDocFileName, setFormInitDocFileName] = useState('');

  const [formInitNoteCategory, setFormInitNoteCategory] =
    useState<PartnerNoteActivityRecord['category']>('Discussion Summary');
  const [formInitNoteSummary, setFormInitNoteSummary] = useState('');
  const [formInitNoteAgreedTerms, setFormInitNoteAgreedTerms] = useState('');
  const [formInitNoteFollowUpDate, setFormInitNoteFollowUpDate] = useState('');

  // Load saved form draft if available when entering Add Partner
  const handleLoadDraft = () => {
    try {
      const raw = localStorage.getItem(getDraftStorageKey(effectiveResellerId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.partnerId) {
          setPartnerForm(parsed);
          notify('success', lang === 'bn' ? 'সংরক্ষিত ড্রাফট লোড করা হয়েছে।' : 'Saved partner draft restored.');
          return;
        }
      }
      notify('error', lang === 'bn' ? 'কোনো ড্রাফট পাওয়া যায়নি।' : 'No saved draft found.');
    } catch {
      notify('error', 'Failed to load draft.');
    }
  };

  const handleSaveDraft = () => {
    try {
      const draftData: PartnerRecord = {
        ...partnerForm,
        resellerId: effectiveResellerId,
        status: 'Draft',
      };
      localStorage.setItem(getDraftStorageKey(effectiveResellerId), JSON.stringify(draftData));
      notify(
        'success',
        lang === 'bn'
          ? 'পার্টনার ফর্ম ড্রাফট হিসেবে সংরক্ষণ করা হয়েছে!'
          : 'Partner form saved as draft!'
      );
    } catch {
      notify('error', 'Could not save draft.');
    }
  };

  const startCreateNewPartner = () => {
    setEditingPartnerId(null);
    setPartnerForm(createEmptyPartnerDraft(effectiveResellerId, workspace.partners.length + 1));
    setFormSection('A');
    onSelectSubTab('partnersAdd');
  };

  const startEditPartner = (partner: PartnerRecord) => {
    setEditingPartnerId(partner.id);
    setPartnerForm(JSON.parse(JSON.stringify(partner)));
    setFormSection('A');
    setViewingPartnerId(null);
    onSelectSubTab('partnersAdd');
  };

  // ============================================================================
  // PARTNER FINANCIAL & ORDER METRICS HELPER (100% REAL DATABASE-DRIVEN)
  // ============================================================================
  const partnerMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        productsCount: number;
        activeProductsCount: number;
        ordersCount: number;
        awaitingOrders: number;
        preparingOrders: number;
        shippedOrders: number;
        deliveredOrders: number;
        failedOrReturnedOrders: number;
        totalPayableBdt: number;
        totalPaidBdt: number;
        codRemittedByPartnerBdt: number;
        outstandingPayableBdt: number;
        partnerProfitBdt: number;
      }
    >();

    for (const p of workspace.partners) {
      map.set(p.id, {
        productsCount: 0,
        activeProductsCount: 0,
        ordersCount: 0,
        awaitingOrders: 0,
        preparingOrders: 0,
        shippedOrders: 0,
        deliveredOrders: 0,
        failedOrReturnedOrders: 0,
        totalPayableBdt: 0,
        totalPaidBdt: 0,
        codRemittedByPartnerBdt: 0,
        outstandingPayableBdt: 0,
        partnerProfitBdt: 0,
      });
    }

    for (const prod of workspace.products) {
      const m = map.get(prod.partnerId);
      if (m) {
        m.productsCount += 1;
        if (prod.status === 'Active') m.activeProductsCount += 1;
      }
    }

    for (const ord of workspace.orders) {
      const m = map.get(ord.partnerId);
      if (!m) continue;
      m.ordersCount += 1;
      if (ord.orderStatus === 'Awaiting Acceptance') m.awaitingOrders += 1;
      if (ord.orderStatus === 'Being Prepared' || ord.orderStatus === 'Packed') m.preparingOrders += 1;
      if (ord.orderStatus === 'Shipped') m.shippedOrders += 1;
      if (ord.orderStatus === 'Delivered') {
        m.deliveredOrders += 1;
        m.partnerProfitBdt += ord.netResellerProfitBdt;
      }
      if (ord.orderStatus === 'Failed' || ord.orderStatus === 'Returned') {
        m.failedOrReturnedOrders += 1;
      }
      if (
        ord.orderStatus !== 'Cancelled' &&
        ord.orderStatus !== 'Failed' &&
        ord.orderStatus !== 'Returned'
      ) {
        m.totalPayableBdt += ord.totalPartnerPayableBdt;
      }
    }

    for (const stl of workspace.settlements) {
      const m = map.get(stl.partnerId);
      if (!m || stl.status === 'Pending') continue;
      if (stl.transactionType === 'Payment to Partner') {
        m.totalPaidBdt += stl.amountBdt;
      } else if (stl.transactionType === 'Return Adjustment') {
        m.totalPayableBdt = Math.max(0, m.totalPayableBdt - stl.amountBdt);
      } else if (stl.transactionType === 'COD Remittance from Partner') {
        m.codRemittedByPartnerBdt += stl.amountBdt;
      }
    }

    for (const [, m] of map.entries()) {
      m.outstandingPayableBdt = Math.max(0, m.totalPayableBdt - m.totalPaidBdt);
    }

    return map;
  }, [workspace]);

  // Filtered Overview Metrics (by Date & Partner)
  const overviewMetrics = useMemo(() => {
    const now = new Date();
    const isWithinDate = (isoDate: string) => {
      if (overviewDateFilter === 'ALL' || !isoDate) return true;
      const d = new Date(isoDate);
      if (isNaN(d.getTime())) return true;
      const diffDays = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
      if (overviewDateFilter === '7D') return diffDays <= 7;
      if (overviewDateFilter === '30D') return diffDays <= 30;
      if (overviewDateFilter === 'THIS_MONTH') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    };

    const filteredPartners = workspace.partners.filter(
      (p) => overviewPartnerFilter === 'ALL' || p.id === overviewPartnerFilter
    );
    const partnerIds = new Set(filteredPartners.map((p) => p.id));

    const filteredProducts = workspace.products.filter((pr) => partnerIds.has(pr.partnerId));
    const filteredOrders = workspace.orders.filter(
      (o) => partnerIds.has(o.partnerId) && isWithinDate(o.sentToPartnerAt)
    );
    const filteredSettlements = workspace.settlements.filter(
      (s) => partnerIds.has(s.partnerId) && isWithinDate(s.date)
    );

    const totalPartners = filteredPartners.length;
    const activePartners = filteredPartners.filter((p) => p.status === 'Active').length;
    const inactivePartners = filteredPartners.filter(
      (p) => p.status === 'Inactive' || p.status === 'Archived'
    ).length;
    const pendingVerification = filteredPartners.filter(
      (p) => p.verificationStatus === 'Pending Verification' || p.status === 'Pending Verification'
    ).length;

    const totalPartnerProducts = filteredProducts.length;
    const activePartnerProducts = filteredProducts.filter((p) => p.status === 'Active').length;

    const ordersSent = filteredOrders.length;
    const ordersAwaiting = filteredOrders.filter((o) => o.orderStatus === 'Awaiting Acceptance').length;
    const ordersPreparing = filteredOrders.filter(
      (o) => o.orderStatus === 'Being Prepared' || o.orderStatus === 'Packed'
    ).length;
    const ordersShipped = filteredOrders.filter((o) => o.orderStatus === 'Shipped').length;
    const ordersDelivered = filteredOrders.filter((o) => o.orderStatus === 'Delivered').length;
    const ordersFailedOrReturned = filteredOrders.filter(
      (o) => o.orderStatus === 'Failed' || o.orderStatus === 'Returned'
    ).length;

    const totalPartnerPayablesBdt = filteredOrders
      .filter(
        (o) =>
          o.orderStatus !== 'Cancelled' &&
          o.orderStatus !== 'Failed' &&
          o.orderStatus !== 'Returned'
      )
      .reduce((sum, o) => sum + o.totalPartnerPayableBdt, 0);

    const totalPaymentsMadeBdt = filteredSettlements
      .filter((s) => s.transactionType === 'Payment to Partner' && s.status !== 'Pending')
      .reduce((sum, s) => sum + s.amountBdt, 0);

    const pendingSettlementsBdt = Math.max(0, totalPartnerPayablesBdt - totalPaymentsMadeBdt);

    const partnerRelatedProfitBdt = filteredOrders
      .filter((o) => o.orderStatus === 'Delivered')
      .reduce((sum, o) => sum + o.netResellerProfitBdt, 0);

    return {
      totalPartners,
      activePartners,
      inactivePartners,
      pendingVerification,
      totalPartnerProducts,
      activePartnerProducts,
      ordersSent,
      ordersAwaiting,
      ordersPreparing,
      ordersShipped,
      ordersDelivered,
      ordersFailedOrReturned,
      totalPartnerPayablesBdt,
      totalPaymentsMadeBdt,
      pendingSettlementsBdt,
      partnerRelatedProfitBdt,
    };
  }, [workspace, overviewDateFilter, overviewPartnerFilter]);

  // ============================================================================
  // PARTNER FORM SUBMISSION & SOCIAL LINK HANDLERS
  // ============================================================================
  const handleAddOrUpdateSocialLink = () => {
    if (!newSocialUrl.trim() && !newSocialAccountName.trim()) return;
    const updatedLinks = [...(partnerForm.socialLinks || [])];
    if (editingSocialId) {
      const idx = updatedLinks.findIndex((s) => s.id === editingSocialId);
      if (idx >= 0) {
        updatedLinks[idx] = {
          ...updatedLinks[idx],
          platform: newSocialPlatform,
          accountName: newSocialAccountName.trim() || newSocialPlatform,
          url: newSocialUrl.trim(),
        };
      }
      setEditingSocialId(null);
    } else {
      updatedLinks.push({
        id: `sl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        platform: newSocialPlatform,
        accountName: newSocialAccountName.trim() || newSocialPlatform,
        url: newSocialUrl.trim(),
        isPrimary: updatedLinks.length === 0,
      });
    }
    setPartnerForm({ ...partnerForm, socialLinks: updatedLinks });
    setNewSocialAccountName('');
    setNewSocialUrl('');
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerForm.businessName.trim() || !partnerForm.primaryMobile.trim()) {
      notify(
        'error',
        lang === 'bn'
          ? 'পার্টনারের ব্যবসার নাম এবং প্রধান মোবাইল নম্বর আবশ্যক।'
          : 'Partner Business Name and Primary Mobile Number are required.'
      );
      setFormSection('A');
      return;
    }

    // Auto-collect quick social fields into structured socialLinks if not already present
    const structuredLinks = [...(partnerForm.socialLinks || [])];
    const ensureQuickLink = (platform: SocialPlatformType, name: string, url: string) => {
      if (!url.trim()) return;
      const exists = structuredLinks.some(
        (l) => l.platform === platform && l.url.toLowerCase() === url.trim().toLowerCase()
      );
      if (!exists) {
        structuredLinks.push({
          id: `sl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          platform,
          accountName: name.trim() || platform,
          url: url.trim(),
          isPrimary: structuredLinks.length === 0,
        });
      }
    };

    ensureQuickLink('Facebook Page', partnerForm.facebookPageName, partnerForm.facebookPageUrl);
    ensureQuickLink('Facebook Profile', partnerForm.contactPersonName, partnerForm.facebookProfileUrl);
    ensureQuickLink('TikTok', partnerForm.tiktokUsername, partnerForm.tiktokProfileUrl);
    ensureQuickLink('Instagram', partnerForm.instagramUsername, partnerForm.instagramProfileUrl);
    ensureQuickLink('WhatsApp Group/Channel', 'WhatsApp Channel', partnerForm.whatsappGroupChannelLink);
    ensureQuickLink('Telegram Channel/Group', partnerForm.telegramUsername, partnerForm.telegramChannelGroupLink);
    ensureQuickLink('YouTube', 'YouTube Channel', partnerForm.youtubeChannelUrl);
    ensureQuickLink('Website', partnerForm.businessName, partnerForm.businessWebsiteUrl);

    const finalizedPartner: PartnerRecord = {
      ...partnerForm,
      resellerId: effectiveResellerId,
      status: partnerForm.status === 'Draft' ? 'Active' : partnerForm.status,
      socialLinks: structuredLinks,
      lastActivityAt: new Date().toISOString(),
    };

    updateWorkspace(
      (prev) => {
        const exists = prev.partners.some((p) => p.id === finalizedPartner.id);
        const nextPartners = exists
          ? prev.partners.map((p) => (p.id === finalizedPartner.id ? finalizedPartner : p))
          : [finalizedPartner, ...prev.partners];

        const nextDocs = [...prev.documents];
        if (formInitDocTitle.trim()) {
          nextDocs.unshift({
            id: `pdoc_${Date.now()}`,
            resellerId: effectiveResellerId,
            partnerId: finalizedPartner.id,
            partnerBusinessName: finalizedPartner.businessName,
            title: formInitDocTitle.trim(),
            documentType: formInitDocType,
            fileName: formInitDocFileName || 'partner_document.pdf',
            fileSizeLabel: '240 KB',
            uploadDate: new Date().toISOString().slice(0, 10),
            uploadedBy: resellerName,
            expiryDate: formInitDocExpiry,
            notes: 'Uploaded during partner onboarding',
          });
        }

        const nextNotes = [...prev.notes];
        if (formInitNoteSummary.trim()) {
          nextNotes.unshift({
            id: `pnote_${Date.now()}`,
            resellerId: effectiveResellerId,
            partnerId: finalizedPartner.id,
            partnerBusinessName: finalizedPartner.businessName,
            entryKind: 'MANUAL_NOTE',
            category: formInitNoteCategory,
            summary: formInitNoteSummary.trim(),
            agreedTerms: formInitNoteAgreedTerms.trim(),
            followUpDate: formInitNoteFollowUpDate,
            createdBy: resellerName,
            createdAt: new Date().toISOString(),
          });
        }

        return {
          ...prev,
          partners: nextPartners,
          documents: nextDocs,
          notes: nextNotes,
        };
      },
      {
        partnerId: finalizedPartner.id,
        partnerBusinessName: finalizedPartner.businessName,
        summary: editingPartnerId
          ? `Updated partner profile (${finalizedPartner.partnerId})`
          : `Created new partner (${finalizedPartner.partnerId} - ${finalizedPartner.partnerCategory})`,
      }
    );

    try {
      localStorage.removeItem(getDraftStorageKey(effectiveResellerId));
    } catch {
      // ignore
    }

    setFormInitDocTitle('');
    setFormInitDocFileName('');
    setFormInitDocExpiry('');
    setFormInitNoteSummary('');
    setFormInitNoteAgreedTerms('');
    setFormInitNoteFollowUpDate('');
    setEditingPartnerId(null);

    notify(
      'success',
      lang === 'bn'
        ? `পার্টনার "${finalizedPartner.businessName}" সফলভাবে সংরক্ষিত হয়েছে!`
        : `Partner "${finalizedPartner.businessName}" saved successfully!`
    );
    onSelectSubTab('partnersAll');
  };

  // ============================================================================
  // SUBPAGE 4: ADD / EDIT PARTNER PRODUCT STATE & HANDLER
  // ============================================================================
  const [prodFilterPartnerId, setProdFilterPartnerId] = useState<string>('ALL');
  const [prodSearch, setProdSearch] = useState('');
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProdPartnerId, setNewProdPartnerId] = useState<string>(workspace.partners[0]?.id || '');
  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdPartnerSku, setNewProdPartnerSku] = useState('');
  const [newProdMarketplaceSku, setNewProdMarketplaceSku] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Panjabi');
  const [newProdCostBdt, setNewProdCostBdt] = useState('750');
  const [newProdSellBdt, setNewProdSellBdt] = useState('1290');
  const [newProdPackingBdt, setNewProdPackingBdt] = useState('20');
  const [newProdShippingBdt, setNewProdShippingBdt] = useState('70');
  const [newProdStockStatus, setNewProdStockStatus] =
    useState<PartnerProductRecord['stockStatus']>('In Stock');
  const [newProdStockQty, setNewProdStockQty] = useState('25');
  const [newProdPhotoUrl, setNewProdPhotoUrl] = useState('');
  const [newProdCatalogUrl, setNewProdCatalogUrl] = useState('');
  const [newProdNotes, setNewProdNotes] = useState('');

  const handleSavePartnerProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPartner = workspace.partners.find((p) => p.id === newProdPartnerId) || workspace.partners[0];
    if (!targetPartner || !newProdTitle.trim()) return;

    const record: PartnerProductRecord = {
      id: `pprod_${Date.now()}`,
      resellerId: effectiveResellerId,
      partnerId: targetPartner.id,
      partnerBusinessName: targetPartner.businessName,
      partnerSku: newProdPartnerSku.trim() || `PSKU-${Math.floor(100 + Math.random() * 900)}`,
      marketplaceSku: newProdMarketplaceSku.trim() || `KNX-${Math.floor(1000 + Math.random() * 9000)}`,
      title: newProdTitle.trim(),
      category: newProdCategory.trim() || 'General',
      partnerCostBdt: Number(newProdCostBdt) || 0,
      resellingPriceBdt: Number(newProdSellBdt) || 0,
      packingFeeBdt: Number(newProdPackingBdt) || 0,
      shippingFeeBdt: Number(newProdShippingBdt) || 0,
      stockStatus: newProdStockStatus,
      stockQuantity: Number(newProdStockQty) || 0,
      photoSourceUrl: newProdPhotoUrl.trim(),
      catalogUrl: newProdCatalogUrl.trim(),
      status: 'Active',
      notes: newProdNotes.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };

    updateWorkspace(
      (prev) => ({
        ...prev,
        products: [record, ...prev.products],
      }),
      {
        partnerId: targetPartner.id,
        partnerBusinessName: targetPartner.businessName,
        summary: `Added partner product "${record.title}" (Cost: ৳${record.partnerCostBdt}, Selling: ৳${record.resellingPriceBdt})`,
      }
    );

    setNewProdTitle('');
    setNewProdPartnerSku('');
    setNewProdMarketplaceSku('');
    setNewProdNotes('');
    setShowAddProductModal(false);
    notify('success', lang === 'bn' ? 'পার্টনার প্রোডাক্ট যুক্ত করা হয়েছে!' : 'Partner product added!');
  };

  // ============================================================================
  // SUBPAGE 5 & 6: PARTNER ORDERS & FULFILLMENT STATE & HANDLERS
  // ============================================================================
  const [orderFilterPartnerId, setOrderFilterPartnerId] = useState<string>('ALL');
  const [orderFilterStatus, setOrderFilterStatus] = useState<string>('ALL');
  const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);
  const [ordPartnerId, setOrdPartnerId] = useState<string>(workspace.partners[0]?.id || '');
  const [ordProductId, setOrdProductId] = useState<string>('');
  const [ordStoreOrderNum, setOrdStoreOrderNum] = useState('');
  const [ordQty, setOrdQty] = useState('1');
  const [ordCustomerName, setOrdCustomerName] = useState('');
  const [ordCustomerPhone, setOrdCustomerPhone] = useState('');
  const [ordCustomerAddress, setOrdCustomerAddress] = useState('');
  const [ordCustomerDistrict, setOrdCustomerDistrict] = useState('Dhaka');
  const [ordCodCollectedBy, setOrdCodCollectedBy] =
    useState<PartnerOrderRecord['codCollectedBy']>('ZAVORA / Reseller');
  const [ordCourier, setOrdCourier] = useState('Steadfast Courier');
  const [ordNotes, setOrdNotes] = useState('');

  const handleCreatePartnerOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = workspace.partners.find((p) => p.id === ordPartnerId) || workspace.partners[0];
    if (!partner || !ordCustomerName.trim() || !ordCustomerPhone.trim()) return;

    const partnerProducts = workspace.products.filter((p) => p.partnerId === partner.id);
    const prod =
      partnerProducts.find((p) => p.id === ordProductId) ||
      partnerProducts[0] || {
        id: 'custom_prod',
        title: `${partner.businessName} Supplied Item`,
        partnerSku: partner.productArrangement.partnerProductCodeSku || 'PTN-ITEM',
        partnerCostBdt: partner.productArrangement.defaultProductCostBdt || 700,
        resellingPriceBdt: partner.productArrangement.defaultResellingPriceBdt || 1200,
        packingFeeBdt: partner.productArrangement.defaultHandlingPackingChargeBdt || 20,
        shippingFeeBdt: partner.productArrangement.defaultShippingChargeBdt || 70,
      };

    const quantity = Math.max(1, Number(ordQty) || 1);
    const unitPartnerCostBdt = prod.partnerCostBdt;
    const unitSellingPriceBdt = prod.resellingPriceBdt;
    const packingChargeBdt = (prod.packingFeeBdt || 0) * quantity;
    const shippingChargeBdt = prod.shippingFeeBdt || 70;
    const codHandlingFeeBdt = partner.commercialTerms.codHandlingFeeBdt || 0;

    const totalCustomerCollectableBdt = unitSellingPriceBdt * quantity + shippingChargeBdt;
    const totalPartnerPayableBdt = unitPartnerCostBdt * quantity + packingChargeBdt;
    const netResellerProfitBdt = Math.max(
      0,
      unitSellingPriceBdt * quantity - totalPartnerPayableBdt - codHandlingFeeBdt
    );

    const newOrder: PartnerOrderRecord = {
      id: `pord_${Date.now()}`,
      partnerOrderNumber: `PO-2026-${800 + workspace.orders.length + 1}`,
      storeOrderNumber: ordStoreOrderNum.trim() || `ORD-${9070 + workspace.orders.length}`,
      resellerId: effectiveResellerId,
      partnerId: partner.id,
      partnerBusinessName: partner.businessName,
      partnerProductId: prod.id,
      productTitle: prod.title,
      partnerSku: prod.partnerSku,
      quantity,
      customerName: ordCustomerName.trim(),
      customerPhone: ordCustomerPhone.trim(),
      customerAddress: ordCustomerAddress.trim(),
      customerDistrict: ordCustomerDistrict,
      unitPartnerCostBdt,
      unitSellingPriceBdt,
      packingChargeBdt,
      shippingChargeBdt,
      codHandlingFeeBdt,
      totalCustomerCollectableBdt,
      totalPartnerPayableBdt,
      netResellerProfitBdt,
      codCollectedBy: ordCodCollectedBy,
      orderStatus: 'Awaiting Acceptance',
      courierName: ordCourier,
      trackingNumber: '',
      submissionMethod: partner.fulfillmentResponsibilities.orderSubmissionMethod || 'WhatsApp',
      sentToPartnerAt: new Date().toISOString(),
      fulfillmentNotes: ordNotes.trim(),
    };

    updateWorkspace(
      (prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
      }),
      {
        partnerId: partner.id,
        partnerBusinessName: partner.businessName,
        summary: `Forwarded Order ${newOrder.partnerOrderNumber} (${newOrder.productTitle} x${quantity}) to partner`,
      }
    );

    setOrdCustomerName('');
    setOrdCustomerPhone('');
    setOrdCustomerAddress('');
    setOrdStoreOrderNum('');
    setOrdNotes('');
    setShowCreateOrderModal(false);
    notify(
      'success',
      lang === 'bn'
        ? `অর্ডার ${newOrder.partnerOrderNumber} পার্টনারের কাছে পাঠানো হয়েছে!`
        : `Order ${newOrder.partnerOrderNumber} assigned to partner!`
    );
  };

  const handleUpdateOrderStatus = (
    order: PartnerOrderRecord,
    nextStatus: PartnerOrderStatus,
    trackingNum?: string,
    courier?: string
  ) => {
    const nowIso = new Date().toISOString();
    updateWorkspace(
      (prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                orderStatus: nextStatus,
                trackingNumber: trackingNum !== undefined ? trackingNum : o.trackingNumber,
                courierName: courier !== undefined ? courier : o.courierName,
                dispatchedAt:
                  nextStatus === 'Shipped' && !o.dispatchedAt ? nowIso : o.dispatchedAt,
                deliveredAt:
                  nextStatus === 'Delivered' && !o.deliveredAt ? nowIso : o.deliveredAt,
              }
            : o
        ),
      }),
      {
        partnerId: order.partnerId,
        partnerBusinessName: order.partnerBusinessName,
        summary: `Order ${order.partnerOrderNumber} status updated to "${nextStatus}"${
          trackingNum ? ` (Tracking: ${trackingNum})` : ''
        }`,
      }
    );
  };

  // ============================================================================
  // SUBPAGE 7: SETTLEMENTS & PAYMENTS HANDLER
  // ============================================================================
  const [stlPartnerId, setStlPartnerId] = useState<string>(workspace.partners[0]?.id || '');
  const [stlType, setStlType] =
    useState<PartnerSettlementRecord['transactionType']>('Payment to Partner');
  const [stlAmountBdt, setStlAmountBdt] = useState('');
  const [stlMethod, setStlMethod] = useState('bKash');
  const [stlRef, setStlRef] = useState('');
  const [stlLinkedOrders, setStlLinkedOrders] = useState('');
  const [stlStatus, setStlStatus] = useState<PartnerSettlementRecord['status']>('Completed');
  const [stlNotes, setStlNotes] = useState('');

  const handleCreateSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = workspace.partners.find((p) => p.id === stlPartnerId) || workspace.partners[0];
    const amt = Number(stlAmountBdt) || 0;
    if (!partner || amt <= 0) return;

    const record: PartnerSettlementRecord = {
      id: `pset_${Date.now()}`,
      settlementCode: `STL-2026-${300 + workspace.settlements.length + 1}`,
      resellerId: effectiveResellerId,
      partnerId: partner.id,
      partnerBusinessName: partner.businessName,
      transactionType: stlType,
      amountBdt: amt,
      paymentMethod: stlMethod,
      referenceNumber: stlRef.trim() || `TRX-${Math.floor(100000 + Math.random() * 900000)}`,
      linkedOrderNumbers: stlLinkedOrders.trim() || 'General Settlement',
      status: stlStatus,
      date: new Date().toISOString().slice(0, 10),
      recordedBy: resellerName,
      notes: stlNotes.trim(),
    };

    updateWorkspace(
      (prev) => ({
        ...prev,
        settlements: [record, ...prev.settlements],
      }),
      {
        partnerId: partner.id,
        partnerBusinessName: partner.businessName,
        summary: `Recorded ${record.transactionType}: ৳${record.amountBdt} via ${record.paymentMethod} (${record.settlementCode})`,
      }
    );

    setStlAmountBdt('');
    setStlRef('');
    setStlLinkedOrders('');
    setStlNotes('');
    notify('success', lang === 'bn' ? 'পেমেন্ট ও সেটেলমেন্ট রেকর্ড সংরক্ষিত হয়েছে!' : 'Settlement recorded!');
  };

  // ============================================================================
  // SUBPAGE 8: RETURNS & COMPLAINTS HANDLER
  // ============================================================================
  const [retPartnerId, setRetPartnerId] = useState<string>(workspace.partners[0]?.id || '');
  const [retOrderNum, setRetOrderNum] = useState('');
  const [retProductTitle, setRetProductTitle] = useState('');
  const [retIssueType, setRetIssueType] =
    useState<PartnerReturnComplaintRecord['issueType']>('Product Return');
  const [retResponsibility, setRetResponsibility] =
    useState<PartnerReturnComplaintRecord['costResponsibility']>('Partner');
  const [retImpactBdt, setRetImpactBdt] = useState('0');
  const [retNotes, setRetNotes] = useState('');

  const handleCreateReturnCase = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = workspace.partners.find((p) => p.id === retPartnerId) || workspace.partners[0];
    if (!partner || !retProductTitle.trim()) return;

    const record: PartnerReturnComplaintRecord = {
      id: `pret_${Date.now()}`,
      caseNumber: `CMP-2026-${100 + workspace.returns.length + 1}`,
      resellerId: effectiveResellerId,
      partnerId: partner.id,
      partnerBusinessName: partner.businessName,
      partnerOrderNumber: retOrderNum.trim() || 'N/A',
      productTitle: retProductTitle.trim(),
      issueType: retIssueType,
      costResponsibility: retResponsibility,
      financialImpactBdt: Number(retImpactBdt) || 0,
      status: 'Open',
      reportedDate: new Date().toISOString().slice(0, 10),
      resolutionNotes: retNotes.trim(),
    };

    updateWorkspace(
      (prev) => ({
        ...prev,
        returns: [record, ...prev.returns],
      }),
      {
        partnerId: partner.id,
        partnerBusinessName: partner.businessName,
        summary: `Logged ${record.issueType} (${record.caseNumber}) for ${record.productTitle}`,
      }
    );

    setRetOrderNum('');
    setRetProductTitle('');
    setRetImpactBdt('0');
    setRetNotes('');
    notify('success', lang === 'bn' ? 'রিটার্ন/অভিযোগ কেস লগ করা হয়েছে!' : 'Return/Complaint case logged!');
  };

  // ============================================================================
  // SUBPAGE 9: DOCUMENTS HANDLER
  // ============================================================================
  const [docPartnerId, setDocPartnerId] = useState<string>(workspace.partners[0]?.id || '');
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<PartnerDocumentRecord['documentType']>('Agreement / Contract');
  const [docFileName, setDocFileName] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docNotes, setDocNotes] = useState('');

  const handleCreateDocument = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = workspace.partners.find((p) => p.id === docPartnerId) || workspace.partners[0];
    if (!partner || !docTitle.trim()) return;

    const record: PartnerDocumentRecord = {
      id: `pdoc_${Date.now()}`,
      resellerId: effectiveResellerId,
      partnerId: partner.id,
      partnerBusinessName: partner.businessName,
      title: docTitle.trim(),
      documentType: docType,
      fileName: docFileName.trim() || `${docTitle.trim().toLowerCase().replace(/\s+/g, '_')}.pdf`,
      fileSizeLabel: '340 KB',
      externalPrivateReference: `Vault #DOC-${Math.floor(1000 + Math.random() * 9000)}`,
      uploadDate: new Date().toISOString().slice(0, 10),
      uploadedBy: resellerName,
      expiryDate: docExpiry,
      notes: docNotes.trim(),
    };

    updateWorkspace(
      (prev) => ({
        ...prev,
        documents: [record, ...prev.documents],
      }),
      {
        partnerId: partner.id,
        partnerBusinessName: partner.businessName,
        summary: `Uploaded private partner document "${record.title}" (${record.documentType})`,
      }
    );

    setDocTitle('');
    setDocFileName('');
    setDocExpiry('');
    setDocNotes('');
    notify('success', lang === 'bn' ? 'ডকুমেন্ট সংরক্ষিত হয়েছে!' : 'Document uploaded & secured!');
  };

  // ============================================================================
  // SUBPAGE 10: NOTES & ACTIVITY HANDLER
  // ============================================================================
  const [notePartnerId, setNotePartnerId] = useState<string>(workspace.partners[0]?.id || '');
  const [noteCategory, setNoteCategory] =
    useState<PartnerNoteActivityRecord['category']>('Discussion Summary');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteAgreedTerms, setNoteAgreedTerms] = useState('');
  const [noteFollowUpDate, setNoteFollowUpDate] = useState('');

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = workspace.partners.find((p) => p.id === notePartnerId) || workspace.partners[0];
    if (!partner || !noteSummary.trim()) return;

    const record: PartnerNoteActivityRecord = {
      id: `pnote_${Date.now()}`,
      resellerId: effectiveResellerId,
      partnerId: partner.id,
      partnerBusinessName: partner.businessName,
      entryKind: 'MANUAL_NOTE',
      category: noteCategory,
      summary: noteSummary.trim(),
      agreedTerms: noteAgreedTerms.trim(),
      followUpDate: noteFollowUpDate,
      createdBy: resellerName,
      createdAt: new Date().toISOString(),
    };

    updateWorkspace((prev) => ({
      ...prev,
      notes: [record, ...prev.notes],
    }));

    setNoteSummary('');
    setNoteAgreedTerms('');
    setNoteFollowUpDate('');
    notify('success', lang === 'bn' ? 'প্রাইভেট নোট সংরক্ষিত হয়েছে!' : 'Internal note recorded!');
  };

  // ============================================================================
  // FILTERED & SORTED PARTNERS DIRECTORY
  // ============================================================================
  const filteredDirectoryPartners = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    const list = workspace.partners.filter((p) => {
      if (dirCategoryFilter !== 'ALL' && p.partnerCategory !== dirCategoryFilter) return false;
      if (dirBusinessTypeFilter !== 'ALL' && p.businessType !== dirBusinessTypeFilter) return false;
      if (dirStatusFilter !== 'ALL' && p.status !== dirStatusFilter) return false;
      if (dirDistrictFilter !== 'ALL' && p.district !== dirDistrictFilter) return false;
      if (dirSocialFilter !== 'ALL') {
        const hasPlatform = p.socialLinks.some((s) =>
          s.platform.toLowerCase().includes(dirSocialFilter.toLowerCase())
        );
        if (!hasPlatform) return false;
      }
      if (!q) return true;
      const inSocial = p.socialLinks.some(
        (s) => s.accountName.toLowerCase().includes(q) || s.url.toLowerCase().includes(q)
      );
      return (
        p.partnerId.toLowerCase().includes(q) ||
        p.businessName.toLowerCase().includes(q) ||
        p.contactPersonName.toLowerCase().includes(q) ||
        p.primaryMobile.toLowerCase().includes(q) ||
        p.facebookPageName.toLowerCase().includes(q) ||
        inSocial
      );
    });

    list.sort((a, b) => {
      if (dirSortBy === 'NAME') return a.businessName.localeCompare(b.businessName);
      if (dirSortBy === 'ORDERS') {
        return (
          (partnerMetricsMap.get(b.id)?.ordersCount || 0) -
          (partnerMetricsMap.get(a.id)?.ordersCount || 0)
        );
      }
      if (dirSortBy === 'PAYABLE') {
        return (
          (partnerMetricsMap.get(b.id)?.outstandingPayableBdt || 0) -
          (partnerMetricsMap.get(a.id)?.outstandingPayableBdt || 0)
        );
      }
      return b.dateAdded.localeCompare(a.dateAdded);
    });

    return list;
  }, [
    workspace.partners,
    dirSearch,
    dirCategoryFilter,
    dirBusinessTypeFilter,
    dirStatusFilter,
    dirDistrictFilter,
    dirSocialFilter,
    dirSortBy,
    partnerMetricsMap,
  ]);

  const totalDirPages = Math.max(1, Math.ceil(filteredDirectoryPartners.length / ITEMS_PER_PAGE));
  const paginatedPartners = filteredDirectoryPartners.slice(
    (dirPage - 1) * ITEMS_PER_PAGE,
    dirPage * ITEMS_PER_PAGE
  );

  // Export CSV helper
  const handleExportPartnersCsv = () => {
    const headers = [
      'Partner ID',
      'Business Name',
      'Contact Person',
      'Mobile',
      'Category',
      'District',
      'Status',
      'Verification',
      'Products',
      'Orders',
      'Outstanding Payable (BDT)',
    ];
    const rows = filteredDirectoryPartners.map((p) => {
      const m = partnerMetricsMap.get(p.id);
      return [
        p.partnerId,
        `"${p.businessName.replace(/"/g, '""')}"`,
        `"${p.contactPersonName.replace(/"/g, '""')}"`,
        p.primaryMobile,
        p.partnerCategory,
        p.district,
        p.status,
        p.verificationStatus,
        m?.productsCount || 0,
        m?.ordersCount || 0,
        m?.outstandingPayableBdt || 0,
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `zavora_partners_${effectiveResellerId}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const viewingPartner = useMemo(
    () => workspace.partners.find((p) => p.id === viewingPartnerId) || null,
    [workspace.partners, viewingPartnerId]
  );

  // ============================================================================
  // RENDER DEDICATED PARTNER PROFILE (10 TABS) WHEN A PARTNER IS SELECTED
  // ============================================================================
  if (viewingPartner) {
    const pm = partnerMetricsMap.get(viewingPartner.id);
    const pProducts = workspace.products.filter((pr) => pr.partnerId === viewingPartner.id);
    const pOrders = workspace.orders.filter((o) => o.partnerId === viewingPartner.id);
    const pSettlements = workspace.settlements.filter((s) => s.partnerId === viewingPartner.id);
    const pReturns = workspace.returns.filter((r) => r.partnerId === viewingPartner.id);
    const pDocs = workspace.documents.filter((d) => d.partnerId === viewingPartner.id);
    const pNotes = workspace.notes.filter((n) => n.partnerId === viewingPartner.id);

    const profileTabs: Array<{ key: ProfileTabKey; label: string }> = [
      { key: 'OVERVIEW', label: lang === 'bn' ? 'ওভারভিউ' : 'Overview' },
      { key: 'BUSINESS', label: lang === 'bn' ? 'ব্যবসায়িক তথ্য' : 'Business Info' },
      { key: 'SOCIAL', label: lang === 'bn' ? `সোশ্যাল মিডিয়া (${viewingPartner.socialLinks.length})` : `Social Media (${viewingPartner.socialLinks.length})` },
      { key: 'PRODUCTS', label: lang === 'bn' ? `প্রোডাক্টস (${pProducts.length})` : `Products (${pProducts.length})` },
      { key: 'ORDERS', label: lang === 'bn' ? `অর্ডারস (${pOrders.length})` : `Orders (${pOrders.length})` },
      { key: 'FULFILLMENT', label: lang === 'bn' ? 'ফুলফিলমেন্ট ও ট্র্যাকিং' : 'Fulfillment & Tracking' },
      { key: 'SETTLEMENTS', label: lang === 'bn' ? `পেমেন্ট ও সেটেলমেন্ট (${pSettlements.length})` : `Payments & Settlements (${pSettlements.length})` },
      { key: 'RETURNS', label: lang === 'bn' ? `রিটার্ন ও অভিযোগ (${pReturns.length})` : `Returns & Complaints (${pReturns.length})` },
      { key: 'DOCUMENTS', label: lang === 'bn' ? `ডকুমেন্টস (${pDocs.length})` : `Documents (${pDocs.length})` },
      { key: 'NOTES', label: lang === 'bn' ? `নোটস ও হিস্ট্রি (${pNotes.length})` : `Notes & Activity (${pNotes.length})` },
    ];

    return (
      <div className="space-y-6" data-testid="partner-profile-view">
        {/* Top Profile Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewingPartnerId(null)}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === 'bn' ? 'সকল পার্টনারে ফিরুন' : 'Back to Partners'}</span>
              </button>
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>{viewingPartner.partnerId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{viewingPartner.partnerCategory}</span>
                  <span aria-hidden="true">·</span>
                  <span>{viewingPartner.status}</span>
                  <span aria-hidden="true">·</span>
                  <span>{viewingPartner.verificationStatus}</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  {viewingPartner.businessName}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startEditPartner(viewingPartner)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'প্রোফাইল এডিট' : 'Edit Partner'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewingPartnerId(null);
                  setNewProdPartnerId(viewingPartner.id);
                  setShowAddProductModal(true);
                  onSelectSubTab('partnersProducts');
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'প্রোডাক্ট যোগ' : 'Add Product'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewingPartnerId(null);
                  setOrdPartnerId(viewingPartner.id);
                  setShowCreateOrderModal(true);
                  onSelectSubTab('partnersOrders');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#990000] hover:bg-[#800000] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'অর্ডার পাঠান' : 'Assign Order'}</span>
              </button>
            </div>
          </div>

          {/* 10 Profile Sub-Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100">
            {profileTabs.map((tItem) => (
              <button
                key={tItem.key}
                type="button"
                onClick={() => setProfileTab(tItem.key)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  profileTab === tItem.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tItem.label}
              </button>
            ))}
          </div>
        </div>

        {/* Profile Tab 1: OVERVIEW */}
        {profileTab === 'OVERVIEW' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Linked Products</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {pm?.productsCount || 0}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Assigned Orders (Delivered)</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {pm?.ordersCount || 0} ({pm?.deliveredOrders || 0})
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Outstanding Payable</div>
                <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                  {formatBdt(pm?.outstandingPayableBdt || 0, lang)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">Realized Net Profit</div>
                <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                  {formatBdt(pm?.partnerProfitBdt || 0, lang)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-slate-900">Contact & Location Summary</h3>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>Contact Person:</div>
                  <div className="font-semibold text-slate-900">{viewingPartner.contactPersonName}</div>
                  <div>Primary Phone:</div>
                  <div className="font-mono font-semibold text-slate-900">{viewingPartner.primaryMobile}</div>
                  <div>WhatsApp:</div>
                  <div className="font-mono text-slate-900">{viewingPartner.whatsappNumber || '—'}</div>
                  <div>Address:</div>
                  <div className="text-slate-900">
                    {viewingPartner.businessAddress}, {viewingPartner.upazilaArea}, {viewingPartner.district}
                  </div>
                  <div>Relationship Type:</div>
                  <div className="font-semibold text-slate-900">
                    {viewingPartner.productArrangement.relationshipType}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-slate-900">Commercial & Settlement Summary</h3>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>Default Transfer Cost:</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {formatBdt(viewingPartner.commercialTerms.agreedPurchaseCostBdt, lang)}
                  </div>
                  <div>Payment Method & Cycle:</div>
                  <div className="font-semibold text-slate-900">
                    {viewingPartner.commercialTerms.paymentMethod} · {viewingPartner.commercialTerms.paymentFrequency}
                  </div>
                  <div>Preferred Courier:</div>
                  <div className="text-slate-900">
                    {viewingPartner.fulfillmentResponsibilities.preferredCourierService}
                  </div>
                  <div>Total Paid to Date:</div>
                  <div className="font-mono font-semibold text-emerald-700">
                    {formatBdt(pm?.totalPaidBdt || 0, lang)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Profile Tab 2: BUSINESS INFORMATION */}
        {profileTab === 'BUSINESS' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Basic & Operational Arrangement</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-slate-500">Business Type</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{viewingPartner.businessType}</div>
                </div>
                <div>
                  <div className="text-slate-500">Partner Category</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{viewingPartner.partnerCategory}</div>
                </div>
                <div>
                  <div className="text-slate-500">Relationship Type</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {viewingPartner.productArrangement.relationshipType}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Categories Supplied</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {viewingPartner.productArrangement.productCategoriesSupplied || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Return Policy</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {viewingPartner.productArrangement.returnPolicy || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Warranty Policy</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {viewingPartner.productArrangement.warrantyPolicy || '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 mb-2">Business Description & Quality Notes</h3>
              <p className="text-slate-700 leading-relaxed">{viewingPartner.businessDescription || '—'}</p>
              {viewingPartner.productArrangement.productQualityNotes && (
                <p className="text-slate-600 mt-2">
                  <strong>Quality Notes:</strong> {viewingPartner.productArrangement.productQualityNotes}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Profile Tab 3: SOCIAL MEDIA */}
        {profileTab === 'SOCIAL' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Linked Social Media & Online Channels</h3>
            {viewingPartner.socialLinks.length === 0 ? (
              <div className="text-slate-500 py-6 text-center">No structured social links added yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {viewingPartner.socialLinks.map((sl) => (
                  <div key={sl.id} className="p-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {sl.platform} · {sl.accountName}
                      </div>
                      <div className="font-mono text-slate-500 mt-0.5">{sl.url}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(sl.url);
                          notify('success', 'Copied link!');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                      {sl.url.startsWith('http') && (
                        <a
                          href={sl.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile Tab 4: PRODUCTS */}
        {profileTab === 'PRODUCTS' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Product Title</th>
                    <th className="py-3 px-4 font-semibold">Partner SKU</th>
                    <th className="py-3 px-4 font-semibold text-right">Partner Cost</th>
                    <th className="py-3 px-4 font-semibold text-right">Selling Price</th>
                    <th className="py-3 px-4 font-semibold">Stock Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pProducts.map((pr) => (
                    <tr key={pr.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{pr.title}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{pr.partnerSku}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatBdt(pr.partnerCostBdt, lang)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatBdt(pr.resellingPriceBdt, lang)}
                      </td>
                      <td className="py-3 px-4">
                        {pr.stockStatus} ({pr.stockQuantity})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Profile Tab 5 & 6: ORDERS & FULFILLMENT */}
        {(profileTab === 'ORDERS' || profileTab === 'FULFILLMENT') && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Order #</th>
                    <th className="py-3 px-4 font-semibold">Product & Qty</th>
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Courier & Tracking</th>
                    <th className="py-3 px-4 font-semibold text-right">Partner Payable</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {ord.partnerOrderNumber}
                      </td>
                      <td className="py-3 px-4">
                        {ord.productTitle} (x{ord.quantity})
                      </td>
                      <td className="py-3 px-4">
                        {ord.customerName} · <span className="font-mono">{ord.customerPhone}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {ord.courierName} · {ord.trackingNumber || 'Pending'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                        {formatBdt(ord.totalPartnerPayableBdt, lang)}
                      </td>
                      <td className="py-3 px-4 font-semibold">{ord.orderStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Profile Tab 7: SETTLEMENTS */}
        {profileTab === 'SETTLEMENTS' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Code & Date</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Method & Ref</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pSettlements.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-mono">
                        {s.settlementCode} · {s.date}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.transactionType}</td>
                      <td className="py-3 px-4 font-mono">
                        {s.paymentMethod} ({s.referenceNumber})
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                        {formatBdt(s.amountBdt, lang)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Profile Tab 8: RETURNS */}
        {profileTab === 'RETURNS' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Case #</th>
                    <th className="py-3 px-4 font-semibold">Order & Product</th>
                    <th className="py-3 px-4 font-semibold">Issue Type</th>
                    <th className="py-3 px-4 font-semibold">Cost Responsibility</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pReturns.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-mono font-bold">{r.caseNumber}</td>
                      <td className="py-3 px-4">
                        {r.partnerOrderNumber} · {r.productTitle}
                      </td>
                      <td className="py-3 px-4 font-semibold">{r.issueType}</td>
                      <td className="py-3 px-4">{r.costResponsibility}</td>
                      <td className="py-3 px-4 font-semibold">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Profile Tab 9: DOCUMENTS */}
        {profileTab === 'DOCUMENTS' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Document Title</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Upload Date</th>
                    <th className="py-3 px-4 font-semibold">Expiry Date</th>
                    <th className="py-3 px-4 font-semibold">File Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pDocs.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{d.title}</td>
                      <td className="py-3 px-4">{d.documentType}</td>
                      <td className="py-3 px-4 font-mono">{d.uploadDate}</td>
                      <td className="py-3 px-4 font-mono">{d.expiryDate || 'No Expiry'}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{d.fileName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Profile Tab 10: NOTES & ACTIVITY */}
        {profileTab === 'NOTES' && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            {pNotes.map((n) => (
              <div key={n.id} className="p-3.5 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="font-semibold text-slate-800">{n.category}</span>
                  <span className="font-mono text-[11px]">{n.createdAt.slice(0, 16).replace('T', ' ')}</span>
                </div>
                <p className="text-slate-800">{n.summary}</p>
                {n.agreedTerms && (
                  <div className="text-slate-600">
                    <strong>Agreed Terms:</strong> {n.agreedTerms}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="reseller-partners-management-module">
      {/* ======================================================================
          TOP MODULE HEADER & 11-SUBPAGE NAVIGATION BAR
      ====================================================================== */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{storeName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'bn'
                  ? 'রিসেলার-আইসোলেটেড পার্টনার্স ম্যানেজমেন্ট মডিউল'
                  : 'Reseller-Isolated Partners Management'}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">
              {lang === 'bn'
                ? 'পার্টনার্স ম্যানেজমেন্ট ও সাপ্লায়ার ফুলফিলমেন্ট হাব'
                : 'Partners Management & External Seller Hub'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={startCreateNewPartner}
              data-testid="top-add-partner-btn"
              className="px-4 py-2 rounded-xl bg-[#990000] hover:bg-[#800000] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'bn' ? '+ নতুন পার্টনার যোগ করুন' : '+ Add New Partner'}</span>
            </button>
          </div>
        </div>

        {/* 11 Subpage Navigation Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          {SUBPAGE_META.map((item) => (
            <button
              key={item.key}
              type="button"
              data-testid={`partner-subtab-${item.key}`}
              onClick={() => {
                setViewingPartnerId(null);
                onSelectSubTab(item.key);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeSubTab === item.key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {lang === 'bn' ? item.labelBn : item.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* ======================================================================
          SUBPAGE 1: PARTNERS OVERVIEW DASHBOARD (16 REAL SUMMARY CARDS)
      ====================================================================== */}
      {activeSubTab === 'partnersOverview' && (
        <div className="space-y-6" data-testid="partners-overview-dashboard">
          {/* Date & Partner Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-700">
                {lang === 'bn' ? 'সময়কাল ফিল্টার:' : 'Date Range:'}
              </span>
              {(
                [
                  { id: 'ALL', label: lang === 'bn' ? 'সকল সময়' : 'All Time' },
                  { id: '7D', label: lang === 'bn' ? 'গত ৭ দিন' : 'Last 7 Days' },
                  { id: '30D', label: lang === 'bn' ? 'গত ৩০ দিন' : 'Last 30 Days' },
                  { id: 'THIS_MONTH', label: lang === 'bn' ? 'চলতি মাস' : 'This Month' },
                ] as const
              ).map((dBtn) => (
                <button
                  key={dBtn.id}
                  type="button"
                  onClick={() => setOverviewDateFilter(dBtn.id)}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                    overviewDateFilter === dBtn.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {dBtn.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">
                {lang === 'bn' ? 'পার্টনার ফিল্টার:' : 'Filter Partner:'}
              </span>
              <select
                value={overviewPartnerFilter}
                onChange={(e) => setOverviewPartnerFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-800 font-medium"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল পার্টনার' : 'All Partners'}</option>
                {workspace.partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.businessName} ({p.partnerId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 16 Database-Driven Summary Cards Grouped Cleanly */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {[
              {
                label: lang === 'bn' ? 'মোট পার্টনার' : 'Total Partners',
                val: String(overviewMetrics.totalPartners),
                sub: 'Registered external sellers',
              },
              {
                label: lang === 'bn' ? 'সক্রিয় পার্টনার' : 'Active Partners',
                val: String(overviewMetrics.activePartners),
                sub: 'Currently supplying & fulfilling',
              },
              {
                label: lang === 'bn' ? 'নিষ্ক্রিয় পার্টনার' : 'Inactive Partners',
                val: String(overviewMetrics.inactivePartners),
                sub: 'Paused or archived accounts',
              },
              {
                label: lang === 'bn' ? 'ভেরিফিকেশন পেন্ডিং' : 'Pending Verification',
                val: String(overviewMetrics.pendingVerification),
                sub: 'Awaiting document check',
              },
              {
                label: lang === 'bn' ? 'মোট পার্টনার প্রোডাক্ট' : 'Total Partner Products',
                val: String(overviewMetrics.totalPartnerProducts),
                sub: 'Linked catalog items',
              },
              {
                label: lang === 'bn' ? 'সক্রিয় পার্টনার প্রোডাক্ট' : 'Active Partner Products',
                val: String(overviewMetrics.activePartnerProducts),
                sub: 'Available for reselling',
              },
              {
                label: lang === 'bn' ? 'পার্টনারে পাঠানো অর্ডার' : 'Orders Sent to Partners',
                val: String(overviewMetrics.ordersSent),
                sub: 'Total forwarded orders',
              },
              {
                label: lang === 'bn' ? 'অ্যাক্সেপ্টেন্সের অপেক্ষায়' : 'Orders Awaiting Acceptance',
                val: String(overviewMetrics.ordersAwaiting),
                sub: 'Pending partner confirmation',
              },
              {
                label: lang === 'bn' ? 'প্রস্তুতকৃত অর্ডার' : 'Orders Being Prepared',
                val: String(overviewMetrics.ordersPreparing),
                sub: 'Packing in progress',
              },
              {
                label: lang === 'bn' ? 'শিপড অর্ডার' : 'Orders Shipped',
                val: String(overviewMetrics.ordersShipped),
                sub: 'Handed over to courier',
              },
              {
                label: lang === 'bn' ? 'ডেলিভারড অর্ডার' : 'Delivered Orders',
                val: String(overviewMetrics.ordersDelivered),
                sub: 'Completed customer deliveries',
              },
              {
                label: lang === 'bn' ? 'ব্যর্থ বা রিটার্ন অর্ডার' : 'Failed or Returned Orders',
                val: String(overviewMetrics.ordersFailedOrReturned),
                sub: 'Returned or delivery failed',
              },
              {
                label: lang === 'bn' ? 'মোট পার্টনার প্রদেয় (Payables)' : 'Total Partner Payables',
                val: formatBdt(overviewMetrics.totalPartnerPayablesBdt, lang),
                sub: 'Product cost + packing charges',
              },
              {
                label: lang === 'bn' ? 'মোট পরিশোধিত পেমেন্ট' : 'Total Payments Made',
                val: formatBdt(overviewMetrics.totalPaymentsMadeBdt, lang),
                sub: 'Settled to partners',
              },
              {
                label: lang === 'bn' ? 'বকেয়া সেটেলমেন্ট' : 'Pending Settlements',
                val: formatBdt(overviewMetrics.pendingSettlementsBdt, lang),
                sub: 'Outstanding balance due',
              },
              {
                label: lang === 'bn' ? 'পার্টনার অর্ডার মুনাফা' : 'Partner-Related Profit',
                val: formatBdt(overviewMetrics.partnerRelatedProfitBdt, lang),
                sub: 'Realized net profit on delivered',
              },
            ].map((card, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col justify-between min-w-0"
              >
                <div className="text-[11px] sm:text-xs text-slate-500 font-medium leading-snug">{card.label}</div>
                <div className="text-base sm:text-xl font-bold font-mono tabular-nums text-slate-900 mt-1.5 truncate">
                  {card.val}
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 mt-1 leading-tight">{card.sub}</div>
              </div>
            ))}
          </div>

          {/* Order-Status Summary & Recent Partner Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'পার্টনার ভিত্তিক অর্ডার ও বকেয়া সারসংক্ষেপ'
                    : 'Partner Order & Payable Breakdown'}
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectSubTab('partnersAll')}
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
                >
                  {lang === 'bn' ? 'সকল পার্টনার দেখুন →' : 'View Directory →'}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-3 font-semibold">Partner</th>
                      <th className="py-2.5 px-3 font-semibold">Category</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Orders</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Pending Payable</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workspace.partners.map((p) => {
                      const m = partnerMetricsMap.get(p.id);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => {
                                setViewingPartnerId(p.id);
                                setProfileTab('OVERVIEW');
                              }}
                              className="font-semibold text-slate-900 hover:underline text-left cursor-pointer"
                            >
                              {p.businessName}
                            </button>
                            <div className="text-[11px] font-mono text-slate-400">{p.partnerId}</div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{p.partnerCategory}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {m?.ordersCount || 0} ({m?.deliveredOrders || 0} deliv.)
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-amber-700">
                            {formatBdt(m?.outstandingPayableBdt || 0, lang)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                            {formatBdt(m?.partnerProfitBdt || 0, lang)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn' ? 'সাম্প্রতিক পার্টনার অ্যাক্টিভিটি' : 'Recent Partner Activity'}
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectSubTab('partnersNotes')}
                  className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
                >
                  {lang === 'bn' ? 'সকল লগ' : 'All Logs'}
                </button>
              </div>
              <div className="space-y-3 text-xs">
                {workspace.notes.slice(0, 5).map((n) => (
                  <div key={n.id} className="pb-3 border-b border-slate-100 last:border-none">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="font-semibold text-slate-800">{n.partnerBusinessName}</span>
                      <span className="font-mono text-[11px]">{n.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{n.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 2: ALL PARTNERS DIRECTORY (TABLE & CARD VIEW, FILTERS, ACTIONS)
      ====================================================================== */}
      {activeSubTab === 'partnersAll' && (
        <div className="space-y-5" data-testid="partners-directory-view">
          {/* Search, Filters & View Toggle Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:flex-1 min-w-0 sm:min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => {
                    setDirSearch(e.target.value);
                    setDirPage(1);
                  }}
                  placeholder={
                    lang === 'bn'
                      ? 'নাম, পার্টনার আইডি, ফোন, পেজ বা সোশ্যাল লিংক দিয়ে খুঁজুন...'
                      : 'Search by name, Partner ID, phone, page name, or social link...'
                  }
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDirViewMode('TABLE')}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      dirViewMode === 'TABLE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Table View
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirViewMode('GRID')}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      dirViewMode === 'GRID' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Card View
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleExportPartnersCsv}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <select
                value={dirCategoryFilter}
                onChange={(e) => {
                  setDirCategoryFilter(e.target.value);
                  setDirPage(1);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Categories</option>
                {PARTNER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={dirBusinessTypeFilter}
                onChange={(e) => {
                  setDirBusinessTypeFilter(e.target.value);
                  setDirPage(1);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Business Types</option>
                <option value="Proprietorship">Proprietorship</option>
                <option value="Wholesaler & Manufacturer">Wholesaler & Manufacturer</option>
                <option value="Importer & TikTok/Telegram Seller">Importer & TikTok/Telegram Seller</option>
                <option value="Individual Product Owner">Individual Product Owner</option>
                <option value="Partnership">Partnership</option>
                <option value="Limited Company">Limited Company</option>
              </select>

              <select
                value={dirStatusFilter}
                onChange={(e) => {
                  setDirStatusFilter(e.target.value);
                  setDirPage(1);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Archived">Archived</option>
              </select>

              <select
                value={dirDistrictFilter}
                onChange={(e) => {
                  setDirDistrictFilter(e.target.value);
                  setDirPage(1);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Districts</option>
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={dirSocialFilter}
                onChange={(e) => {
                  setDirSocialFilter(e.target.value);
                  setDirPage(1);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Social Platforms</option>
                <option value="Facebook">Facebook</option>
                <option value="TikTok">TikTok</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Telegram">Telegram</option>
                <option value="Instagram">Instagram</option>
                <option value="Website">Website</option>
              </select>

              <select
                value={dirSortBy}
                onChange={(e) => setDirSortBy(e.target.value as any)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white font-semibold"
              >
                <option value="NEWEST">Sort: Newest Added</option>
                <option value="NAME">Sort: Business Name</option>
                <option value="ORDERS">Sort: Most Orders</option>
                <option value="PAYABLE">Sort: Highest Payable</option>
              </select>
            </div>
          </div>

          {/* Directory Table View */}
          {dirViewMode === 'TABLE' ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-3.5 font-semibold">Partner ID & Business</th>
                      <th className="py-3 px-3.5 font-semibold">Contact & Phone</th>
                      <th className="py-3 px-3.5 font-semibold">Type & Category</th>
                      <th className="py-3 px-3.5 font-semibold">Primary Social & Links</th>
                      <th className="py-3 px-3.5 font-semibold text-right">Products / Orders</th>
                      <th className="py-3 px-3.5 font-semibold">Status & Verification</th>
                      <th className="py-3 px-3.5 font-semibold text-right">Outstanding Payable</th>
                      <th className="py-3 px-3.5 font-semibold">Last Activity</th>
                      <th className="py-3 px-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedPartners.map((p) => {
                      const m = partnerMetricsMap.get(p.id);
                      const primarySocial = p.socialLinks[0]?.platform || p.partnerCategory;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3.5">
                            <div className="font-mono text-[11px] text-slate-500">{p.partnerId}</div>
                            <button
                              type="button"
                              onClick={() => {
                                setViewingPartnerId(p.id);
                                setProfileTab('OVERVIEW');
                              }}
                              className="font-bold text-slate-900 hover:text-[#990000] text-left cursor-pointer"
                            >
                              {p.businessName}
                            </button>
                            <div className="text-[11px] text-slate-400">
                              {p.upazilaArea ? `${p.upazilaArea}, ` : ''}
                              {p.district}
                            </div>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-slate-800">{p.contactPersonName}</div>
                            <div className="font-mono text-slate-600">{p.primaryMobile}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-slate-800">{p.partnerCategory}</div>
                            <div className="text-[11px] text-slate-500">{p.businessType}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-medium text-slate-800">{primarySocial}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {p.socialLinks.length} linked account(s)
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono tabular-nums">
                            <div className="font-semibold text-slate-900">
                              {m?.productsCount || 0} Products
                            </div>
                            <div className="text-slate-500">{m?.ordersCount || 0} Orders</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-slate-900">{p.status}</div>
                            <div className="text-[11px] text-slate-500">{p.verificationStatus}</div>
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono tabular-nums font-bold text-amber-700">
                            {formatBdt(m?.outstandingPayableBdt || 0, lang)}
                          </td>
                          <td className="py-3 px-3.5 font-mono text-[11px] text-slate-500">
                            {p.lastActivityAt.slice(0, 10)}
                          </td>
                          <td className="py-3 px-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1 flex-wrap max-w-[210px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setViewingPartnerId(p.id);
                                  setProfileTab('OVERVIEW');
                                }}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditPartner(p)}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setNewProdPartnerId(p.id);
                                  setShowAddProductModal(true);
                                  onSelectSubTab('partnersProducts');
                                }}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                +Product
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOrdPartnerId(p.id);
                                  setShowCreateOrderModal(true);
                                  onSelectSubTab('partnersOrders');
                                }}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                +Order
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setStlPartnerId(p.id);
                                  onSelectSubTab('partnersSettlements');
                                }}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Pay
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setNotePartnerId(p.id);
                                  onSelectSubTab('partnersNotes');
                                }}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                +Note
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextSt: PartnerStatusType =
                                    p.status === 'Active' ? 'Inactive' : 'Active';
                                  setConfirmDialog({
                                    partner: p,
                                    nextStatus: nextSt,
                                    title:
                                      nextSt === 'Inactive'
                                        ? 'Deactivate Partner Account'
                                        : 'Reactivate Partner Account',
                                    message:
                                      nextSt === 'Inactive'
                                        ? `Partners with linked orders (${
                                            m?.ordersCount || 0
                                          }) or financial records cannot be permanently deleted. Confirm deactivating "${
                                            p.businessName
                                          }" while preserving full audit history?`
                                        : `Confirm reactivating "${p.businessName}" for active order forwarding and product supply?`,
                                  });
                                }}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                {p.status === 'Active' ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Directory Responsive Card View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedPartners.map((p) => {
                const m = partnerMetricsMap.get(p.id);
                return (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4 text-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-slate-500 font-mono text-[11px]">
                        <span>
                          {p.partnerId} · {p.partnerCategory}
                        </span>
                        <span className="font-semibold text-slate-800">{p.status}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{p.businessName}</h3>
                      <div className="text-slate-600">
                        {p.contactPersonName} · <span className="font-mono">{p.primaryMobile}</span> ·{' '}
                        {p.district}
                      </div>
                      <div className="pt-2 grid grid-cols-3 gap-2 border-t border-slate-100 text-center font-mono">
                        <div>
                          <div className="text-slate-400 text-[10px]">Products</div>
                          <div className="font-bold text-slate-900">{m?.productsCount || 0}</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[10px]">Orders</div>
                          <div className="font-bold text-slate-900">{m?.ordersCount || 0}</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[10px]">Payable</div>
                          <div className="font-bold text-amber-700">
                            {formatBdt(m?.outstandingPayableBdt || 0, lang)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingPartnerId(p.id);
                          setProfileTab('OVERVIEW');
                        }}
                        className="flex-1 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                      >
                        View Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditPartner(p)}
                        className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Bar */}
          <div className="flex items-center justify-between text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-3">
            <span>
              Showing {paginatedPartners.length} of {filteredDirectoryPartners.length} partner(s)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={dirPage <= 1}
                onClick={() => setDirPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-mono">
                Page {dirPage} / {totalDirPages}
              </span>
              <button
                type="button"
                disabled={dirPage >= totalDirPages}
                onClick={() => setDirPage((p) => Math.min(totalDirPages, p + 1))}
                className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 3: ADD NEW PARTNER / EDIT PARTNER — COMPLETE 7-SECTION FORM
      ====================================================================== */}
      {activeSubTab === 'partnersAdd' && (
        <form
          onSubmit={handleSavePartner}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 text-xs"
          data-testid="add-partner-complete-form"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {editingPartnerId
                  ? lang === 'bn'
                    ? `পার্টনার প্রোফাইল এডিট করুন (${partnerForm.partnerId})`
                    : `Edit Partner (${partnerForm.partnerId})`
                  : lang === 'bn'
                  ? 'নতুন পার্টনার যোগ করুন — সম্পূর্ণ মাল্টি-সেকশন ফর্ম'
                  : 'Add New Partner — Multi-Section Onboarding Form'}
              </h2>
              <p className="text-slate-500 mt-0.5">
                Partner ID: <strong className="font-mono text-slate-900">{partnerForm.partnerId}</strong> ·
                Categories and operational types classify the partner without altering system role permissions.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadDraft}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
              >
                Restore Draft
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="submit"
                data-testid="save-partner-submit-btn"
                className="px-5 py-2 rounded-xl bg-[#990000] hover:bg-[#800000] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{editingPartnerId ? 'Update Partner' : 'Save Partner'}</span>
              </button>
            </div>
          </div>

          {/* 7 Section Navigation Stepper */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-100">
            {(
              [
                { id: 'A', label: 'A. Basic Information' },
                { id: 'B', label: 'B. Social Media & Online Presence' },
                { id: 'C', label: 'C. Business & Product Arrangement' },
                { id: 'D', label: 'D. Order Fulfillment Responsibilities' },
                { id: 'E', label: 'E. Commercial Terms' },
                { id: 'F', label: 'F. Documents & Verification' },
                { id: 'G', label: 'G. Internal Notes & Contact History' },
              ] as const
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setFormSection(sec.id)}
                className={`px-3 py-2 rounded-lg font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  formSection === sec.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {/* SECTION A: BASIC INFORMATION */}
          {formSection === 'A' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">A. Basic Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner ID (Auto-Generated)</label>
                  <input
                    type="text"
                    readOnly
                    value={partnerForm.partnerId}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 font-mono text-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner / Business Name *</label>
                  <input
                    type="text"
                    required
                    data-testid="partner-business-name-input"
                    value={partnerForm.businessName}
                    onChange={(e) => setPartnerForm({ ...partnerForm, businessName: e.target.value })}
                    placeholder="e.g. Dhaka Heritage Looms"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person Name *</label>
                  <input
                    type="text"
                    required
                    value={partnerForm.contactPersonName}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, contactPersonName: e.target.value })
                    }
                    placeholder="e.g. Md. Kamrul Hasan"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business Type</label>
                  <input
                    type="text"
                    value={partnerForm.businessType}
                    onChange={(e) => setPartnerForm({ ...partnerForm, businessType: e.target.value })}
                    placeholder="Proprietorship / Wholesaler / Informal Seller"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Category</label>
                  <select
                    value={partnerForm.partnerCategory}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        partnerCategory: e.target.value as PartnerCategoryType,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {PARTNER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Primary Mobile Number *</label>
                  <input
                    type="text"
                    required
                    data-testid="partner-mobile-input"
                    value={partnerForm.primaryMobile}
                    onChange={(e) => setPartnerForm({ ...partnerForm, primaryMobile: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alternative Mobile Number</label>
                  <input
                    type="text"
                    value={partnerForm.alternativeMobile}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, alternativeMobile: e.target.value })
                    }
                    placeholder="018XXXXXXXX"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={partnerForm.whatsappNumber}
                    onChange={(e) => setPartnerForm({ ...partnerForm, whatsappNumber: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={partnerForm.email}
                    onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                    placeholder="partner@business.bd"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Business Address</label>
                  <input
                    type="text"
                    value={partnerForm.businessAddress}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, businessAddress: e.target.value })
                    }
                    placeholder="Building, Road, Market Name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">District</label>
                  <select
                    value={partnerForm.district}
                    onChange={(e) => setPartnerForm({ ...partnerForm, district: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Upazila / Area</label>
                  <input
                    type="text"
                    value={partnerForm.upazilaArea}
                    onChange={(e) => setPartnerForm({ ...partnerForm, upazilaArea: e.target.value })}
                    placeholder="e.g. Mirpur-10 / Islampur"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={partnerForm.postalCode}
                    onChange={(e) => setPartnerForm({ ...partnerForm, postalCode: e.target.value })}
                    placeholder="1100"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Internal Partner Status</label>
                  <select
                    value={partnerForm.status}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, status: e.target.value as PartnerStatusType })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Pending Verification">Pending Verification</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Verification Status</label>
                  <select
                    value={partnerForm.verificationStatus}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        verificationStatus: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Verified">Verified</option>
                    <option value="Pending Verification">Pending Verification</option>
                    <option value="Unverified">Unverified</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date Added</label>
                  <input
                    type="date"
                    value={partnerForm.dateAdded}
                    onChange={(e) => setPartnerForm({ ...partnerForm, dateAdded: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Business Description</label>
                  <textarea
                    rows={2}
                    value={partnerForm.businessDescription}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, businessDescription: e.target.value })
                    }
                    placeholder="Describe the partner's specialty, warehouse, and product lines..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION B: SOCIAL MEDIA & ONLINE PRESENCE */}
          {formSection === 'B' && (
            <div className="space-y-5">
              <h3 className="text-sm font-bold text-slate-900">B. Social Media & Online Presence</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facebook Profile URL</label>
                  <input
                    type="text"
                    value={partnerForm.facebookProfileUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, facebookProfileUrl: e.target.value })
                    }
                    placeholder="https://facebook.com/profile"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facebook Page Name</label>
                  <input
                    type="text"
                    value={partnerForm.facebookPageName}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, facebookPageName: e.target.value })
                    }
                    placeholder="Official Page Name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Facebook Page URL</label>
                  <input
                    type="text"
                    value={partnerForm.facebookPageUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, facebookPageUrl: e.target.value })
                    }
                    placeholder="https://facebook.com/page"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Additional Facebook Page URLs</label>
                  <input
                    type="text"
                    value={partnerForm.additionalFacebookPageUrls}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, additionalFacebookPageUrls: e.target.value })
                    }
                    placeholder="Secondary FB Page URL"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">TikTok Username</label>
                  <input
                    type="text"
                    value={partnerForm.tiktokUsername}
                    onChange={(e) => setPartnerForm({ ...partnerForm, tiktokUsername: e.target.value })}
                    placeholder="@seller_tiktok"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">TikTok Profile URL</label>
                  <input
                    type="text"
                    value={partnerForm.tiktokProfileUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, tiktokProfileUrl: e.target.value })
                    }
                    placeholder="https://tiktok.com/@seller"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Instagram Username</label>
                  <input
                    type="text"
                    value={partnerForm.instagramUsername}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, instagramUsername: e.target.value })
                    }
                    placeholder="@seller_insta"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Instagram Profile URL</label>
                  <input
                    type="text"
                    value={partnerForm.instagramProfileUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, instagramProfileUrl: e.target.value })
                    }
                    placeholder="https://instagram.com/seller"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp Business Number</label>
                  <input
                    type="text"
                    value={partnerForm.whatsappBusinessNumber}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, whatsappBusinessNumber: e.target.value })
                    }
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp Group / Channel Link</label>
                  <input
                    type="text"
                    value={partnerForm.whatsappGroupChannelLink}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, whatsappGroupChannelLink: e.target.value })
                    }
                    placeholder="https://chat.whatsapp.com/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Telegram Username</label>
                  <input
                    type="text"
                    value={partnerForm.telegramUsername}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, telegramUsername: e.target.value })
                    }
                    placeholder="@telegram_user"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Telegram Channel / Group Link</label>
                  <input
                    type="text"
                    value={partnerForm.telegramChannelGroupLink}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, telegramChannelGroupLink: e.target.value })
                    }
                    placeholder="https://t.me/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">YouTube Channel URL</label>
                  <input
                    type="text"
                    value={partnerForm.youtubeChannelUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, youtubeChannelUrl: e.target.value })
                    }
                    placeholder="https://youtube.com/@..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business Website URL</label>
                  <input
                    type="text"
                    value={partnerForm.businessWebsiteUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, businessWebsiteUrl: e.target.value })
                    }
                    placeholder="https://partnerwebsite.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Other Platform & Profile URL</label>
                  <input
                    type="text"
                    value={partnerForm.otherProfilePageUrl}
                    onChange={(e) =>
                      setPartnerForm({ ...partnerForm, otherProfilePageUrl: e.target.value })
                    }
                    placeholder="Daraz / Bikroy / Other Shop URL"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* Structured Multi-Account Social Records Manager */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="font-bold text-slate-900">
                  Structured Multi-Link Social Records (Add multiple links for the same or different platforms)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <select
                    value={newSocialPlatform}
                    onChange={(e) => setNewSocialPlatform(e.target.value as SocialPlatformType)}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {SOCIAL_PLATFORMS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newSocialAccountName}
                    onChange={(e) => setNewSocialAccountName(e.target.value)}
                    placeholder="Page Name / Handle"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newSocialUrl}
                    onChange={(e) => setNewSocialUrl(e.target.value)}
                    placeholder="https://... or Number"
                    className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddOrUpdateSocialLink}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                  >
                    {editingSocialId ? 'Update Social Record' : '+ Add Social Record'}
                  </button>
                </div>

                {partnerForm.socialLinks.length > 0 && (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {partnerForm.socialLinks.map((sl) => (
                      <div key={sl.id} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-slate-900">{sl.platform}</span> ·{' '}
                          <span>{sl.accountName}</span> ·{' '}
                          <span className="font-mono text-slate-500">{sl.url}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSocialId(sl.id);
                              setNewSocialPlatform(sl.platform);
                              setNewSocialAccountName(sl.accountName);
                              setNewSocialUrl(sl.url);
                            }}
                            className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(sl.url);
                              notify('success', 'Copied link!');
                            }}
                            className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-50"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPartnerForm({
                                ...partnerForm,
                                socialLinks: partnerForm.socialLinks.filter((x) => x.id !== sl.id),
                              })
                            }
                            className="px-2 py-1 rounded border border-slate-200 text-rose-600 hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION C: PARTNER BUSINESS & PRODUCT ARRANGEMENT */}
          {formSection === 'C' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">C. Partner Business & Product Arrangement</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Relationship Type</label>
                  <select
                    value={partnerForm.productArrangement.relationshipType}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          relationshipType: e.target.value as any,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {PARTNER_RELATIONSHIP_TYPES.map((rt) => (
                      <option key={rt} value={rt}>
                        {rt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product Categories Supplied</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.productCategoriesSupplied}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          productCategoriesSupplied: e.target.value,
                        },
                      })
                    }
                    placeholder="Panjabi, Saree, Smartwatches..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product Sourcing Method</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.productSourcingMethod}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          productSourcingMethod: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner&apos;s Product Catalog Link</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.productCatalogLink}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          productCatalogLink: e.target.value,
                        },
                      })
                    }
                    placeholder="Google Drive / WhatsApp Catalog URL"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product Photo Source</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.productPhotoSource}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          productPhotoSource: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product Information Source</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.productInformationSource}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          productInformationSource: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Product Cost (BDT)</label>
                  <input
                    type="number"
                    value={partnerForm.productArrangement.defaultProductCostBdt}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          defaultProductCostBdt: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Reselling Price (BDT)</label>
                  <input
                    type="number"
                    value={partnerForm.productArrangement.defaultResellingPriceBdt}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          defaultResellingPriceBdt: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Packing Charge (BDT)</label>
                  <input
                    type="number"
                    value={partnerForm.productArrangement.defaultHandlingPackingChargeBdt}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          defaultHandlingPackingChargeBdt: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Shipping Charge (BDT)</label>
                  <input
                    type="number"
                    value={partnerForm.productArrangement.defaultShippingChargeBdt}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          defaultShippingChargeBdt: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimated Processing Time</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.estimatedProcessingTime}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          estimatedProcessingTime: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Return & Warranty Policy</label>
                  <input
                    type="text"
                    value={partnerForm.productArrangement.returnPolicy}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        productArrangement: {
                          ...partnerForm.productArrangement,
                          returnPolicy: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION D: ORDER FULFILLMENT RESPONSIBILITIES */}
          {formSection === 'D' && (
            <div className="space-y-5">
              <h3 className="text-sm font-bold text-slate-900">D. Order Fulfillment Responsibilities</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(
                  [
                    ['confirmsIncomingOrders', 'Confirms incoming orders'],
                    ['maintainsProductStock', 'Maintains product stock'],
                    ['packsProducts', 'Packs products'],
                    ['arrangesCourierPickup', 'Arranges courier pickup'],
                    ['providesCourierTrackingNumber', 'Provides courier tracking number'],
                    ['deliversOrdersDirectlyToCustomers', 'Delivers orders directly to customers'],
                    ['handlesCodOrders', 'Handles cash-on-delivery orders'],
                    ['collectsCodMoney', 'Collects COD money'],
                    ['settlesCodCollectionsWithKenax', 'Settles COD collections with ZAVORA Express'],
                    ['handlesReturns', 'Handles returns'],
                    ['handlesReplacementRequests', 'Handles replacement requests'],
                    ['providesWarrantySupport', 'Provides warranty support'],
                    ['providesCustomerSupport', 'Provides customer support'],
                    ['sendsProductPhotosAndUpdatedPrices', 'Sends product photos and updated prices'],
                  ] as const
                ).map(([fieldKey, label]) => (
                  <label
                    key={fieldKey}
                    className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(partnerForm.fulfillmentResponsibilities[fieldKey])}
                      onChange={(e) =>
                        setPartnerForm({
                          ...partnerForm,
                          fulfillmentResponsibilities: {
                            ...partnerForm.fulfillmentResponsibilities,
                            [fieldKey]: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-slate-900"
                    />
                    <span className="font-medium text-slate-800">{label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Preferred Courier Service</label>
                  <input
                    type="text"
                    value={partnerForm.fulfillmentResponsibilities.preferredCourierService}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        fulfillmentResponsibilities: {
                          ...partnerForm.fulfillmentResponsibilities,
                          preferredCourierService: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Submission Method</label>
                  <select
                    value={partnerForm.fulfillmentResponsibilities.orderSubmissionMethod}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        fulfillmentResponsibilities: {
                          ...partnerForm.fulfillmentResponsibilities,
                          orderSubmissionMethod: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Manual WhatsApp / Phone">Manual WhatsApp / Phone</option>
                    <option value="Telegram">Telegram</option>
                    <option value="Google Sheet Shared Log">Google Sheet Shared Log</option>
                    <option value="Partner Website">Partner Website</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Cut-off Time</label>
                  <input
                    type="text"
                    value={partnerForm.fulfillmentResponsibilities.orderCutOffTime}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        fulfillmentResponsibilities: {
                          ...partnerForm.fulfillmentResponsibilities,
                          orderCutOffTime: e.target.value,
                        },
                      })
                    }
                    placeholder="04:00 PM"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION E: COMMERCIAL TERMS */}
          {formSection === 'E' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">E. Commercial Terms</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Agreed Purchase / Partner Cost (BDT)</label>
                  <input
                    type="number"
                    value={partnerForm.commercialTerms.agreedPurchaseCostBdt}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        commercialTerms: {
                          ...partnerForm.commercialTerms,
                          agreedPurchaseCostBdt: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={partnerForm.commercialTerms.paymentMethod}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        commercialTerms: {
                          ...partnerForm.commercialTerms,
                          paymentMethod: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Frequency</label>
                  <select
                    value={partnerForm.commercialTerms.paymentFrequency}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        commercialTerms: {
                          ...partnerForm.commercialTerms,
                          paymentFrequency: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Per Order">Per Order</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Bi-Weekly">Bi-Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Settlement Terms</label>
                  <input
                    type="text"
                    value={partnerForm.commercialTerms.settlementTerms}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        commercialTerms: {
                          ...partnerForm.commercialTerms,
                          settlementTerms: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Return / Refund Responsibility</label>
                  <input
                    type="text"
                    value={partnerForm.commercialTerms.returnRefundResponsibility}
                    onChange={(e) =>
                      setPartnerForm({
                        ...partnerForm,
                        commercialTerms: {
                          ...partnerForm.commercialTerms,
                          returnRefundResponsibility: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION F: DOCUMENTS & VERIFICATION */}
          {formSection === 'F' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">F. Documents & Verification (Private Staff Storage)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Document Title</label>
                  <input
                    type="text"
                    value={formInitDocTitle}
                    onChange={(e) => setFormInitDocTitle(e.target.value)}
                    placeholder="e.g. Trade License / Rate Sheet"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Document Type</label>
                  <select
                    value={formInitDocType}
                    onChange={(e) => setFormInitDocType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Agreement / Contract">Agreement / Contract</option>
                    <option value="Trade License">Trade License</option>
                    <option value="Business Document">Business Document</option>
                    <option value="Product Catalog">Product Catalog</option>
                    <option value="Price List">Price List</option>
                    <option value="Return Policy Document">Return Policy Document</option>
                    <option value="Payment Instructions">Payment Instructions</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select File</label>
                  <input
                    type="file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setFormInitDocFileName(f.name);
                    }}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Optional Expiry Date</label>
                  <input
                    type="date"
                    value={formInitDocExpiry}
                    onChange={(e) => setFormInitDocExpiry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION G: INTERNAL NOTES & CONTACT HISTORY */}
          {formSection === 'G' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                G. Internal Notes & Contact History (Private to Authorized Staff)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Note Category</label>
                  <select
                    value={formInitNoteCategory}
                    onChange={(e) => setFormInitNoteCategory(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Discussion Summary">Discussion Summary</option>
                    <option value="Agreed Terms">Agreed Terms</option>
                    <option value="Product Quality Feedback">Product Quality Feedback</option>
                    <option value="Delivery Performance">Delivery Performance</option>
                    <option value="Payment Discussion">Payment Discussion</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Internal Remark">Internal Remark</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Agreed Terms Summary</label>
                  <input
                    type="text"
                    value={formInitNoteAgreedTerms}
                    onChange={(e) => setFormInitNoteAgreedTerms(e.target.value)}
                    placeholder="Key commercial agreement..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Follow-up Date</label>
                  <input
                    type="date"
                    value={formInitNoteFollowUpDate}
                    onChange={(e) => setFormInitNoteFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Discussion / Internal Remarks</label>
                  <textarea
                    rows={3}
                    value={formInitNoteSummary}
                    onChange={(e) => setFormInitNoteSummary(e.target.value)}
                    placeholder="Record private discussion summary, quality feedback, or negotiation notes..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}
        </form>
      )}

      {/* ======================================================================
          SUBPAGE 4: PARTNER PRODUCTS
      ====================================================================== */}
      {activeSubTab === 'partnersProducts' && (
        <div className="space-y-5" data-testid="partner-products-view">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="text"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Search partner product or SKU..."
                className="px-3 py-2 border border-slate-200 rounded-lg w-64"
              />
              <select
                value={prodFilterPartnerId}
                onChange={(e) => setProdFilterPartnerId(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Partners</option>
                {workspace.partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.businessName}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowAddProductModal(!showAddProductModal)}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
            >
              + Link Partner Product
            </button>
          </div>

          {showAddProductModal && (
            <form
              onSubmit={handleSavePartnerProduct}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
            >
              <h3 className="text-sm font-bold text-slate-900">Link New Partner-Supplied Product</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner *</label>
                  <select
                    value={newProdPartnerId}
                    onChange={(e) => setNewProdPartnerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {workspace.partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.businessName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={newProdTitle}
                    onChange={(e) => setNewProdTitle(e.target.value)}
                    placeholder="Product Name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner SKU</label>
                  <input
                    type="text"
                    value={newProdPartnerSku}
                    onChange={(e) => setNewProdPartnerSku(e.target.value)}
                    placeholder="IHL-PNJ-500"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Cost (BDT) *</label>
                  <input
                    type="number"
                    required
                    value={newProdCostBdt}
                    onChange={(e) => setNewProdCostBdt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reselling Price (BDT) *</label>
                  <input
                    type="number"
                    required
                    value={newProdSellBdt}
                    onChange={(e) => setNewProdSellBdt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Packing Fee (BDT)</label>
                  <input
                    type="number"
                    value={newProdPackingBdt}
                    onChange={(e) => setNewProdPackingBdt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Status</label>
                  <select
                    value={newProdStockStatus}
                    onChange={(e) => setNewProdStockStatus(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="In Stock">In Stock</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                    <option value="Made to Order">Made to Order</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Save Partner Product
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Product & SKU</th>
                    <th className="py-3 px-4 font-semibold">Partner</th>
                    <th className="py-3 px-4 font-semibold text-right">Partner Cost</th>
                    <th className="py-3 px-4 font-semibold text-right">Selling Price</th>
                    <th className="py-3 px-4 font-semibold text-right">Est. Unit Margin</th>
                    <th className="py-3 px-4 font-semibold">Stock Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.products
                    .filter((pr) => prodFilterPartnerId === 'ALL' || pr.partnerId === prodFilterPartnerId)
                    .filter(
                      (pr) =>
                        !prodSearch.trim() ||
                        pr.title.toLowerCase().includes(prodSearch.toLowerCase()) ||
                        pr.partnerSku.toLowerCase().includes(prodSearch.toLowerCase())
                    )
                    .map((pr) => {
                      const estMargin = pr.resellingPriceBdt - pr.partnerCostBdt - pr.packingFeeBdt;
                      return (
                        <tr key={pr.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{pr.title}</div>
                            <div className="font-mono text-[11px] text-slate-500">
                              Partner SKU: {pr.partnerSku} · Store SKU: {pr.marketplaceSku}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">{pr.partnerBusinessName}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {formatBdt(pr.partnerCostBdt, lang)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatBdt(pr.resellingPriceBdt, lang)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                            {formatBdt(estMargin, lang)}
                          </td>
                          <td className="py-3 px-4">
                            {pr.stockStatus} ({pr.stockQuantity})
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setOrdPartnerId(pr.partnerId);
                                setOrdProductId(pr.id);
                                setShowCreateOrderModal(true);
                                onSelectSubTab('partnersOrders');
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                            >
                              Forward Order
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
      )}

      {/* ======================================================================
          SUBPAGE 5: PARTNER ORDERS
      ====================================================================== */}
      {activeSubTab === 'partnersOrders' && (
        <div className="space-y-5" data-testid="partner-orders-view">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <select
                value={orderFilterPartnerId}
                onChange={(e) => setOrderFilterPartnerId(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Partners</option>
                {workspace.partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.businessName}
                  </option>
                ))}
              </select>
              <select
                value={orderFilterStatus}
                onChange={(e) => setOrderFilterStatus(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="ALL">All Order Statuses</option>
                <option value="Awaiting Acceptance">Awaiting Acceptance</option>
                <option value="Being Prepared">Being Prepared</option>
                <option value="Packed">Packed</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Failed">Failed</option>
                <option value="Returned">Returned</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateOrderModal(!showCreateOrderModal)}
              className="px-4 py-2 rounded-xl bg-[#990000] text-white font-semibold cursor-pointer"
            >
              + Assign / Forward Order to Partner
            </button>
          </div>

          {showCreateOrderModal && (
            <form
              onSubmit={handleCreatePartnerOrder}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
            >
              <h3 className="text-sm font-bold text-slate-900">Forward Customer Order to Partner</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Partner *</label>
                  <select
                    value={ordPartnerId}
                    onChange={(e) => {
                      setOrdPartnerId(e.target.value);
                      setOrdProductId('');
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {workspace.partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.businessName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Product</label>
                  <select
                    value={ordProductId}
                    onChange={(e) => setOrdProductId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Default Partner Product --</option>
                    {workspace.products
                      .filter((pr) => pr.partnerId === ordPartnerId)
                      .map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.title} (Cost: ৳{pr.partnerCostBdt})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={ordQty}
                    onChange={(e) => setOrdQty(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Store Order Ref</label>
                  <input
                    type="text"
                    value={ordStoreOrderNum}
                    onChange={(e) => setOrdStoreOrderNum(e.target.value)}
                    placeholder="ORD-9080"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={ordCustomerName}
                    onChange={(e) => setOrdCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Phone *</label>
                  <input
                    type="text"
                    required
                    value={ordCustomerPhone}
                    onChange={(e) => setOrdCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Delivery Address *</label>
                  <input
                    type="text"
                    required
                    value={ordCustomerAddress}
                    onChange={(e) => setOrdCustomerAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">COD Collection Mode</label>
                  <select
                    value={ordCodCollectedBy}
                    onChange={(e) => setOrdCodCollectedBy(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="ZAVORA / Reseller">ZAVORA / Reseller Courier Collects COD</option>
                    <option value="Partner Direct">Partner Collects COD Directly</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateOrderModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#990000] text-white font-semibold cursor-pointer"
                >
                  Send Order to Partner
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-3.5 font-semibold">Partner Order #</th>
                    <th className="py-3 px-3.5 font-semibold">Partner & Product</th>
                    <th className="py-3 px-3.5 font-semibold">Customer</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Customer COD</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Partner Payable</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Reseller Profit</th>
                    <th className="py-3 px-3.5 font-semibold">Order Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.orders
                    .filter((o) => orderFilterPartnerId === 'ALL' || o.partnerId === orderFilterPartnerId)
                    .filter((o) => orderFilterStatus === 'ALL' || o.orderStatus === orderFilterStatus)
                    .map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3.5 font-mono">
                          <div className="font-bold text-slate-900">{ord.partnerOrderNumber}</div>
                          <div className="text-[11px] text-slate-400">Store: {ord.storeOrderNumber}</div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-slate-900">{ord.productTitle} (x{ord.quantity})</div>
                          <div className="text-[11px] text-slate-500">{ord.partnerBusinessName}</div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-medium text-slate-900">{ord.customerName}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {ord.customerPhone} · {ord.customerDistrict}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono tabular-nums">
                          {formatBdt(ord.totalCustomerCollectableBdt, lang)}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono tabular-nums font-semibold text-amber-700">
                          {formatBdt(ord.totalPartnerPayableBdt, lang)}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono tabular-nums font-bold text-emerald-700">
                          {formatBdt(ord.netResellerProfitBdt, lang)}
                        </td>
                        <td className="py-3 px-3.5">
                          <select
                            value={ord.orderStatus}
                            onChange={(e) =>
                              handleUpdateOrderStatus(ord, e.target.value as PartnerOrderStatus)
                            }
                            className="px-2.5 py-1 border border-slate-200 rounded-lg bg-white font-semibold text-slate-800"
                          >
                            <option value="Awaiting Acceptance">Awaiting Acceptance</option>
                            <option value="Being Prepared">Being Prepared</option>
                            <option value="Packed">Packed</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Failed">Failed</option>
                            <option value="Returned">Returned</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 6: FULFILLMENT & TRACKING
      ====================================================================== */}
      {activeSubTab === 'partnersFulfillment' && (
        <div className="space-y-5" data-testid="partner-fulfillment-view">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'bn'
                ? 'কুরিয়ার ডিসপ্যাচ ও ট্র্যাকিং আপডেট বোর্ড'
                : 'Courier Dispatch & Tracking Control Board'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Update courier service, tracking numbers, and delivery statuses for orders fulfilled by partners.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Order #</th>
                    <th className="py-3 px-4 font-semibold">Partner & Customer</th>
                    <th className="py-3 px-4 font-semibold">Courier Service</th>
                    <th className="py-3 px-4 font-semibold">Tracking Number</th>
                    <th className="py-3 px-4 font-semibold">Fulfillment Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {ord.partnerOrderNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{ord.partnerBusinessName}</div>
                        <div className="text-slate-500">
                          To: {ord.customerName} ({ord.customerDistrict})
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={ord.courierName}
                          onChange={(e) =>
                            handleUpdateOrderStatus(ord, ord.orderStatus, ord.trackingNumber, e.target.value)
                          }
                          className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={ord.trackingNumber}
                          placeholder="Enter Courier Tracking ID..."
                          onChange={(e) =>
                            handleUpdateOrderStatus(ord, ord.orderStatus, e.target.value, ord.courierName)
                          }
                          className="px-2.5 py-1 border border-slate-200 rounded-lg font-mono text-xs w-48"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.orderStatus}
                          onChange={(e) =>
                            handleUpdateOrderStatus(ord, e.target.value as PartnerOrderStatus)
                          }
                          className="px-2.5 py-1 border border-slate-200 rounded-lg bg-white font-semibold"
                        >
                          <option value="Awaiting Acceptance">Awaiting Acceptance</option>
                          <option value="Being Prepared">Being Prepared</option>
                          <option value="Packed">Packed</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Failed">Failed</option>
                          <option value="Returned">Returned</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 7: PARTNER PAYMENTS & SETTLEMENTS
      ====================================================================== */}
      {activeSubTab === 'partnersSettlements' && (
        <div className="space-y-6" data-testid="partner-settlements-view">
          <form
            onSubmit={handleCreateSettlement}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Record Partner Payment or Settlement</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Partner *</label>
                <select
                  value={stlPartnerId}
                  onChange={(e) => setStlPartnerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {workspace.partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transaction Type</label>
                <select
                  value={stlType}
                  onChange={(e) => setStlType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Payment to Partner">Payment to Partner</option>
                  <option value="COD Remittance from Partner">COD Remittance from Partner</option>
                  <option value="Return Adjustment">Return Adjustment</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (BDT) *</label>
                <input
                  type="number"
                  required
                  value={stlAmountBdt}
                  onChange={(e) => setStlAmountBdt(e.target.value)}
                  placeholder="1500"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={stlMethod}
                  onChange={(e) => setStlMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">TrxID / Reference</label>
                <input
                  type="text"
                  value={stlRef}
                  onChange={(e) => setStlRef(e.target.value)}
                  placeholder="BKX990123"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Linked Order #</label>
                <input
                  type="text"
                  value={stlLinkedOrders}
                  onChange={(e) => setStlLinkedOrders(e.target.value)}
                  placeholder="PO-2026-801"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Settlement Notes</label>
                <input
                  type="text"
                  value={stlNotes}
                  onChange={(e) => setStlNotes(e.target.value)}
                  placeholder="Weekly settlement note..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Record Settlement Entry
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Settlement Code & Date</th>
                    <th className="py-3 px-4 font-semibold">Partner</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Method & Reference</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount (BDT)</th>
                    <th className="py-3 px-4 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.settlements.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono">
                        <div className="font-bold text-slate-900">{s.settlementCode}</div>
                        <div className="text-slate-400">{s.date}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.partnerBusinessName}</td>
                      <td className="py-3 px-4">{s.transactionType}</td>
                      <td className="py-3 px-4 font-mono">
                        {s.paymentMethod} · {s.referenceNumber}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                        {formatBdt(s.amountBdt, lang)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 8: RETURNS & COMPLAINTS
      ====================================================================== */}
      {activeSubTab === 'partnersReturns' && (
        <div className="space-y-6" data-testid="partner-returns-view">
          <form
            onSubmit={handleCreateReturnCase}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Log Partner Return, Replacement or Complaint</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Partner *</label>
                <select
                  value={retPartnerId}
                  onChange={(e) => setRetPartnerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {workspace.partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Partner Order #</label>
                <input
                  type="text"
                  value={retOrderNum}
                  onChange={(e) => setRetOrderNum(e.target.value)}
                  placeholder="PO-2026-805"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={retProductTitle}
                  onChange={(e) => setRetProductTitle(e.target.value)}
                  placeholder="Product Name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Type</label>
                <select
                  value={retIssueType}
                  onChange={(e) => setRetIssueType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Product Return">Product Return</option>
                  <option value="Replacement Request">Replacement Request</option>
                  <option value="Damaged / Defective Item">Damaged / Defective Item</option>
                  <option value="Wrong Product Sent">Wrong Product Sent</option>
                  <option value="Delayed Dispatch">Delayed Dispatch</option>
                  <option value="Customer Complaint">Customer Complaint</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cost Responsibility</label>
                <select
                  value={retResponsibility}
                  onChange={(e) => setRetResponsibility(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Partner">Partner</option>
                  <option value="ZAVORA / Reseller">ZAVORA / Reseller</option>
                  <option value="Customer">Customer</option>
                  <option value="Shared">Shared</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Financial Impact (BDT)</label>
                <input
                  type="number"
                  value={retImpactBdt}
                  onChange={(e) => setRetImpactBdt(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Resolution / Case Notes</label>
                <input
                  type="text"
                  value={retNotes}
                  onChange={(e) => setRetNotes(e.target.value)}
                  placeholder="Describe defect, return courier status, or replacement plan..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Log Case
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Case # & Date</th>
                    <th className="py-3 px-4 font-semibold">Partner & Order</th>
                    <th className="py-3 px-4 font-semibold">Issue Type</th>
                    <th className="py-3 px-4 font-semibold">Responsibility</th>
                    <th className="py-3 px-4 font-semibold text-right">Impact (BDT)</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.returns.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono">
                        <div className="font-bold text-slate-900">{r.caseNumber}</div>
                        <div className="text-slate-400">{r.reportedDate}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{r.partnerBusinessName}</div>
                        <div className="text-slate-500">
                          {r.partnerOrderNumber} · {r.productTitle}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold">{r.issueType}</td>
                      <td className="py-3 px-4">{r.costResponsibility}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatBdt(r.financialImpactBdt, lang)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={r.status}
                          onChange={(e) =>
                            updateWorkspace((prev) => ({
                              ...prev,
                              returns: prev.returns.map((item) =>
                                item.id === r.id ? { ...item, status: e.target.value as any } : item
                              ),
                            }))
                          }
                          className="px-2.5 py-1 border border-slate-200 rounded-lg bg-white font-semibold"
                        >
                          <option value="Open">Open</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Replacement Sent">Replacement Sent</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 9: PARTNER DOCUMENTS
      ====================================================================== */}
      {activeSubTab === 'partnersDocuments' && (
        <div className="space-y-6" data-testid="partner-documents-view">
          <form
            onSubmit={handleCreateDocument}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Upload Partner Verification or Agreement Document (Private Staff Access Only)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Partner *</label>
                <select
                  value={docPartnerId}
                  onChange={(e) => setDocPartnerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {workspace.partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Trade License / Wholesale Contract"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Agreement / Contract">Agreement / Contract</option>
                  <option value="Trade License">Trade License</option>
                  <option value="Business Document">Business Document</option>
                  <option value="Product Catalog">Product Catalog</option>
                  <option value="Price List">Price List</option>
                  <option value="Return Policy Document">Return Policy Document</option>
                  <option value="Payment Instructions">Payment Instructions</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expiry Date (Optional)</label>
                <input
                  type="date"
                  value={docExpiry}
                  onChange={(e) => setDocExpiry(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Upload & Save Document
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Document Title</th>
                    <th className="py-3 px-4 font-semibold">Partner</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Uploaded</th>
                    <th className="py-3 px-4 font-semibold">Expiry Date</th>
                    <th className="py-3 px-4 font-semibold">File Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.documents.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-slate-900">{d.title}</td>
                      <td className="py-3 px-4 text-slate-700">{d.partnerBusinessName}</td>
                      <td className="py-3 px-4">{d.documentType}</td>
                      <td className="py-3 px-4 font-mono">
                        {d.uploadDate} ({d.uploadedBy})
                      </td>
                      <td className="py-3 px-4 font-mono">{d.expiryDate || '—'}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{d.fileName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 10: PARTNER NOTES & ACTIVITY HISTORY
      ====================================================================== */}
      {activeSubTab === 'partnersNotes' && (
        <div className="space-y-6" data-testid="partner-notes-view">
          <form
            onSubmit={handleCreateNote}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Add Private Partner Note or Contact History (Visible Only to Authorized Staff)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Partner *</label>
                <select
                  value={notePartnerId}
                  onChange={(e) => setNotePartnerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {workspace.partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Discussion Summary">Discussion Summary</option>
                  <option value="Agreed Terms">Agreed Terms</option>
                  <option value="Product Quality Feedback">Product Quality Feedback</option>
                  <option value="Delivery Performance">Delivery Performance</option>
                  <option value="Payment Discussion">Payment Discussion</option>
                  <option value="Complaint">Complaint</option>
                  <option value="Internal Remark">Internal Remark</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Agreed Terms</label>
                <input
                  type="text"
                  value={noteAgreedTerms}
                  onChange={(e) => setNoteAgreedTerms(e.target.value)}
                  placeholder="Optional commercial note..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Follow-up Date</label>
                <input
                  type="date"
                  value={noteFollowUpDate}
                  onChange={(e) => setNoteFollowUpDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block font-semibold text-slate-700 mb-1">Note / Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  placeholder="Write discussion summary, delivery performance note, or internal remark..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Save Private Note
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Complete Partner Notes & Audit Trail</h3>
            <div className="divide-y divide-slate-100">
              {workspace.notes.map((n) => (
                <div key={n.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="font-bold text-slate-900">
                      {n.partnerBusinessName} · <span className="font-normal">{n.category}</span>
                    </span>
                    <span className="font-mono text-[11px]">
                      {n.createdAt.slice(0, 16).replace('T', ' ')} · {n.createdBy}
                    </span>
                  </div>
                  <p className="text-slate-700">{n.summary}</p>
                  {n.agreedTerms && (
                    <div className="text-slate-600">
                      <strong>Agreed Terms:</strong> {n.agreedTerms}
                    </div>
                  )}
                  {n.followUpDate && (
                    <div className="font-mono text-[11px] text-amber-700">
                      Follow-up Date: {n.followUpDate}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUBPAGE 11: PARTNER REPORTS & ANALYTICS
      ====================================================================== */}
      {activeSubTab === 'partnersReports' && (
        <div className="space-y-6" data-testid="partner-reports-view">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'bn'
                  ? 'পার্টনার পারফরম্যান্স, ফুলফিলমেন্ট ও মুনাফা বিশ্লেষণ'
                  : 'Partner Performance, Fulfillment & Profitability Analytics'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Real database-computed metrics comparing delivery completion, return rate, payables, and net profit across all partners.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportPartnersCsv}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Partner Report CSV</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Partner</th>
                    <th className="py-3 px-4 font-semibold">Category & Relationship</th>
                    <th className="py-3 px-4 font-semibold text-right">Products</th>
                    <th className="py-3 px-4 font-semibold text-right">Orders Sent</th>
                    <th className="py-3 px-4 font-semibold text-right">Delivered</th>
                    <th className="py-3 px-4 font-semibold text-right">Failed/Returned</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Payable</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Paid</th>
                    <th className="py-3 px-4 font-semibold text-right">Pending Due</th>
                    <th className="py-3 px-4 font-semibold text-right">Realized Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.partners.map((p) => {
                    const m = partnerMetricsMap.get(p.id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{p.businessName}</div>
                          <div className="font-mono text-[11px] text-slate-400">{p.partnerId}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{p.partnerCategory}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.productArrangement.relationshipType}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {m?.productsCount || 0}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {m?.ordersCount || 0}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {m?.deliveredOrders || 0}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600">
                          {m?.failedOrReturnedOrders || 0}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatBdt(m?.totalPayableBdt || 0, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {formatBdt(m?.totalPaidBdt || 0, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-amber-700">
                          {formatBdt(m?.outstandingPayableBdt || 0, lang)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                          {formatBdt(m?.partnerProfitBdt || 0, lang)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          CONFIRMATION MODAL FOR DEACTIVATION / REACTIVATION (AUDITABLE ARCHIVAL)
      ====================================================================== */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl text-xs">
            <h3 className="text-base font-bold text-slate-900">{confirmDialog.title}</h3>
            <p className="text-slate-600 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDialog.partner;
                  const nextSt = confirmDialog.nextStatus;
                  updateWorkspace(
                    (prev) => ({
                      ...prev,
                      partners: prev.partners.map((p) =>
                        p.id === target.id
                          ? { ...p, status: nextSt, lastActivityAt: new Date().toISOString() }
                          : p
                      ),
                    }),
                    {
                      partnerId: target.id,
                      partnerBusinessName: target.businessName,
                      summary: `Changed partner status to "${nextSt}"`,
                    }
                  );
                  setConfirmDialog(null);
                  notify('success', `Partner status updated to ${nextSt}.`);
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
