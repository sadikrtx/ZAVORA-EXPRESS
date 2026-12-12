/**
 * KenaX BD Marketplace — Product Performance & Analytics Engine
 * Pure, deterministic, database-driven calculation functions.
 * Strictly attributes only the selected product's order-item quantities, revenue,
 * discounts, costs, commissions, and refunds (never full multi-product order totals).
 */

export type DateRangePreset =
  | 'TODAY'
  | 'YESTERDAY'
  | 'LAST_7_DAYS'
  | 'LAST_30_DAYS'
  | 'LAST_90_DAYS'
  | 'THIS_MONTH'
  | 'PREVIOUS_MONTH'
  | 'THIS_YEAR'
  | 'ALL_TIME'
  | 'CUSTOM';

export type ChartInterval = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type ChartMetricKey =
  | 'unitsSold'
  | 'grossRevenueBdt'
  | 'netRevenueBdt'
  | 'ordersCount'
  | 'netProfitBdt'
  | 'avgSellingPriceBdt';

export interface ProductPerformanceFilterState {
  datePreset: DateRangePreset;
  customStartDate?: string;
  customEndDate?: string;
  comparePreviousPeriod?: boolean;
  variant?: string;
  sellerUid?: string;
  orderStatus?: string;
  paymentStatus?: string;
  customerType?: 'ALL' | 'FIRST_TIME' | 'REPEAT';
  salesChannel?: string;
  fulfillmentMethod?: string;
  partnerOrSupplier?: string;
}

export interface PeriodComparisonDelta {
  current: number;
  previous: number;
  absoluteChange: number;
  percentChange: number | null;
  status: 'INCREASE' | 'DECREASE' | 'UNCHANGED' | 'ZERO_TO_POSITIVE' | 'NO_BASELINE';
  labelEn: string;
  labelBn: string;
}

export interface AttributedProductOrderItem {
  orderId: number;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  storeId: number;
  storeName: string;
  storeSlug: string;
  resellerUid: string;
  sellerName: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  district: string;
  cityZone: string;
  variant: string;
  sku: string;
  ownershipType: string;
  fulfillmentMethod: string;
  salesChannel: string;
  partnerOrSupplierName: string;
  quantityOrdered: number;
  unitSellingPriceBdt: number;
  unitRegularPriceBdt: number;
  unitCostPriceBdt: number;
  grossItemSubtotalBdt: number;
  attributedDiscountBdt: number;
  netItemSubtotalBdt: number;
  attributedShippingBdt: number;
  attributedCommissionBdt: number;
  attributedRefundBdt: number;
  realizedItemRevenueBdt: number;
  itemCogsBdt: number;
  itemGrossProfitBdt: number;
  itemNetProfitBdt: number;
  itemProfitMarginPercent: number;
  orderTotalAmountBdt: number;
  isMultiItemOrder: boolean;
  totalItemsInOrder: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus: string;
  courierName: string;
  trackingCode: string;
  returnReason: string | null;
  returnStatus: string | null;
  customerOrderCountForProduct: number;
  isRepeatBuyerForProduct: boolean;
}

export interface VariantPerformanceRow {
  variantName: string;
  sku: string;
  attributesLabel: string;
  sellingPriceBdt: number;
  costPriceBdt: number;
  currentStock: number;
  unitsSold: number;
  ordersCount: number;
  grossRevenueBdt: number;
  netRevenueBdt: number;
  netProfitBdt: number;
  returnedUnits: number;
  returnRatePercent: number;
  viewsCount: number;
  addToCartCount: number;
  conversionRatePercent: number;
}

export interface StockMovementEntry {
  id: string;
  date: string;
  actionType:
    | 'INITIAL_STOCK'
    | 'PURCHASE_RESTOCK'
    | 'ORDER_DEDUCTION'
    | 'CANCELLATION_RESTORE'
    | 'RETURN_RESTORE'
    | 'DAMAGE_WRITE_OFF'
    | 'MANUAL_ADJUSTMENT';
  quantityChange: number;
  previousStock: number;
  newStock: number;
  referenceId: string;
  actorName: string;
  note: string;
}

export interface ProductLifecycleEvent {
  id: string;
  timestamp: string;
  category:
    | 'CREATED'
    | 'EDITED'
    | 'PRICE_CHANGE'
    | 'STOCK_UPDATE'
    | 'STATUS_CHANGE'
    | 'ORDER_PLACED'
    | 'ORDER_DELIVERED'
    | 'ORDER_CANCELLED'
    | 'ORDER_RETURNED'
    | 'REVIEW_SUBMITTED'
    | 'PARTNER_LINKED';
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  actorName: string;
  actorRole: string;
  referenceId?: string;
  oldValue?: string;
  newValue?: string;
}

export interface ProductAlertInsight {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'POSITIVE' | 'INFO';
  code: string;
  titleEn: string;
  titleBn: string;
  explanationEn: string;
  explanationBn: string;
  metricValue: string;
  recommendedActionEn: string;
  recommendedActionBn: string;
  targetTab:
    | 'OVERVIEW'
    | 'SALES_REVENUE'
    | 'ORDERS'
    | 'CUSTOMERS'
    | 'TRAFFIC'
    | 'VARIANTS'
    | 'INVENTORY'
    | 'RETURNS'
    | 'REVIEWS'
    | 'ACTIVITY'
    | 'REPORTS';
}

/**
 * 1. Date Range Windowing & Previous Period Calculation
 */
export function resolveDateRangeBounds(
  preset: DateRangePreset,
  nowInput: Date = new Date(),
  customStart?: string,
  customEnd?: string
): {
  startDate: Date | null;
  endDate: Date | null;
  prevStartDate: Date | null;
  prevEndDate: Date | null;
  durationDays: number;
  labelEn: string;
  labelBn: string;
} {
  const now = new Date(nowInput.getTime());
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  const DAY_MS = 24 * 60 * 60 * 1000;

  if (preset === 'ALL_TIME') {
    return {
      startDate: null,
      endDate: null,
      prevStartDate: null,
      prevEndDate: null,
      durationDays: 30,
      labelEn: 'All Time',
      labelBn: 'সর্বমোট সময় (All Time)',
    };
  }

  let startDate = new Date(startOfToday.getTime());
  let endDate = new Date(endOfToday.getTime());
  let labelEn = 'Last 30 Days';
  let labelBn = 'গত ৩০ দিন';

  switch (preset) {
    case 'TODAY': {
      startDate = startOfToday;
      endDate = endOfToday;
      labelEn = 'Today';
      labelBn = 'আজ';
      break;
    }
    case 'YESTERDAY': {
      startDate = new Date(startOfToday.getTime() - DAY_MS);
      endDate = new Date(endOfToday.getTime() - DAY_MS);
      labelEn = 'Yesterday';
      labelBn = 'গতকাল';
      break;
    }
    case 'LAST_7_DAYS': {
      startDate = new Date(startOfToday.getTime() - 6 * DAY_MS);
      endDate = endOfToday;
      labelEn = 'Last 7 Days';
      labelBn = 'গত ৭ দিন';
      break;
    }
    case 'LAST_30_DAYS': {
      startDate = new Date(startOfToday.getTime() - 29 * DAY_MS);
      endDate = endOfToday;
      labelEn = 'Last 30 Days';
      labelBn = 'গত ৩০ দিন';
      break;
    }
    case 'LAST_90_DAYS': {
      startDate = new Date(startOfToday.getTime() - 89 * DAY_MS);
      endDate = endOfToday;
      labelEn = 'Last 90 Days';
      labelBn = 'গত ৯০ দিন';
      break;
    }
    case 'THIS_MONTH': {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      endDate = endOfToday;
      labelEn = 'This Month';
      labelBn = 'চলতি মাস';
      break;
    }
    case 'PREVIOUS_MONTH': {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      labelEn = 'Previous Month';
      labelBn = 'গত মাস';
      break;
    }
    case 'THIS_YEAR': {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      endDate = endOfToday;
      labelEn = 'This Year';
      labelBn = 'চলতি বছর';
      break;
    }
    case 'CUSTOM': {
      const parsedStart = customStart ? new Date(`${customStart}T00:00:00`) : null;
      const parsedEnd = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null;
      startDate =
        parsedStart && !isNaN(parsedStart.getTime())
          ? parsedStart
          : new Date(startOfToday.getTime() - 29 * DAY_MS);
      endDate =
        parsedEnd && !isNaN(parsedEnd.getTime()) ? parsedEnd : endOfToday;
      if (startDate.getTime() > endDate.getTime()) {
        const tmp = startDate;
        startDate = endDate;
        endDate = tmp;
      }
      labelEn = `${startDate.toISOString().slice(0, 10)} → ${endDate.toISOString().slice(0, 10)}`;
      labelBn = `${startDate.toISOString().slice(0, 10)} → ${endDate.toISOString().slice(0, 10)}`;
      break;
    }
  }

  const spanMs = Math.max(DAY_MS, endDate.getTime() - startDate.getTime() + 1);
  const durationDays = Math.max(1, Math.round(spanMs / DAY_MS));
  const prevEndDate = new Date(startDate.getTime() - 1);
  const prevStartDate = new Date(prevEndDate.getTime() - spanMs + 1);

  return {
    startDate,
    endDate,
    prevStartDate,
    prevEndDate,
    durationDays,
    labelEn,
    labelBn,
  };
}

/**
 * 2. Zero-Baseline Safe Period Comparison Calculator
 */
export function computePeriodComparison(
  currentVal: number,
  previousVal: number
): PeriodComparisonDelta {
  const current = Math.round((Number(currentVal) || 0) * 100) / 100;
  const previous = Math.round((Number(previousVal) || 0) * 100) / 100;
  const absoluteChange = Math.round((current - previous) * 100) / 100;

  if (previous === 0 && current === 0) {
    return {
      current,
      previous,
      absoluteChange: 0,
      percentChange: 0,
      status: 'NO_BASELINE',
      labelEn: '0% (No change vs prior period)',
      labelBn: '০% (পূর্ববর্তী সময়ের সমান)',
    };
  }

  if (previous === 0 && current > 0) {
    return {
      current,
      previous,
      absoluteChange,
      percentChange: null,
      status: 'ZERO_TO_POSITIVE',
      labelEn: `+${current} (New activity vs 0 prior)`,
      labelBn: `+${current} (পূর্ববর্তী ০ থেকে বৃদ্ধি)`,
    };
  }

  if (previous === 0 && current < 0) {
    return {
      current,
      previous,
      absoluteChange,
      percentChange: null,
      status: 'DECREASE',
      labelEn: `${current} (vs 0 prior)`,
      labelBn: `${current} (পূর্ববর্তী ০ এর তুলনায়)`,
    };
  }

  const rawPct = ((current - previous) / Math.abs(previous)) * 100;
  const percentChange = Math.round(rawPct * 10) / 10;

  if (percentChange > 0) {
    return {
      current,
      previous,
      absoluteChange,
      percentChange,
      status: 'INCREASE',
      labelEn: `+${percentChange}% vs previous period`,
      labelBn: `পূর্ববর্তী সময়ের চেয়ে +${percentChange}% বৃদ্ধি`,
    };
  }

  if (percentChange < 0) {
    return {
      current,
      previous,
      absoluteChange,
      percentChange,
      status: 'DECREASE',
      labelEn: `${percentChange}% vs previous period`,
      labelBn: `পূর্ববর্তী সময়ের চেয়ে ${percentChange}% হ্রাস`,
    };
  }

  return {
    current,
    previous,
    absoluteChange: 0,
    percentChange: 0,
    status: 'UNCHANGED',
    labelEn: '0% vs previous period',
    labelBn: 'পূর্ববর্তী সময়ের সমান (০%)',
  };
}

/**
 * 3. Extract Order-Item Level Attributed Records for a Specific Product
 * CRITICAL RULE: When an order contains multiple products, only the selected product's
 * quantity, selling price, proportional discount, cost, and refund are attributed.
 */
export function extractAttributedProductOrderItems(params: {
  product: any;
  orders: any[];
  storesMap?: Map<number, any>;
  usersMap?: Map<string, any>;
  supportTickets?: any[];
}): AttributedProductOrderItem[] {
  const { product, orders, storesMap, usersMap, supportTickets } = params;
  if (!product || !Array.isArray(orders)) return [];

  const targetId = Number(product.id || 0);
  const targetMarketplaceId = Number(
    product.marketplaceProductId || (product.externalProductId ? product.id : 0) || 0
  );
  const targetSku = String(product.sku || '').trim().toLowerCase();
  const isCatalogMaster = Boolean(product.externalProductId && !product.storeId);

  const defaultUnitCost = Number(
    product.privatePurchaseCostBdt ??
      product.wholesaleCostBdt ??
      product.costPriceBdt ??
      0
  );
  const defaultRegularPrice = Number(
    product.compareAtPriceBdt ??
      product.suggestedRetailPriceBdt ??
      product.sellingPriceBdt ??
      0
  );

  // Build support ticket map by order number for return/refund reasons
  const ticketByOrderNum = new Map<string, any>();
  if (Array.isArray(supportTickets)) {
    for (const tk of supportTickets) {
      if (tk && tk.customerOrderNumber) {
        ticketByOrderNum.set(String(tk.customerOrderNumber).trim(), tk);
      }
    }
  }

  const rawEntries: AttributedProductOrderItem[] = [];

  for (const ord of orders) {
    if (!ord) continue;

    let items: any[] = [];
    try {
      items =
        typeof ord.itemsSnapshotJson === 'string'
          ? JSON.parse(ord.itemsSnapshotJson)
          : Array.isArray(ord.items)
          ? ord.items
          : [];
    } catch {
      items = [];
    }
    if (!Array.isArray(items) || items.length === 0) continue;

    let fulfillmentRecords: any[] = [];
    try {
      fulfillmentRecords =
        typeof ord.fulfillmentRecordsJson === 'string'
          ? JSON.parse(ord.fulfillmentRecordsJson)
          : Array.isArray(ord.fulfillmentRecords)
          ? ord.fulfillmentRecords
          : [];
    } catch {
      fulfillmentRecords = [];
    }

    let customerRequest: any = {};
    try {
      customerRequest =
        typeof ord.customerRequestJson === 'string'
          ? JSON.parse(ord.customerRequestJson)
          : ord.customerRequestJson || {};
    } catch {
      customerRequest = {};
    }

    // Calculate total order gross subtotal across all items for proportional discount/shipping/refund attribution
    const orderGrossSubtotal = items.reduce((acc, it) => {
      const q = Math.max(1, Number(it?.quantity) || 1);
      const p = Number(
        it?.unitSellingPriceBdt ?? it?.unitPriceBdt ?? it?.unitPrice ?? it?.sellingPriceBdt ?? 0
      );
      return acc + q * p;
    }, 0);

    const totalItemsCountInOrder = items.reduce(
      (acc, it) => acc + Math.max(1, Number(it?.quantity) || 1),
      0
    );

    for (const item of items) {
      if (!item) continue;
      const itemProdId = Number(
        item.resellerProductId ?? item.productId ?? item.id ?? 0
      );
      const itemMarketplaceId = Number(item.marketplaceProductId ?? 0);
      const itemSku = String(item.sku || '').trim().toLowerCase();

      let matches = false;
      if (isCatalogMaster) {
        matches =
          (targetId > 0 && (itemMarketplaceId === targetId || itemProdId === targetId)) ||
          (targetSku.length > 0 && itemSku === targetSku);
      } else {
        matches =
          (targetId > 0 && itemProdId === targetId) ||
          (targetMarketplaceId > 0 && itemMarketplaceId === targetMarketplaceId && Number(ord.storeId) === Number(product.storeId)) ||
          (targetSku.length > 0 && itemSku === targetSku && (!product.storeId || Number(ord.storeId) === Number(product.storeId)));
      }

      if (!matches) continue;

      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitSelling = Number(
        item.unitSellingPriceBdt ??
          item.unitPriceBdt ??
          item.unitPrice ??
          item.sellingPriceBdt ??
          product.sellingPriceBdt ??
          product.suggestedRetailPriceBdt ??
          0
      );
      const unitCost = Number(
        item.unitCostBdt ??
          item.privatePurchaseCostBdt ??
          item.wholesaleCostBdt ??
          defaultUnitCost
      );
      const grossItemSubtotal = Math.round(unitSelling * qty);

      // Proportional share of order-level discount, shipping, commission, and refund
      const shareRatio =
        orderGrossSubtotal > 0
          ? grossItemSubtotal / orderGrossSubtotal
          : 1 / Math.max(1, items.length);

      const itemExplicitDiscount = Number(item.discountBdt ?? item.itemDiscountBdt ?? 0);
      const orderDiscount = Number(ord.discountBdt || 0);
      const attributedDiscount =
        itemExplicitDiscount > 0
          ? Math.round(itemExplicitDiscount)
          : Math.round(orderDiscount * shareRatio);

      const netItemSubtotal = Math.max(0, grossItemSubtotal - attributedDiscount);
      const attributedShipping = Math.round(Number(ord.shippingChargeBdt || 0) * shareRatio);

      const itemExplicitCommission = Number(item.platformCommissionBdt ?? 0);
      const attributedCommission =
        itemExplicitCommission > 0
          ? Math.round(itemExplicitCommission)
          : Math.round(Number(ord.platformCommissionBdt || 0) * shareRatio);

      const orderRefund = Number(ord.refundAmountBdt || 0);
      const attributedRefund = Math.round(orderRefund * shareRatio);

      const isCancelled =
        ord.orderStatus === 'CANCELLED' || ord.orderStatus === 'FAKE_ORDER';
      const isReturned =
        ord.orderStatus === 'RETURNED' ||
        ord.deliveryStatus === 'RETURNED' ||
        customerRequest?.type === 'RETURN_REQUEST';

      const realizedItemRevenue = isCancelled
        ? 0
        : Math.max(0, netItemSubtotal - attributedRefund);

      const itemCogs = isCancelled ? 0 : Math.round(unitCost * qty);
      const itemGrossProfit = isCancelled ? 0 : netItemSubtotal - itemCogs;
      const itemNetProfit = isCancelled
        ? 0
        : realizedItemRevenue - itemCogs - attributedCommission;

      const itemProfitMarginPercent =
        realizedItemRevenue > 0
          ? Math.round((itemNetProfit / realizedItemRevenue) * 1000) / 10
          : 0;

      const storeObj = storesMap?.get(Number(ord.storeId));
      const sellerUser = usersMap?.get(String(ord.resellerUid));
      const supportTicket =
        ticketByOrderNum.get(String(ord.orderNumber)) ||
        ticketByOrderNum.get(String(ord.customerOrderNumber));

      const fulfillmentRec =
        fulfillmentRecords.find(
          (f: any) =>
            Number(f?.resellerProductId || f?.productId) === itemProdId ||
            String(f?.sku || '').toLowerCase() === itemSku
        ) || fulfillmentRecords[0];

      const ownershipType = String(
        item.ownershipType ||
          item.productType ||
          product.ownershipType ||
          (isCatalogMaster ? 'MARKETPLACE_IMPORTED' : 'RESELLER_OWNED')
      );

      const fulfillmentMethod =
        ownershipType === 'MARKETPLACE_IMPORTED' || ownershipType === 'MARKETPLACE_SOURCED'
          ? 'PARTNER_DROPSHIP'
          : product.supplierId || product.supplierName
          ? 'SUPPLIER_SOURCED'
          : 'OWN_WAREHOUSE';

      const salesChannel = ord.customerOrderNumber
        ? 'KENAX_MARKETPLACE'
        : ord.couponCode
        ? 'CAMPAIGN_PROMO'
        : 'RESELLER_STOREFRONT';

      const partnerOrSupplierName = String(
        product.supplierName ||
          fulfillmentRec?.sourceLabel ||
          product.originalBrandName ||
          product.brandName ||
          'Own Inventory'
      );

      const returnReason =
        customerRequest?.reason ||
        supportTicket?.subject ||
        (isReturned ? 'Customer requested return / exchange' : null);

      const returnStatus =
        customerRequest?.status ||
        supportTicket?.status ||
        (ord.paymentStatus === 'REFUNDED'
          ? 'REFUNDED'
          : isReturned
          ? 'RETURNED'
          : null);

      rawEntries.push({
        orderId: Number(ord.id),
        orderNumber: String(ord.orderNumber || `ORD-${ord.id}`),
        createdAt: String(ord.createdAt || new Date().toISOString()),
        updatedAt: String(ord.updatedAt || ord.createdAt || new Date().toISOString()),
        storeId: Number(ord.storeId || 0),
        storeName: String(storeObj?.name || ord.storeName || `Store #${ord.storeId || 1}`),
        storeSlug: String(storeObj?.slug || ord.storeSlug || 'dhaka-style-studio'),
        resellerUid: String(ord.resellerUid || ''),
        sellerName: String(
          sellerUser?.fullName ||
            sellerUser?.businessName ||
            storeObj?.name ||
            ord.resellerUid ||
            'KenaX Seller'
        ),
        customerName: String(ord.customerName || 'Customer'),
        customerPhone: String(ord.customerPhone || 'N/A'),
        customerEmail: String(ord.customerEmail || ''),
        shippingAddress: String(ord.shippingAddress || ''),
        district: String(ord.district || 'Dhaka'),
        cityZone: String(ord.cityZone || 'INSIDE_DHAKA'),
        variant: String(item.selectedVariant || item.variant || 'Standard'),
        sku: String(item.sku || product.sku || ''),
        ownershipType,
        fulfillmentMethod,
        salesChannel,
        partnerOrSupplierName,
        quantityOrdered: qty,
        unitSellingPriceBdt: unitSelling,
        unitRegularPriceBdt: Math.max(unitSelling, defaultRegularPrice),
        unitCostPriceBdt: unitCost,
        grossItemSubtotalBdt: grossItemSubtotal,
        attributedDiscountBdt: attributedDiscount,
        netItemSubtotalBdt: netItemSubtotal,
        attributedShippingBdt: attributedShipping,
        attributedCommissionBdt: attributedCommission,
        attributedRefundBdt: attributedRefund,
        realizedItemRevenueBdt: realizedItemRevenue,
        itemCogsBdt: itemCogs,
        itemGrossProfitBdt: itemGrossProfit,
        itemNetProfitBdt: itemNetProfit,
        itemProfitMarginPercent,
        orderTotalAmountBdt: Number(ord.totalAmountBdt || grossItemSubtotal),
        isMultiItemOrder: items.length > 1,
        totalItemsInOrder: totalItemsCountInOrder,
        paymentMethod: String(ord.paymentMethod || 'COD'),
        paymentStatus: String(ord.paymentStatus || 'PENDING'),
        orderStatus: String(ord.orderStatus || 'PLACED'),
        deliveryStatus: String(ord.deliveryStatus || 'PENDING_DISPATCH'),
        courierName: String(fulfillmentRec?.courierName || ord.courierName || 'Steadfast'),
        trackingCode: String(fulfillmentRec?.trackingCode || ord.trackingCode || ''),
        returnReason,
        returnStatus,
        customerOrderCountForProduct: 1,
        isRepeatBuyerForProduct: false,
      });
    }
  }

  // Enrich repeat buyer status per customer phone/email across all orders of this product
  const countsByCustomer = new Map<string, number>();
  for (const entry of rawEntries) {
    const key =
      entry.customerPhone && entry.customerPhone !== 'N/A'
        ? entry.customerPhone.replace(/\D/g, '').slice(-11)
        : entry.customerName.toLowerCase().trim();
    countsByCustomer.set(key, (countsByCustomer.get(key) || 0) + 1);
  }

  for (const entry of rawEntries) {
    const key =
      entry.customerPhone && entry.customerPhone !== 'N/A'
        ? entry.customerPhone.replace(/\D/g, '').slice(-11)
        : entry.customerName.toLowerCase().trim();
    const count = countsByCustomer.get(key) || 1;
    entry.customerOrderCountForProduct = count;
    entry.isRepeatBuyerForProduct = count > 1;
  }

  // Sort newest first
  rawEntries.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return rawEntries;
}

/**
 * 4. Filter Attributed Order Items by Date Window and Active Filters
 */
export function filterAttributedOrderItems(
  items: AttributedProductOrderItem[],
  filters: ProductPerformanceFilterState,
  startDate: Date | null,
  endDate: Date | null
): AttributedProductOrderItem[] {
  return items.filter((it) => {
    const ts = new Date(it.createdAt).getTime();
    if (startDate && !isNaN(ts) && ts < startDate.getTime()) return false;
    if (endDate && !isNaN(ts) && ts > endDate.getTime()) return false;

    if (filters.variant && filters.variant !== 'ALL') {
      if (it.variant.toLowerCase() !== filters.variant.toLowerCase()) return false;
    }
    if (filters.sellerUid && filters.sellerUid !== 'ALL') {
      if (it.resellerUid !== filters.sellerUid) return false;
    }
    if (filters.orderStatus && filters.orderStatus !== 'ALL') {
      if (it.orderStatus !== filters.orderStatus) return false;
    }
    if (filters.paymentStatus && filters.paymentStatus !== 'ALL') {
      if (it.paymentStatus !== filters.paymentStatus) return false;
    }
    if (filters.customerType && filters.customerType !== 'ALL') {
      if (filters.customerType === 'REPEAT' && !it.isRepeatBuyerForProduct) return false;
      if (filters.customerType === 'FIRST_TIME' && it.isRepeatBuyerForProduct) return false;
    }
    if (filters.salesChannel && filters.salesChannel !== 'ALL') {
      if (it.salesChannel !== filters.salesChannel) return false;
    }
    if (filters.fulfillmentMethod && filters.fulfillmentMethod !== 'ALL') {
      if (it.fulfillmentMethod !== filters.fulfillmentMethod) return false;
    }
    if (filters.partnerOrSupplier && filters.partnerOrSupplier !== 'ALL') {
      if (
        it.partnerOrSupplierName.toLowerCase() !==
        filters.partnerOrSupplier.toLowerCase()
      ) {
        return false;
      }
    }
    return true;
  });
}

/**
 * 5. Compute Core KPI Summary for Any Slice of Attributed Items
 */
export function summarizeAttributedProductSlice(params: {
  items: AttributedProductOrderItem[];
  totalCatalogRevenueBdt: number;
  viewsCount: number;
  uniqueVisitorsCount: number;
  addToCartCount: number;
  wishlistCount: number;
  checkoutInitiatedCount: number;
  currentStock: number;
  stockAddedTotal: number;
  damagedOrAdjustedStock: number;
  durationDays: number;
  ratingAverage: number;
  ratingCount: number;
}) {
  const {
    items,
    totalCatalogRevenueBdt,
    viewsCount,
    uniqueVisitorsCount,
    addToCartCount,
    wishlistCount,
    checkoutInitiatedCount,
    currentStock,
    stockAddedTotal,
    damagedOrAdjustedStock,
    durationDays,
    ratingAverage,
    ratingCount,
  } = params;

  let totalOrdersContainingProduct = 0;
  let completedDeliveredOrders = 0;
  let pendingProcessingOrders = 0;
  let cancelledOrders = 0;
  let returnedOrders = 0;
  let failedDeliveryOrders = 0;

  let totalUnitsSold = 0; // Active/valid (non-cancelled) units ordered
  let deliveredUnitsSold = 0;
  let reservedUnits = 0; // Units in PLACED / PROCESSING / SHIPPED
  let cancelledUnits = 0;
  let returnedUnits = 0;

  let grossSalesBdt = 0;
  let discountGivenBdt = 0;
  let netSalesBdt = 0;
  let refundedAmountBdt = 0;
  let realizedRevenueBdt = 0;
  let totalProductCostBdt = 0;
  let grossProfitBdt = 0;
  let netProfitBdt = 0;
  let deliveryCostImpactBdt = 0;
  let platformCommissionBdt = 0;

  let minPriceSoldBdt = Infinity;
  let maxPriceSoldBdt = 0;

  const customerMap = new Map<
    string,
    {
      name: string;
      phone: string;
      email: string;
      district: string;
      address: string;
      ordersCount: number;
      unitsBought: number;
      totalSpentBdt: number;
      firstPurchaseAt: string;
      lastPurchaseAt: string;
      orderNumbers: string[];
    }
  >();

  for (const it of items) {
    totalOrdersContainingProduct += 1;

    const isCancelled =
      it.orderStatus === 'CANCELLED' || it.orderStatus === 'FAKE_ORDER';
    const isReturned =
      it.orderStatus === 'RETURNED' ||
      it.deliveryStatus === 'RETURNED' ||
      it.returnStatus === 'RETURNED' ||
      it.returnStatus === 'REFUNDED';
    const isFailedDelivery =
      it.deliveryStatus === 'FAILED' || it.orderStatus === 'FAILED_DELIVERY';
    const isDelivered =
      it.orderStatus === 'DELIVERED' || it.deliveryStatus === 'DELIVERED';
    const isPendingOrProcessing =
      !isCancelled && !isReturned && !isFailedDelivery && !isDelivered;

    if (isDelivered) {
      completedDeliveredOrders += 1;
      deliveredUnitsSold += it.quantityOrdered;
    }
    if (isPendingOrProcessing) {
      pendingProcessingOrders += 1;
      reservedUnits += it.quantityOrdered;
    }
    if (isCancelled) {
      cancelledOrders += 1;
      cancelledUnits += it.quantityOrdered;
    }
    if (isReturned) {
      returnedOrders += 1;
      returnedUnits += it.quantityOrdered;
    }
    if (isFailedDelivery) {
      failedDeliveryOrders += 1;
    }

    if (!isCancelled) {
      totalUnitsSold += it.quantityOrdered;
      grossSalesBdt += it.grossItemSubtotalBdt;
      discountGivenBdt += it.attributedDiscountBdt;
      netSalesBdt += it.netItemSubtotalBdt;
      refundedAmountBdt += it.attributedRefundBdt;
      realizedRevenueBdt += it.realizedItemRevenueBdt;
      totalProductCostBdt += it.itemCogsBdt;
      grossProfitBdt += it.itemGrossProfitBdt;
      netProfitBdt += it.itemNetProfitBdt;
      deliveryCostImpactBdt += it.attributedShippingBdt;
      platformCommissionBdt += it.attributedCommissionBdt;

      if (it.unitSellingPriceBdt < minPriceSoldBdt) {
        minPriceSoldBdt = it.unitSellingPriceBdt;
      }
      if (it.unitSellingPriceBdt > maxPriceSoldBdt) {
        maxPriceSoldBdt = it.unitSellingPriceBdt;
      }

      const custKey =
        it.customerPhone && it.customerPhone !== 'N/A'
          ? it.customerPhone.replace(/\D/g, '').slice(-11)
          : it.customerName.toLowerCase().trim();

      const existing = customerMap.get(custKey);
      if (existing) {
        existing.ordersCount += 1;
        existing.unitsBought += it.quantityOrdered;
        existing.totalSpentBdt += it.realizedItemRevenueBdt;
        if (!existing.orderNumbers.includes(it.orderNumber)) {
          existing.orderNumbers.push(it.orderNumber);
        }
        if (new Date(it.createdAt) > new Date(existing.lastPurchaseAt)) {
          existing.lastPurchaseAt = it.createdAt;
        }
        if (new Date(it.createdAt) < new Date(existing.firstPurchaseAt)) {
          existing.firstPurchaseAt = it.createdAt;
        }
      } else {
        customerMap.set(custKey, {
          name: it.customerName,
          phone: it.customerPhone,
          email: it.customerEmail,
          district: it.district,
          address: it.shippingAddress,
          ordersCount: 1,
          unitsBought: it.quantityOrdered,
          totalSpentBdt: it.realizedItemRevenueBdt,
          firstPurchaseAt: it.createdAt,
          lastPurchaseAt: it.createdAt,
          orderNumbers: [it.orderNumber],
        });
      }
    }
  }

  const validOrdersCount = Math.max(0, totalOrdersContainingProduct - cancelledOrders);
  const avgSellingPriceBdt =
    totalUnitsSold > 0 ? Math.round(netSalesBdt / totalUnitsSold) : 0;
  const avgUnitsPerOrder =
    validOrdersCount > 0
      ? Math.round((totalUnitsSold / validOrdersCount) * 100) / 100
      : 0;
  const revenueSharePercent =
    totalCatalogRevenueBdt > 0
      ? Math.min(100, Math.round((realizedRevenueBdt / totalCatalogRevenueBdt) * 1000) / 10)
      : 0;

  const profitMarginPercent =
    realizedRevenueBdt > 0
      ? Math.round((netProfitBdt / realizedRevenueBdt) * 1000) / 10
      : 0;
  const avgProfitPerUnitBdt =
    totalUnitsSold > 0 ? Math.round(netProfitBdt / totalUnitsSold) : 0;

  const customersList = Array.from(customerMap.values()).sort(
    (a, b) => b.totalSpentBdt - a.totalSpentBdt
  );
  const uniqueCustomersCount = customersList.length;
  const repeatCustomersCount = customersList.filter((c) => c.ordersCount > 1).length;
  const firstTimeCustomersCount = Math.max(
    0,
    uniqueCustomersCount - repeatCustomersCount
  );
  const repeatPurchaseRatePercent =
    uniqueCustomersCount > 0
      ? Math.round((repeatCustomersCount / uniqueCustomersCount) * 1000) / 10
      : 0;
  const avgQuantityPerCustomer =
    uniqueCustomersCount > 0
      ? Math.round((totalUnitsSold / uniqueCustomersCount) * 100) / 100
      : 0;
  const purchaseFrequency =
    uniqueCustomersCount > 0
      ? Math.round((validOrdersCount / uniqueCustomersCount) * 100) / 100
      : 0;

  // Traffic & Conversion rates
  // Use viewsCount if tracked (>0), otherwise denominator is safely handled
  const effectiveViews = Math.max(viewsCount, addToCartCount, validOrdersCount);
  const viewToCartRatePercent =
    effectiveViews > 0
      ? Math.min(100, Math.round((addToCartCount / effectiveViews) * 1000) / 10)
      : 0;
  const cartToPurchaseRatePercent =
    addToCartCount > 0
      ? Math.min(100, Math.round((validOrdersCount / addToCartCount) * 1000) / 10)
      : 0;
  const productConversionRatePercent =
    viewsCount > 0
      ? Math.min(100, Math.round((validOrdersCount / viewsCount) * 1000) / 10)
      : 0;

  // Inventory KPIs
  const availableSellableStock = Math.max(0, currentStock);
  const avgInventory = Math.max(1, (currentStock + totalUnitsSold) / 2);
  const stockTurnoverRate =
    Math.round((totalUnitsSold / avgInventory) * 100) / 100;
  const dailySalesVelocity =
    durationDays > 0 ? totalUnitsSold / durationDays : 0;
  const daysOfStockRemaining =
    dailySalesVelocity > 0
      ? Math.round(availableSellableStock / dailySalesVelocity)
      : availableSellableStock > 0
      ? 999
      : 0;

  const restockStatus: 'OUT_OF_STOCK' | 'LOW_STOCK' | 'REORDER_SOON' | 'HEALTHY' =
    availableSellableStock <= 0
      ? 'OUT_OF_STOCK'
      : availableSellableStock <= 5
      ? 'LOW_STOCK'
      : daysOfStockRemaining <= 14
      ? 'REORDER_SOON'
      : 'HEALTHY';

  const returnRatePercent =
    totalUnitsSold > 0
      ? Math.round((returnedUnits / totalUnitsSold) * 1000) / 10
      : 0;
  const cancellationRatePercent =
    totalOrdersContainingProduct > 0
      ? Math.round((cancelledOrders / totalOrdersContainingProduct) * 1000) / 10
      : 0;

  return {
    // 5A. Sales Performance KPIs
    totalUnitsSold,
    deliveredUnitsSold,
    totalOrdersContainingProduct,
    completedDeliveredOrders,
    pendingProcessingOrders,
    cancelledOrders,
    returnedOrders,
    failedDeliveryOrders,
    cancelledUnits,
    returnedUnits,
    grossSalesBdt,
    netSalesBdt,
    avgSellingPriceBdt,
    avgUnitsPerOrder,
    avgQuantityPerOrder: avgUnitsPerOrder,
    revenueSharePercent,

    // 5B. Revenue & Profit KPIs
    totalProductRevenueBdt: realizedRevenueBdt,
    totalProductCostBdt,
    grossProfitBdt,
    netProfitBdt,
    profitMarginPercent,
    avgProfitPerUnitBdt,
    discountGivenBdt,
    refundedAmountBdt,
    deliveryCostImpactBdt,
    platformCommissionBdt,
    minPriceSoldBdt: minPriceSoldBdt === Infinity ? 0 : minPriceSoldBdt,
    lowestPriceSoldBdt: minPriceSoldBdt === Infinity ? 0 : minPriceSoldBdt,
    maxPriceSoldBdt,
    highestPriceSoldBdt: maxPriceSoldBdt,

    // 5C. Customer & Engagement KPIs
    viewsCount,
    uniqueVisitorsCount,
    addToCartCount,
    wishlistCount,
    checkoutInitiatedCount,
    viewToCartRatePercent,
    cartToPurchaseRatePercent,
    productConversionRatePercent,
    uniqueCustomersCount,
    firstTimeCustomersCount,
    firstTimeBuyersCount: firstTimeCustomersCount,
    repeatCustomersCount,
    repeatBuyersCount: repeatCustomersCount,
    repeatPurchaseRatePercent,
    purchaseFrequency,
    customerPurchaseFrequency: purchaseFrequency,
    avgQuantityPerCustomer,
    ratingAverage,
    ratingCount,
    customersList,

    // 5D. Inventory KPIs
    currentStock,
    reservedStock: reservedUnits,
    availableSellableStock,
    totalStockAdded: stockAddedTotal,
    stockAddedTotal,
    totalStockSold: totalUnitsSold,
    damagedOrAdjustedStock,
    stockTurnoverRate,
    inventoryTurnoverRate: stockTurnoverRate,
    daysOfStockRemaining,
    dailySalesVelocity: Math.round(dailySalesVelocity * 100) / 100,
    restockStatus,
    returnRatePercent,
    cancellationRatePercent,
  };
}

/**
 * 6. Time-Series & Day/Hour Aggregations for Charts (Section 6)
 */
export function buildSalesTimeSeries(
  itemsOrParams:
    | AttributedProductOrderItem[]
    | {
        items: AttributedProductOrderItem[];
        interval: ChartInterval;
        startDate?: Date | null;
        endDate?: Date | null;
      },
  intervalArg?: ChartInterval
): Array<{
  bucketKey: string;
  label: string;
  unitsSold: number;
  grossRevenueBdt: number;
  netRevenueBdt: number;
  ordersCount: number;
  netProfitBdt: number;
  avgSellingPriceBdt: number;
}> {
  const items: AttributedProductOrderItem[] = Array.isArray(itemsOrParams)
    ? itemsOrParams
    : Array.isArray(itemsOrParams?.items)
    ? itemsOrParams.items
    : [];
  const interval: ChartInterval = Array.isArray(itemsOrParams)
    ? intervalArg || 'DAILY'
    : itemsOrParams?.interval || 'DAILY';

  const map = new Map<
    string,
    {
      bucketKey: string;
      label: string;
      unitsSold: number;
      grossRevenueBdt: number;
      netRevenueBdt: number;
      ordersCount: number;
      netProfitBdt: number;
    }
  >();

  for (const it of items) {
    if (it.orderStatus === 'CANCELLED' || it.orderStatus === 'FAKE_ORDER') continue;
    const d = new Date(it.createdAt);
    if (isNaN(d.getTime())) continue;

    let bucketKey = '';
    let label = '';

    if (interval === 'DAILY') {
      bucketKey = d.toISOString().slice(0, 10);
      label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (interval === 'WEEKLY') {
      // Monday-start week key
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const weekStart = new Date(d.getFullYear(), d.getMonth(), diff);
      bucketKey = weekStart.toISOString().slice(0, 10);
      label = `Wk of ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else {
      bucketKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }

    const existing = map.get(bucketKey) || {
      bucketKey,
      label,
      unitsSold: 0,
      grossRevenueBdt: 0,
      netRevenueBdt: 0,
      ordersCount: 0,
      netProfitBdt: 0,
    };

    existing.unitsSold += it.quantityOrdered;
    existing.grossRevenueBdt += it.grossItemSubtotalBdt;
    existing.netRevenueBdt += it.realizedItemRevenueBdt;
    existing.ordersCount += 1;
    existing.netProfitBdt += it.itemNetProfitBdt;
    map.set(bucketKey, existing);
  }

  return Array.from(map.values())
    .sort((a, b) => a.bucketKey.localeCompare(b.bucketKey))
    .map((row) => ({
      ...row,
      avgSellingPriceBdt:
        row.unitsSold > 0 ? Math.round(row.netRevenueBdt / row.unitsSold) : 0,
    }));
}

export function buildDayAndHourBreakdown(items: AttributedProductOrderItem[]) {
  const safeItems = Array.isArray(items) ? items : [];
  const weekdays = [
    { dayIndex: 0, day: 'Sun', nameEn: 'Sunday', nameBn: 'রবিবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
    { dayIndex: 1, day: 'Mon', nameEn: 'Monday', nameBn: 'সোমবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
    { dayIndex: 2, day: 'Tue', nameEn: 'Tuesday', nameBn: 'মঙ্গলবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
    { dayIndex: 3, day: 'Wed', nameEn: 'Wednesday', nameBn: 'বুধবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
    { dayIndex: 4, day: 'Thu', nameEn: 'Thursday', nameBn: 'বৃহস্পতিবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
    { dayIndex: 5, day: 'Fri', nameEn: 'Friday', nameBn: 'শুক্রবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
    { dayIndex: 6, day: 'Sat', nameEn: 'Saturday', nameBn: 'শনিবার', unitsSold: 0, ordersCount: 0, revenueBdt: 0 },
  ];

  const hours = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    label: `${String(h).padStart(2, '0')}:00`,
    unitsSold: 0,
    ordersCount: 0,
    revenueBdt: 0,
  }));

  for (const it of safeItems) {
    if (it.orderStatus === 'CANCELLED' || it.orderStatus === 'FAKE_ORDER') continue;
    const d = new Date(it.createdAt);
    if (isNaN(d.getTime())) continue;

    const w = d.getDay();
    const h = d.getHours();

    weekdays[w].unitsSold += it.quantityOrdered;
    weekdays[w].ordersCount += 1;
    weekdays[w].revenueBdt += it.realizedItemRevenueBdt;

    hours[h].unitsSold += it.quantityOrdered;
    hours[h].ordersCount += 1;
    hours[h].revenueBdt += it.realizedItemRevenueBdt;
  }

  const topWeekday = [...weekdays].sort((a, b) => b.revenueBdt - a.revenueBdt)[0];
  const peakHour = [...hours].sort((a, b) => b.ordersCount - a.ordersCount)[0];

  return {
    weekdays,
    byWeekday: weekdays,
    hours,
    byHour: hours,
    topWeekday: topWeekday && topWeekday.ordersCount > 0 ? topWeekday : null,
    peakHour: peakHour && peakHour.ordersCount > 0 ? peakHour : null,
  };
}

/**
 * 7. Variant-Level Performance Breakdown (Section 6D)
 */
export function buildVariantPerformanceBreakdown(params: {
  product: any;
  items: AttributedProductOrderItem[];
  cartEvents?: any[];
  cartActivities?: any[];
}): VariantPerformanceRow[] {
  const { product, items } = params;
  const cartEvents = params.cartEvents || params.cartActivities || [];
  const basePrice = Number(
    product?.sellingPriceBdt ?? product?.suggestedRetailPriceBdt ?? 0
  );
  const baseCost = Number(
    product?.privatePurchaseCostBdt ?? product?.wholesaleCostBdt ?? 0
  );
  const totalStock = Math.max(0, Number(product?.stockQuantity ?? 0));
  const baseSku = String(product?.sku || 'SKU');

  // Parse declared variants from product.variantsJson or string
  const declaredVariants: string[] = [];
  try {
    const raw =
      typeof product?.variantsJson === 'string'
        ? JSON.parse(product.variantsJson)
        : product?.variants;
    if (Array.isArray(raw)) {
      for (const v of raw) {
        if (typeof v === 'string') {
          declaredVariants.push(v);
        } else if (v && Array.isArray(v.options)) {
          for (const opt of v.options) {
            declaredVariants.push(typeof opt === 'string' ? opt : String(opt.value || opt.labelEn || 'Standard'));
          }
        } else if (v && (v.name || v.value || v.title)) {
          declaredVariants.push(String(v.name || v.value || v.title));
        }
      }
    } else if (typeof raw === 'string' && raw.trim()) {
      raw.split(',').forEach((s) => {
        if (s.trim()) declaredVariants.push(s.trim());
      });
    }
  } catch {
    // ignore
  }

  const map = new Map<string, VariantPerformanceRow>();

  const ensureVariant = (vName: string, index: number, totalDeclared: number) => {
    const clean = String(vName || 'Standard').trim() || 'Standard';
    if (!map.has(clean)) {
      const shareStock =
        totalDeclared > 0
          ? Math.floor(totalStock / totalDeclared) +
            (index === 0 ? totalStock % totalDeclared : 0)
          : totalStock;
      map.set(clean, {
        variantName: clean,
        sku: `${baseSku}-${clean.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'STD'}`,
        attributesLabel: clean === 'Standard' ? 'Default Configuration' : `Option: ${clean}`,
        sellingPriceBdt: basePrice,
        costPriceBdt: baseCost,
        currentStock: shareStock,
        unitsSold: 0,
        ordersCount: 0,
        grossRevenueBdt: 0,
        netRevenueBdt: 0,
        netProfitBdt: 0,
        returnedUnits: 0,
        returnRatePercent: 0,
        viewsCount: 0,
        addToCartCount: 0,
        conversionRatePercent: 0,
      });
    }
    return map.get(clean)!;
  };

  if (declaredVariants.length > 0) {
    declaredVariants.forEach((v, idx) => ensureVariant(v, idx, declaredVariants.length));
  } else {
    ensureVariant('Standard', 0, 1);
  }

  for (const it of items) {
    const row = ensureVariant(it.variant, 0, Math.max(1, declaredVariants.length));
    const isCancelled =
      it.orderStatus === 'CANCELLED' || it.orderStatus === 'FAKE_ORDER';
    const isReturned =
      it.orderStatus === 'RETURNED' ||
      it.deliveryStatus === 'RETURNED' ||
      it.returnStatus === 'RETURNED' ||
      it.returnStatus === 'REFUNDED';

    if (!isCancelled) {
      row.unitsSold += it.quantityOrdered;
      row.ordersCount += 1;
      row.grossRevenueBdt += it.grossItemSubtotalBdt;
      row.netRevenueBdt += it.realizedItemRevenueBdt;
      row.netProfitBdt += it.itemNetProfitBdt;
      row.sellingPriceBdt = it.unitSellingPriceBdt || row.sellingPriceBdt;
      row.costPriceBdt = it.unitCostPriceBdt || row.costPriceBdt;
    }
    if (isReturned) {
      row.returnedUnits += it.quantityOrdered;
    }
  }

  if (Array.isArray(cartEvents)) {
    for (const ev of cartEvents) {
      const vName = String(ev?.selectedVariant || 'Standard').trim() || 'Standard';
      const row = ensureVariant(vName, 0, Math.max(1, declaredVariants.length));
      if (ev?.actionType === 'PRODUCT_VIEW') {
        row.viewsCount += 1;
      } else {
        row.addToCartCount += 1;
      }
    }
  }

  const result = Array.from(map.values()).map((r) => {
    const returnRatePercent =
      r.unitsSold > 0 ? Math.round((r.returnedUnits / r.unitsSold) * 1000) / 10 : 0;
    const denom = Math.max(r.viewsCount, r.addToCartCount, r.ordersCount);
    const conversionRatePercent =
      denom > 0 ? Math.min(100, Math.round((r.ordersCount / denom) * 1000) / 10) : 0;
    return {
      ...r,
      returnRatePercent,
      conversionRatePercent,
    };
  });

  return result.sort((a, b) => b.unitsSold - a.unitsSold);
}

/**
 * 8. Product Comparison & Ranking Calculator (Section 13)
 */
export function computeProductRankingsAndBenchmarks(params: {
  targetProduct: any;
  allProducts: any[];
  allOrders: any[];
}) {
  const { targetProduct, allProducts, allOrders } = params;
  if (!targetProduct || !Array.isArray(allProducts) || allProducts.length === 0) {
    return {
      rankInAllProducts: 1,
      totalProductsCount: 1,
      rankInCategory: 1,
      categoryProductsCount: 1,
      rankInSellerProducts: 1,
      sellerProductsCount: 1,
      bestSellingPercentile: 100,
      revenueContributionPercent: 100,
      unitsContributionPercent: 100,
      marketplaceAvgRevenueBdt: 0,
      marketplaceAvgUnitsSold: 0,
      categoryAvgRevenueBdt: 0,
      categoryAvgUnitsSold: 0,
      sellerAvgRevenueBdt: 0,
      sellerAvgUnitsSold: 0,
    };
  }

  // Compute revenue & units per product across allProducts
  const statsByProdId = new Map<
    number,
    { id: number; category: string; ownerUid: string; revenueBdt: number; unitsSold: number }
  >();

  for (const p of allProducts) {
    if (!p) continue;
    statsByProdId.set(Number(p.id), {
      id: Number(p.id),
      category: String(p.category || 'General'),
      ownerUid: String(p.ownerUid || 'PLATFORM'),
      revenueBdt: 0,
      unitsSold: 0,
    });
  }

  for (const ord of allOrders || []) {
    if (!ord || ord.orderStatus === 'CANCELLED' || ord.orderStatus === 'FAKE_ORDER') continue;
    let items: any[] = [];
    try {
      items =
        typeof ord.itemsSnapshotJson === 'string'
          ? JSON.parse(ord.itemsSnapshotJson)
          : Array.isArray(ord.items)
          ? ord.items
          : [];
    } catch {
      items = [];
    }
    for (const it of items) {
      const pid = Number(it?.resellerProductId ?? it?.productId ?? it?.id ?? 0);
      const st = statsByProdId.get(pid);
      if (st) {
        const q = Math.max(1, Number(it?.quantity) || 1);
        const price = Number(
          it?.unitSellingPriceBdt ?? it?.unitPriceBdt ?? it?.unitPrice ?? 0
        );
        st.unitsSold += q;
        st.revenueBdt += q * price;
      }
    }
  }

  const allStats = Array.from(statsByProdId.values()).sort(
    (a, b) => b.revenueBdt - a.revenueBdt || b.unitsSold - a.unitsSold
  );
  const targetId = Number(targetProduct.id);
  const targetCategory = String(targetProduct.category || 'General');
  const targetOwner = String(targetProduct.ownerUid || 'PLATFORM');

  const categoryStats = allStats.filter(
    (s) => s.category.toLowerCase() === targetCategory.toLowerCase()
  );
  const sellerStats = allStats.filter((s) => s.ownerUid === targetOwner);

  const rankInAllIdx = allStats.findIndex((s) => s.id === targetId);
  const rankInAllProducts = rankInAllIdx >= 0 ? rankInAllIdx + 1 : allStats.length;

  const rankInCatIdx = categoryStats.findIndex((s) => s.id === targetId);
  const rankInCategory =
    rankInCatIdx >= 0 ? rankInCatIdx + 1 : Math.max(1, categoryStats.length);

  const rankInSellerIdx = sellerStats.findIndex((s) => s.id === targetId);
  const rankInSellerProducts =
    rankInSellerIdx >= 0 ? rankInSellerIdx + 1 : Math.max(1, sellerStats.length);

  const totalRevenueAll = allStats.reduce((s, r) => s + r.revenueBdt, 0);
  const totalUnitsAll = allStats.reduce((s, r) => s + r.unitsSold, 0);
  const targetStat = statsByProdId.get(targetId) || {
    revenueBdt: 0,
    unitsSold: 0,
  };

  const revenueContributionPercent =
    totalRevenueAll > 0
      ? Math.round((targetStat.revenueBdt / totalRevenueAll) * 1000) / 10
      : 0;
  const unitsContributionPercent =
    totalUnitsAll > 0
      ? Math.round((targetStat.unitsSold / totalUnitsAll) * 1000) / 10
      : 0;

  const bestSellingPercentile =
    allStats.length > 1
      ? Math.max(
          1,
          Math.round(((allStats.length - rankInAllProducts + 1) / allStats.length) * 100)
        )
      : 100;

  const marketplaceAvgRevenueBdt =
    allStats.length > 0 ? Math.round(totalRevenueAll / allStats.length) : 0;
  const marketplaceAvgUnitsSold =
    allStats.length > 0
      ? Math.round((totalUnitsAll / allStats.length) * 10) / 10
      : 0;

  const catRev = categoryStats.reduce((s, r) => s + r.revenueBdt, 0);
  const catUnits = categoryStats.reduce((s, r) => s + r.unitsSold, 0);
  const categoryAvgRevenueBdt =
    categoryStats.length > 0 ? Math.round(catRev / categoryStats.length) : 0;
  const categoryAvgUnitsSold =
    categoryStats.length > 0
      ? Math.round((catUnits / categoryStats.length) * 10) / 10
      : 0;

  const selRev = sellerStats.reduce((s, r) => s + r.revenueBdt, 0);
  const selUnits = sellerStats.reduce((s, r) => s + r.unitsSold, 0);
  const sellerAvgRevenueBdt =
    sellerStats.length > 0 ? Math.round(selRev / sellerStats.length) : 0;
  const sellerAvgUnitsSold =
    sellerStats.length > 0
      ? Math.round((selUnits / sellerStats.length) * 10) / 10
      : 0;

  return {
    rankInAllProducts,
    totalProductsCount: allStats.length,
    rankInCategory,
    categoryProductsCount: Math.max(1, categoryStats.length),
    rankInSellerProducts,
    sellerProductsCount: Math.max(1, sellerStats.length),
    bestSellingPercentile,
    revenueContributionPercent,
    unitsContributionPercent,
    marketplaceAvgRevenueBdt,
    marketplaceAvgUnitsSold,
    categoryAvgRevenueBdt,
    categoryAvgUnitsSold,
    sellerAvgRevenueBdt,
    sellerAvgUnitsSold,
  };
}

/**
 * 9. Rule-Based Product Alerts & Actionable Insights (Section 14)
 */
export function generateRuleBasedProductAlerts(params: {
  product: any;
  summary: ReturnType<typeof summarizeAttributedProductSlice>;
  revenueComparison: PeriodComparisonDelta;
  reviews: any[];
}): ProductAlertInsight[] {
  const { product, summary, revenueComparison, reviews } = params;
  const alerts: ProductAlertInsight[] = [];

  const sellingPrice = Number(
    product?.sellingPriceBdt ?? product?.suggestedRetailPriceBdt ?? 0
  );
  const costPrice = Number(
    product?.privatePurchaseCostBdt ?? product?.wholesaleCostBdt ?? 0
  );

  // 1. Out of stock
  if (summary.availableSellableStock <= 0) {
    alerts.push({
      id: 'alert_out_of_stock',
      severity: 'CRITICAL',
      code: 'OUT_OF_STOCK',
      titleEn: 'Product is Currently Out of Stock (0 Units)',
      titleBn: 'পণ্যটি বর্তমানে স্টক আউট (০ ইউনিট অবশিষ্ট)',
      explanationEn:
        'Sellable inventory has reached 0 units. Customers cannot complete new purchases until stock is replenished.',
      explanationBn:
        'বিক্রয়যোগ্য স্টক ০ ইউনিটে নেমে এসেছে। নতুন স্টক যুক্ত না করা পর্যন্ত গ্রাহকরা অর্ডার করতে পারবেন না।',
      metricValue: '0 Units',
      recommendedActionEn: 'Restock inventory immediately or enable supplier purchase order.',
      recommendedActionBn: 'দ্রুত স্টক আপডেট করুন অথবা সাপ্লায়ার পারচেজ অর্ডার তৈরি করুন।',
      targetTab: 'INVENTORY',
    });
  } else if (summary.availableSellableStock <= 5 || summary.daysOfStockRemaining <= 10) {
    // 2. Low stock based on sales velocity
    alerts.push({
      id: 'alert_low_stock',
      severity: 'WARNING',
      code: 'LOW_STOCK_VELOCITY',
      titleEn: `Low Stock Warning (${summary.availableSellableStock} units / ~${summary.daysOfStockRemaining} days left)`,
      titleBn: `লো স্টক সতর্কতা (${summary.availableSellableStock} ইউনিট / ~${summary.daysOfStockRemaining} দিনের স্টক বাকি)`,
      explanationEn: `At current velocity (${summary.dailySalesVelocity} units/day), available stock is projected to run out in ~${summary.daysOfStockRemaining} days.`,
      explanationBn: `বর্তমান বিক্রয় গতি অনুযায়ী (${summary.dailySalesVelocity} ইউনিট/দিন) আগামী ~${summary.daysOfStockRemaining} দিনের মধ্যে স্টক শেষ হতে পারে।`,
      metricValue: `${summary.availableSellableStock} Units`,
      recommendedActionEn: 'Schedule a restock order to prevent stockout loss.',
      recommendedActionBn: 'স্টক আউট এড়াতে এখনই রিস্টক সম্পন্ন করুন।',
      targetTab: 'INVENTORY',
    });
  }

  // 3. Price below cost or negative / low profit margin
  if (sellingPrice > 0 && costPrice > 0 && sellingPrice <= costPrice) {
    alerts.push({
      id: 'alert_below_cost',
      severity: 'CRITICAL',
      code: 'PRICE_BELOW_COST',
      titleEn: 'Selling Price is At or Below Unit Cost Price',
      titleBn: 'বিক্রয়মূল্য ক্রয়মূল্যের সমান বা কম!',
      explanationEn: `Current selling price (৳${sellingPrice}) does not cover unit cost (৳${costPrice}), resulting in a loss on every sale.`,
      explanationBn: `বর্তমান বিক্রয়মূল্য (৳${sellingPrice}) ক্রয়মূল্যের (৳${costPrice}) চেয়ে কম বা সমান হওয়ায় প্রতিটি অর্ডারে ক্ষতি হচ্ছে।`,
      metricValue: `৳${sellingPrice} vs ৳${costPrice}`,
      recommendedActionEn: 'Adjust selling price above unit cost + platform commission.',
      recommendedActionBn: 'ক্রয়মূল্য ও কমিশনের চেয়ে বেশি বিক্রয়মূল্য নির্ধারণ করুন।',
      targetTab: 'SALES_REVENUE',
    });
  } else if (summary.totalUnitsSold > 0 && summary.profitMarginPercent < 12) {
    alerts.push({
      id: 'alert_low_margin',
      severity: 'WARNING',
      code: 'LOW_PROFIT_MARGIN',
      titleEn: `Low Net Profit Margin (${summary.profitMarginPercent}%)`,
      titleBn: `নিট প্রফিট মার্জিন কম (${summary.profitMarginPercent}%)`,
      explanationEn: `Net profit margin after cost, discounts, and commission is ${summary.profitMarginPercent}%, below the recommended 15% benchmark.`,
      explanationBn: `খরচ, ডিসকাউন্ট ও কমিশন বাদে নিট প্রফিট মার্জিন ${summary.profitMarginPercent}%, যা আদর্শ ১৫% বেঞ্চমার্কের নিচে।`,
      metricValue: `${summary.profitMarginPercent}%`,
      recommendedActionEn: 'Review promotional discounts or negotiate lower supplier cost.',
      recommendedActionBn: 'প্রমোশনাল ডিসকাউন্ট যাচাই করুন অথবা সাপ্লায়ার খরচ কমান।',
      targetTab: 'SALES_REVENUE',
    });
  }

  // 4. High return or cancellation rate
  if (
    summary.totalOrdersContainingProduct >= 2 &&
    (summary.returnRatePercent >= 15 || summary.cancellationRatePercent >= 25)
  ) {
    alerts.push({
      id: 'alert_high_return_cancel',
      severity: 'WARNING',
      code: 'HIGH_RETURN_OR_CANCEL_RATE',
      titleEn: `Elevated Return (${summary.returnRatePercent}%) / Cancellation (${summary.cancellationRatePercent}%) Rate`,
      titleBn: `উচ্চ রিটার্ন (${summary.returnRatePercent}%) বা ক্যান্সেলেশন (${summary.cancellationRatePercent}%) হার`,
      explanationEn:
        'A noticeable portion of orders for this product were cancelled or returned. Inspect customer reasons and courier delivery logs.',
      explanationBn:
        'এই পণ্যের উল্লেখযোগ্য সংখ্যক অর্ডার বাতিল বা রিটার্ন হয়েছে। রিটার্নের কারণ ও কুরিয়ার লগ যাচাই করুন।',
      metricValue: `${summary.returnRatePercent}% Return / ${summary.cancellationRatePercent}% Cancel`,
      recommendedActionEn: 'Audit return reasons, sizing chart accuracy, and phone confirmation speed.',
      recommendedActionBn: 'রিটার্নের কারণ, সাইজ চার্ট এবং ফোন কনফার্মেশন প্রক্রিয়া যাচাই করুন।',
      targetTab: 'RETURNS',
    });
  }

  // 5. Pending orders awaiting fulfillment
  if (summary.pendingProcessingOrders > 0) {
    alerts.push({
      id: 'alert_pending_orders',
      severity: 'INFO',
      code: 'PENDING_ORDERS_AWAITING_FULFILLMENT',
      titleEn: `${summary.pendingProcessingOrders} Active Order(s) Awaiting Dispatch / Delivery`,
      titleBn: `${summary.pendingProcessingOrders}টি অর্ডার ডিসপ্যাচ বা ডেলিভারির অপেক্ষায় রয়েছে`,
      explanationEn: `${summary.reservedStock} unit(s) are currently committed to active orders in Placed/Processing/Shipped state.`,
      explanationBn: `বর্তমানে ${summary.reservedStock}টি ইউনিট চলমান অর্ডারের জন্য রিজার্ভ অবস্থায় রয়েছে।`,
      metricValue: `${summary.pendingProcessingOrders} Orders (${summary.reservedStock} Units)`,
      recommendedActionEn: 'Open the Orders tab to expedite packing and courier handover.',
      recommendedActionBn: 'দ্রুত প্যাকিং ও কুরিয়ারে প্রেরণের জন্য অর্ডার ট্যাব দেখুন।',
      targetTab: 'ORDERS',
    });
  }

  // 6. Zero sales in selected period
  if (summary.totalUnitsSold === 0) {
    alerts.push({
      id: 'alert_zero_sales',
      severity: 'WARNING',
      code: 'ZERO_SALES_IN_PERIOD',
      titleEn: 'Zero Completed Sales in Selected Date Range',
      titleBn: 'নির্বাচিত সময়ে কোনো বিক্রয় সম্পন্ন হয়নি',
      explanationEn:
        'No non-cancelled orders were recorded for this product during the active date range and filter selection.',
      explanationBn:
        'নির্বাচিত তারিখ ও ফিল্টারে এই পণ্যের কোনো সফল অর্ডার পাওয়া যায়নি।',
      metricValue: '0 Units Sold',
      recommendedActionEn: 'Launch a Flash Sale landing page or share on WhatsApp/Facebook.',
      recommendedActionBn: 'ফ্ল্যাশ সেল ল্যান্ডিং পেজ চালু করুন অথবা সোশ্যাল মিডিয়ায় শেয়ার করুন।',
      targetTab: 'TRAFFIC',
    });
  }

  // 7. Sales spike or drop compared with previous period
  if (revenueComparison.percentChange !== null && revenueComparison.percentChange >= 25) {
    alerts.push({
      id: 'alert_sales_spike',
      severity: 'POSITIVE',
      code: 'SALES_GROWTH_SPIKE',
      titleEn: `Strong Revenue Growth (+${revenueComparison.percentChange}% vs Prior Period)`,
      titleBn: `বিক্রয় প্রবৃদ্ধি (+${revenueComparison.percentChange}% পূর্ববর্তী সময়ের তুলনায়)`,
      explanationEn:
        'Product revenue is outperforming the preceding comparison period. Ensure stock levels remain sufficient.',
      explanationBn:
        'পূর্ববর্তী সময়ের তুলনায় পণ্যের রেভিনিউ উল্লেখযোগ্যভাবে বৃদ্ধি পেয়েছে। পর্যাপ্ত স্টক নিশ্চিত করুন।',
      metricValue: `+${revenueComparison.percentChange}%`,
      recommendedActionEn: 'Verify best-selling variants have adequate buffer stock.',
      recommendedActionBn: 'বেস্ট-সেলিং ভেরিয়েন্টগুলোর পর্যাপ্ত স্টক বজায় রাখুন।',
      targetTab: 'VARIANTS',
    });
  } else if (revenueComparison.percentChange !== null && revenueComparison.percentChange <= -25) {
    alerts.push({
      id: 'alert_sales_drop',
      severity: 'WARNING',
      code: 'SALES_DROP_VS_PRIOR',
      titleEn: `Revenue Declined (${revenueComparison.percentChange}% vs Prior Period)`,
      titleBn: `পূর্ববর্তী সময়ের তুলনায় রেভিনিউ হ্রাস (${revenueComparison.percentChange}%)`,
      explanationEn:
        'Sales volume dropped compared with the previous equivalent window. Check traffic, pricing, and stock availability.',
      explanationBn:
        'পূর্ববর্তী সময়ের তুলনায় বিক্রয় কমেছে। ট্রাফিক, মূল্য এবং স্টকের প্রাপ্যতা যাচাই করুন।',
      metricValue: `${revenueComparison.percentChange}%`,
      recommendedActionEn: 'Inspect Traffic & Conversion funnel to identify drop-off points.',
      recommendedActionBn: 'ট্রাফিক ও কনভার্সন ফানেল বিশ্লেষণ করুন।',
      targetTab: 'TRAFFIC',
    });
  }

  // 8. High views with low conversion
  if (summary.viewsCount >= 20 && summary.productConversionRatePercent < 2) {
    alerts.push({
      id: 'alert_low_conversion',
      severity: 'INFO',
      code: 'HIGH_VIEWS_LOW_CONVERSION',
      titleEn: `High Views (${summary.viewsCount}) with Low Conversion (${summary.productConversionRatePercent}%)`,
      titleBn: `ভিজিটর বেশি (${summary.viewsCount}) কিন্তু কনভার্সন রেট কম (${summary.productConversionRatePercent}%)`,
      explanationEn:
        'Shoppers are viewing the product page, but fewer than 2% complete a purchase.',
      explanationBn:
        'ক্রেতারা প্রোডাক্ট পেজ দেখছেন কিন্তু ২%-এর কম ক্রেতা অর্ডার সম্পন্ন করছেন।',
      metricValue: `${summary.productConversionRatePercent}% CR`,
      recommendedActionEn: 'Add clearer product photos, video demonstration, or competitive COD offer.',
      recommendedActionBn: 'আরও স্পষ্ট ছবি, ভিডিও এবং আকর্ষণীয় ডেলিভারি অফার যুক্ত করুন।',
      targetTab: 'TRAFFIC',
    });
  }

  // 9. Unanswered negative reviews
  const unansweredNegative = (reviews || []).filter(
    (r) => Number(r?.rating || 5) <= 2 && !r?.replyText
  );
  if (unansweredNegative.length > 0) {
    alerts.push({
      id: 'alert_unanswered_reviews',
      severity: 'WARNING',
      code: 'UNANSWERED_NEGATIVE_REVIEWS',
      titleEn: `${unansweredNegative.length} Unanswered Low-Rating Review(s)`,
      titleBn: `${unansweredNegative.length}টি কম রেটিংয়ের রিভিউতে এখনো উত্তর দেওয়া হয়নি`,
      explanationEn:
        'Customers left 1–2 star feedback without a seller response. Responding promptly improves buyer trust.',
      explanationBn:
        'ক্রেতাদের ১–২ স্টার রিভিউতে এখনো কোনো রিপ্লাই দেওয়া হয়নি। দ্রুত উত্তর দিলে ক্রেতাদের আস্থা বাড়ে।',
      metricValue: `${unansweredNegative.length} Review(s)`,
      recommendedActionEn: 'Open Reviews tab and post a helpful resolution reply.',
      recommendedActionBn: 'রিভিউ ট্যাবে গিয়ে ক্রেতার সমস্যার সমাধানসহ উত্তর দিন।',
      targetTab: 'REVIEWS',
    });
  }

  return alerts;
}

/**
 * 10. CSV Report Generator for All 9 Product Reports (Section 15)
 */
export type ProductReportType =
  | 'SALES_SUMMARY'
  | 'REVENUE_PROFIT'
  | 'ORDER_DETAILS'
  | 'CUSTOMER_PURCHASE'
  | 'VARIANT_PERFORMANCE'
  | 'INVENTORY_MOVEMENT'
  | 'RETURN_CANCELLATION'
  | 'REVIEWS_RATINGS'
  | 'PRODUCT_ACTIVITY';

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(',') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateProductReportCsv(params: {
  reportType: ProductReportType;
  product: any;
  dateLabel: string;
  summary: ReturnType<typeof summarizeAttributedProductSlice>;
  items: AttributedProductOrderItem[];
  variants: VariantPerformanceRow[];
  stockMovements: StockMovementEntry[];
  reviews: any[];
  activities: ProductLifecycleEvent[];
}): { filename: string; csvContent: string; rowCount: number } {
  const {
    reportType,
    product,
    dateLabel,
    summary,
    items,
    variants,
    stockMovements,
    reviews,
    activities,
  } = params;

  const skuClean = String(product?.sku || `PROD-${product?.id || 1}`)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const rows: string[][] = [];

  switch (reportType) {
    case 'SALES_SUMMARY': {
      rows.push([
        'Product ID',
        'Product Title',
        'SKU',
        'Category',
        'Date Range',
        'Total Units Sold',
        'Delivered Units',
        'Total Orders',
        'Completed Orders',
        'Pending Orders',
        'Cancelled Orders',
        'Returned Orders',
        'Gross Sales (BDT)',
        'Net Sales (BDT)',
        'Average Selling Price (BDT)',
      ]);
      rows.push([
        String(product?.id || ''),
        String(product?.title || ''),
        String(product?.sku || ''),
        String(product?.category || ''),
        dateLabel,
        String(summary.totalUnitsSold),
        String(summary.deliveredUnitsSold),
        String(summary.totalOrdersContainingProduct),
        String(summary.completedDeliveredOrders),
        String(summary.pendingProcessingOrders),
        String(summary.cancelledOrders),
        String(summary.returnedOrders),
        String(summary.grossSalesBdt),
        String(summary.netSalesBdt),
        String(summary.avgSellingPriceBdt),
      ]);
      break;
    }

    case 'REVENUE_PROFIT': {
      rows.push([
        'Product ID',
        'SKU',
        'Date Range',
        'Gross Product Sales (BDT)',
        'Discounts Given (BDT)',
        'Net Product Sales (BDT)',
        'Refunds & Returns (BDT)',
        'Realized Product Revenue (BDT)',
        'Total Product Cost / COGS (BDT)',
        'Platform Commission (BDT)',
        'Gross Profit (BDT)',
        'Net Profit (BDT)',
        'Profit Margin (%)',
        'Avg Profit Per Unit (BDT)',
      ]);
      rows.push([
        String(product?.id || ''),
        String(product?.sku || ''),
        dateLabel,
        String(summary.grossSalesBdt),
        String(summary.discountGivenBdt),
        String(summary.netSalesBdt),
        String(summary.refundedAmountBdt),
        String(summary.totalProductRevenueBdt),
        String(summary.totalProductCostBdt),
        String(summary.platformCommissionBdt),
        String(summary.grossProfitBdt),
        String(summary.netProfitBdt),
        String(summary.profitMarginPercent),
        String(summary.avgProfitPerUnitBdt),
      ]);
      break;
    }

    case 'ORDER_DETAILS': {
      rows.push([
        'Order Number',
        'Order Date',
        'Customer Name',
        'Customer Phone',
        'District',
        'Store / Seller',
        'Variant',
        'Quantity Ordered',
        'Unit Price (BDT)',
        'Attributed Discount (BDT)',
        'Product Subtotal (BDT)',
        'Attributed Shipping (BDT)',
        'Order Total (BDT)',
        'Payment Method',
        'Payment Status',
        'Order Status',
        'Delivery Status',
        'Net Profit (BDT)',
      ]);
      for (const it of items) {
        rows.push([
          it.orderNumber,
          it.createdAt,
          it.customerName,
          it.customerPhone,
          it.district,
          it.storeName,
          it.variant,
          String(it.quantityOrdered),
          String(it.unitSellingPriceBdt),
          String(it.attributedDiscountBdt),
          String(it.netItemSubtotalBdt),
          String(it.attributedShippingBdt),
          String(it.orderTotalAmountBdt),
          it.paymentMethod,
          it.paymentStatus,
          it.orderStatus,
          it.deliveryStatus,
          String(it.itemNetProfitBdt),
        ]);
      }
      break;
    }

    case 'CUSTOMER_PURCHASE': {
      rows.push([
        'Customer Name',
        'Phone Number',
        'Email',
        'District',
        'Buyer Type',
        'Orders Count',
        'Total Units Bought',
        'Total Spent on Product (BDT)',
        'First Purchase Date',
        'Last Purchase Date',
      ]);
      for (const c of summary.customersList) {
        rows.push([
          c.name,
          c.phone,
          c.email || 'N/A',
          c.district,
          c.ordersCount > 1 ? 'Repeat Buyer' : 'First-Time Buyer',
          String(c.ordersCount),
          String(c.unitsBought),
          String(c.totalSpentBdt),
          c.firstPurchaseAt,
          c.lastPurchaseAt,
        ]);
      }
      break;
    }

    case 'VARIANT_PERFORMANCE': {
      rows.push([
        'Variant Name',
        'Variant SKU',
        'Selling Price (BDT)',
        'Cost Price (BDT)',
        'Current Stock',
        'Units Sold',
        'Orders Count',
        'Gross Revenue (BDT)',
        'Net Revenue (BDT)',
        'Net Profit (BDT)',
        'Return Rate (%)',
        'Conversion Rate (%)',
      ]);
      for (const v of variants) {
        rows.push([
          v.variantName,
          v.sku,
          String(v.sellingPriceBdt),
          String(v.costPriceBdt),
          String(v.currentStock),
          String(v.unitsSold),
          String(v.ordersCount),
          String(v.grossRevenueBdt),
          String(v.netRevenueBdt),
          String(v.netProfitBdt),
          String(v.returnRatePercent),
          String(v.conversionRatePercent),
        ]);
      }
      break;
    }

    case 'INVENTORY_MOVEMENT': {
      rows.push([
        'Date & Time',
        'Action Type',
        'Quantity Change',
        'Previous Stock',
        'New Stock',
        'Reference / Order ID',
        'Updated By',
        'Reason / Note',
      ]);
      for (const m of stockMovements) {
        rows.push([
          m.date,
          m.actionType,
          String(m.quantityChange),
          String(m.previousStock),
          String(m.newStock),
          m.referenceId,
          m.actorName,
          m.note,
        ]);
      }
      break;
    }

    case 'RETURN_CANCELLATION': {
      rows.push([
        'Order Number',
        'Date',
        'Customer Name',
        'Customer Phone',
        'Variant',
        'Quantity',
        'Event Type',
        'Order Status',
        'Payment Status',
        'Refunded Amount (BDT)',
        'Reason / Note',
      ]);
      const affected = items.filter(
        (it) =>
          it.orderStatus === 'CANCELLED' ||
          it.orderStatus === 'RETURNED' ||
          it.deliveryStatus === 'RETURNED' ||
          it.deliveryStatus === 'FAILED' ||
          it.attributedRefundBdt > 0
      );
      for (const it of affected) {
        const evType =
          it.orderStatus === 'CANCELLED'
            ? 'CANCELLED'
            : it.deliveryStatus === 'FAILED'
            ? 'FAILED_DELIVERY'
            : it.attributedRefundBdt > 0
            ? 'REFUNDED'
            : 'RETURNED';
        rows.push([
          it.orderNumber,
          it.createdAt,
          it.customerName,
          it.customerPhone,
          it.variant,
          String(it.quantityOrdered),
          evType,
          it.orderStatus,
          it.paymentStatus,
          String(it.attributedRefundBdt),
          it.returnReason || 'Standard cancellation / return',
        ]);
      }
      break;
    }

    case 'REVIEWS_RATINGS': {
      rows.push([
        'Review ID',
        'Date',
        'Customer Name',
        'Rating (1-5)',
        'Status',
        'Comment',
        'Seller Reply',
      ]);
      for (const r of reviews) {
        rows.push([
          String(r.id || ''),
          String(r.createdAt || ''),
          String(r.customerName || r.reviewerName || 'Verified Buyer'),
          String(r.rating || 5),
          String(r.status || 'APPROVED'),
          String(r.comment || r.commentEn || ''),
          String(r.replyText || ''),
        ]);
      }
      break;
    }

    case 'PRODUCT_ACTIVITY': {
      rows.push([
        'Timestamp',
        'Event Category',
        'Title',
        'Description',
        'Actor Name',
        'Actor Role',
        'Reference ID',
      ]);
      for (const a of activities) {
        rows.push([
          a.timestamp,
          a.category,
          a.titleEn,
          a.descriptionEn,
          a.actorName,
          a.actorRole,
          a.referenceId || '',
        ]);
      }
      break;
    }
  }

  const csvContent = rows
    .map((r) => r.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\n');

  return {
    filename: `kenax-${skuClean}-${reportType.toLowerCase().replace(/_/g, '-')}-${dateStamp}.csv`,
    csvContent,
    rowCount: Math.max(0, rows.length - 1),
  };
}
