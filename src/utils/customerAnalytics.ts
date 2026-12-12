/**
 * KenaX BD Marketplace — Customer Details & Analytics Pure Logic Engine
 *
 * Implements deterministic data aggregation, metrics calculations, customer segmentation,
 * spending trends, timeline reconstruction, and safe CSV export formatting.
 */

export type CustomerSegmentKey =
  | 'ALL'
  | 'NEW'
  | 'REPEAT'
  | 'HIGH_VALUE'
  | 'INACTIVE'
  | 'FREQUENT'
  | 'AT_RISK'
  | 'RESTRICTED';

export interface CustomerOrderItem {
  productId?: number;
  id?: number;
  title?: string;
  name?: string;
  variant?: string;
  sku?: string;
  imageUrl?: string;
  price?: number;
  unitPrice?: number;
  quantity?: number;
  total?: number;
}

export interface CustomerOrderRecord {
  id: number | string;
  orderNumber: string;
  storeId?: number;
  resellerUid?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  cityZone?: string;
  postalCode?: string;
  subtotalBdt: number;
  shippingChargeBdt: number;
  discountBdt: number;
  totalAmountBdt: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus?: string;
  refundAmountBdt?: number;
  itemsSnapshotJson?: string | CustomerOrderItem[];
  timelineJson?: string | any[];
  customerNotes?: string;
  altCustomerPhone?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerInternalNote {
  id: string;
  category: 'DELIVERY_ISSUE' | 'SUPPORT' | 'CUSTOMER_PREFERENCE' | 'FOLLOW_UP' | 'GENERAL';
  note: string;
  author: string;
  createdAt: string;
}

export interface AggregatedCustomerProduct {
  productId: string;
  title: string;
  variant: string;
  sku: string;
  imageUrl: string;
  totalOrderedQty: number;
  deliveredQty: number;
  cancelledQty: number;
  returnedQty: number;
  distinctOrdersCount: number;
  firstPurchaseDate: string;
  lastPurchaseDate: string;
  grossItemSpending: number;
  netItemSpending: number;
  orderNumbers: string[];
}

export interface CustomerAnalyticsSummary {
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  totalConfirmedSpendingBdt: number;
  grossSpendingBdt: number;
  averageOrderValueBdt: number;
  customerLifetimeValueBdt: number;
  firstOrderDate: string | null;
  lastOrderDate: string | null;
  deliverySuccessRatePct: number;
  cancellationRatePct: number;
  returnRatePct: number;
  repeatPurchaseCount: number;
}

export interface CustomerProfileData {
  customerId: string;
  name: string;
  phone: string;
  altPhone?: string;
  email: string;
  address: string;
  cityZone: string;
  registeredDate: string;
  accountStatus: 'ACTIVE' | 'RESTRICTED' | 'VIP';
  restrictionReason?: string;
  segment: CustomerSegmentKey;
  analytics: CustomerAnalyticsSummary;
  orders: CustomerOrderRecord[];
  products: AggregatedCustomerProduct[];
  notes: CustomerInternalNote[];
}

/**
 * Safely parse items snapshot JSON
 */
export function parseOrderItems(itemsSnapshotJson?: string | CustomerOrderItem[]): CustomerOrderItem[] {
  if (!itemsSnapshotJson) return [];
  if (Array.isArray(itemsSnapshotJson)) return itemsSnapshotJson;
  try {
    const parsed = JSON.parse(itemsSnapshotJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Derive deterministic Customer ID from phone number or seed
 */
export function generateCustomerId(phone: string, seedIndex?: number): string {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (cleanPhone.length >= 6) {
    return `CUST-${cleanPhone.slice(-6)}`;
  }
  return `CUST-${String(seedIndex || 1001).padStart(5, '0')}`;
}

/**
 * Categorize a customer into transparent business segments
 */
export function classifyCustomerSegment(params: {
  totalOrders: number;
  deliveredOrders: number;
  totalConfirmedSpend: number;
  lastOrderDate: string | null;
  isRestricted?: boolean;
  now?: Date;
}): CustomerSegmentKey {
  if (params.isRestricted) {
    return 'RESTRICTED';
  }

  const now = params.now || new Date();
  const daysSinceLastOrder = params.lastOrderDate
    ? Math.max(0, Math.floor((now.getTime() - new Date(params.lastOrderDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 999;

  // High-Value Customer threshold: >= 10,000 BDT or >= 5 delivered orders
  if (params.totalConfirmedSpend >= 10000 || params.deliveredOrders >= 5) {
    return 'HIGH_VALUE';
  }

  // Inactive Customer: No order in > 60 days
  if (params.totalOrders > 0 && daysSinceLastOrder > 60) {
    return 'INACTIVE';
  }

  // Frequent Buyer: >= 3 orders with last order within 30 days
  if (params.totalOrders >= 3 && daysSinceLastOrder <= 30) {
    return 'FREQUENT';
  }

  // Repeat Customer: >= 2 total orders
  if (params.totalOrders >= 2) {
    return 'REPEAT';
  }

  // At-Risk Customer: Exactly 1 order placed > 45 days ago without return
  if (params.totalOrders === 1 && daysSinceLastOrder > 45) {
    return 'AT_RISK';
  }

  // New Customer: 0 or 1 recent order
  return 'NEW';
}

/**
 * Calculate accurate customer analytics metrics
 */
export function calculateCustomerAnalytics(orders: CustomerOrderRecord[]): CustomerAnalyticsSummary {
  if (orders.length === 0) {
    return {
      totalOrders: 0,
      deliveredOrders: 0,
      pendingOrders: 0,
      cancelledOrders: 0,
      returnedOrders: 0,
      totalConfirmedSpendingBdt: 0,
      grossSpendingBdt: 0,
      averageOrderValueBdt: 0,
      customerLifetimeValueBdt: 0,
      firstOrderDate: null,
      lastOrderDate: null,
      deliverySuccessRatePct: 0,
      cancellationRatePct: 0,
      returnRatePct: 0,
      repeatPurchaseCount: 0,
    };
  }

  // Sort chronologically
  const sortedOrders = [...orders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  let deliveredCount = 0;
  let pendingCount = 0;
  let cancelledCount = 0;
  let returnedCount = 0;
  let confirmedSpend = 0;
  let grossSpend = 0;
  let totalRefunds = 0;

  for (const o of sortedOrders) {
    grossSpend += Number(o.totalAmountBdt || 0);
    totalRefunds += Number(o.refundAmountBdt || 0);

    const status = (o.orderStatus || '').toUpperCase();
    if (status === 'DELIVERED') {
      deliveredCount++;
      confirmedSpend += Math.max(0, Number(o.totalAmountBdt || 0) - Number(o.refundAmountBdt || 0));
    } else if (['CANCELLED', 'CANCELED', 'FAKE_ORDER'].includes(status)) {
      cancelledCount++;
    } else if (['RETURNED', 'REFUNDED'].includes(status)) {
      returnedCount++;
    } else {
      // Pending, Placed, Confirmed, Processing, Shipped, Out for delivery
      pendingCount++;
    }
  }

  const eligibleOrdersForAov = deliveredCount > 0 ? deliveredCount : (sortedOrders.length - cancelledCount);
  const aov = eligibleOrdersForAov > 0 ? Math.round(confirmedSpend / eligibleOrdersForAov) : 0;
  const clv = Math.max(0, confirmedSpend);

  const closedDeliveries = deliveredCount + returnedCount;
  const deliverySuccessRatePct =
    closedDeliveries > 0 ? Math.round((deliveredCount / closedDeliveries) * 100) : (deliveredCount > 0 ? 100 : 0);

  const cancellationRatePct =
    sortedOrders.length > 0 ? Math.round((cancelledCount / sortedOrders.length) * 100) : 0;

  const returnRatePct =
    sortedOrders.length > 0 ? Math.round((returnedCount / sortedOrders.length) * 100) : 0;

  const repeatPurchaseCount = Math.max(0, sortedOrders.length - 1);

  return {
    totalOrders: sortedOrders.length,
    deliveredOrders: deliveredCount,
    pendingOrders: pendingCount,
    cancelledOrders: cancelledCount,
    returnedOrders: returnedCount,
    totalConfirmedSpendingBdt: confirmedSpend,
    grossSpendingBdt: grossSpend,
    averageOrderValueBdt: aov,
    customerLifetimeValueBdt: clv,
    firstOrderDate: sortedOrders[0]?.createdAt || null,
    lastOrderDate: sortedOrders[sortedOrders.length - 1]?.createdAt || null,
    deliverySuccessRatePct,
    cancellationRatePct,
    returnRatePct,
    repeatPurchaseCount,
  };
}

/**
 * Aggregate purchased products by product/variant
 */
export function aggregateCustomerPurchasedProducts(orders: CustomerOrderRecord[]): AggregatedCustomerProduct[] {
  const productMap = new Map<string, AggregatedCustomerProduct>();

  for (const o of orders) {
    const isDelivered = (o.orderStatus || '').toUpperCase() === 'DELIVERED';
    const isCancelled = ['CANCELLED', 'CANCELED', 'FAKE_ORDER'].includes((o.orderStatus || '').toUpperCase());
    const isReturned = ['RETURNED', 'REFUNDED'].includes((o.orderStatus || '').toUpperCase());

    const items = parseOrderItems(o.itemsSnapshotJson);
    for (const item of items) {
      const pid = String(item.productId || item.id || item.sku || item.title || 'unknown');
      const variant = item.variant || 'Standard';
      const key = `${pid}__${variant}`;

      const qty = Math.max(1, Number(item.quantity || 1));
      const price = Number(item.unitPrice || item.price || (item.total ? Math.round(item.total / qty) : 0));
      const itemGross = price * qty;
      const itemNet = isDelivered ? itemGross : 0;

      const existing = productMap.get(key);
      if (!existing) {
        productMap.set(key, {
          productId: pid,
          title: item.title || item.name || 'Store Product',
          variant,
          sku: item.sku || `SKU-${pid}`,
          imageUrl: item.imageUrl || '',
          totalOrderedQty: qty,
          deliveredQty: isDelivered ? qty : 0,
          cancelledQty: isCancelled ? qty : 0,
          returnedQty: isReturned ? qty : 0,
          distinctOrdersCount: 1,
          firstPurchaseDate: o.createdAt,
          lastPurchaseDate: o.createdAt,
          grossItemSpending: itemGross,
          netItemSpending: itemNet,
          orderNumbers: [o.orderNumber],
        });
      } else {
        existing.totalOrderedQty += qty;
        if (isDelivered) existing.deliveredQty += qty;
        if (isCancelled) existing.cancelledQty += qty;
        if (isReturned) existing.returnedQty += qty;
        if (!existing.orderNumbers.includes(o.orderNumber)) {
          existing.distinctOrdersCount += 1;
          existing.orderNumbers.push(o.orderNumber);
        }
        existing.grossItemSpending += itemGross;
        existing.netItemSpending += itemNet;
        if (new Date(o.createdAt).getTime() < new Date(existing.firstPurchaseDate).getTime()) {
          existing.firstPurchaseDate = o.createdAt;
        }
        if (new Date(o.createdAt).getTime() > new Date(existing.lastPurchaseDate).getTime()) {
          existing.lastPurchaseDate = o.createdAt;
        }
      }
    }
  }

  return Array.from(productMap.values()).sort((a, b) => b.totalOrderedQty - a.totalOrderedQty);
}

/**
 * Compute spending over time buckets for charts
 */
export function computeCustomerSpendingBuckets(
  orders: CustomerOrderRecord[],
  period: '7D' | '30D' | '90D' | '12M' | 'ALL',
  now: Date = new Date()
): Array<{ label: string; date: string; amountBdt: number; ordersCount: number }> {
  const buckets: Array<{ label: string; date: string; amountBdt: number; ordersCount: number }> = [];

  if (period === '7D') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dayStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });

      const dayOrders = orders.filter((o) => (o.createdAt || '').slice(0, 10) === dayStr);
      const amount = dayOrders.reduce((sum, o) => sum + (o.orderStatus === 'DELIVERED' ? o.totalAmountBdt : 0), 0);
      buckets.push({ label, date: dayStr, amountBdt: amount, ordersCount: dayOrders.length });
    }
  } else if (period === '30D') {
    for (let i = 29; i >= 0; i -= 3) {
      const d = new Date(now.getTime() - i * 86400000);
      const dayStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      const rangeOrders = orders.filter((o) => {
        const orderTime = new Date(o.createdAt).getTime();
        return orderTime >= d.getTime() - 86400000 * 3 && orderTime <= d.getTime();
      });
      const amount = rangeOrders.reduce((sum, o) => sum + (o.orderStatus === 'DELIVERED' ? o.totalAmountBdt : 0), 0);
      buckets.push({ label, date: dayStr, amountBdt: amount, ordersCount: rangeOrders.length });
    }
  } else if (period === '90D' || period === '12M' || period === 'ALL') {
    const monthCount = period === '90D' ? 3 : 12;
    for (let i = monthCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

      const mOrders = orders.filter((o) => (o.createdAt || '').slice(0, 7) === yearMonth);
      const amount = mOrders.reduce((sum, o) => sum + (o.orderStatus === 'DELIVERED' ? o.totalAmountBdt : 0), 0);
      buckets.push({ label, date: yearMonth, amountBdt: amount, ordersCount: mOrders.length });
    }
  }

  return buckets;
}

/**
 * Generate CSV Report securely with formula-injection guard and user-specified sections
 */
export function generateCustomerCsvReport(params: {
  customer: CustomerProfileData;
  sections?: {
    profile?: boolean;
    orders?: boolean;
    products?: boolean;
    payments?: boolean;
    delivery?: boolean;
    notes?: boolean;
  };
}): string {
  const sections = params.sections || {
    profile: true,
    orders: true,
    products: true,
    payments: true,
    delivery: true,
    notes: true,
  };

  const escapeCsv = (val: any): string => {
    if (val === null || val === undefined) return '""';
    let s = String(val).trim();
    // Neutralize formula injection risk
    if (['=', '+', '-', '@', '\t', '\r'].includes(s.charAt(0))) {
      s = `'${s}`;
    }
    return `"${s.replace(/"/g, '""')}"`;
  };

  const lines: string[] = [];

  // 1. Profile Section
  if (sections.profile) {
    lines.push('--- CUSTOMER PROFILE SUMMARY ---');
    lines.push('Customer ID,Name,Phone,Alt Phone,Email,Address,City Zone,Segment,Account Status,Total Orders,Confirmed Spend (BDT),AOV (BDT),First Order,Last Order');
    lines.push(
      [
        escapeCsv(params.customer.customerId),
        escapeCsv(params.customer.name),
        escapeCsv(params.customer.phone),
        escapeCsv(params.customer.altPhone || ''),
        escapeCsv(params.customer.email),
        escapeCsv(params.customer.address),
        escapeCsv(params.customer.cityZone),
        escapeCsv(params.customer.segment),
        escapeCsv(params.customer.accountStatus),
        escapeCsv(params.customer.analytics.totalOrders),
        escapeCsv(params.customer.analytics.totalConfirmedSpendingBdt),
        escapeCsv(params.customer.analytics.averageOrderValueBdt),
        escapeCsv(params.customer.analytics.firstOrderDate || 'N/A'),
        escapeCsv(params.customer.analytics.lastOrderDate || 'N/A'),
      ].join(',')
    );
    lines.push('');
  }

  // 2. Orders History Section
  if (sections.orders && params.customer.orders.length > 0) {
    lines.push('--- ORDER HISTORY ---');
    lines.push('Order ID,Date,Status,Items Count,Subtotal (BDT),Discount (BDT),Shipping (BDT),Total (BDT),Payment Method,Payment Status');
    for (const o of params.customer.orders) {
      const items = parseOrderItems(o.itemsSnapshotJson);
      lines.push(
        [
          escapeCsv(o.orderNumber),
          escapeCsv(o.createdAt),
          escapeCsv(o.orderStatus),
          escapeCsv(items.length),
          escapeCsv(o.subtotalBdt),
          escapeCsv(o.discountBdt),
          escapeCsv(o.shippingChargeBdt),
          escapeCsv(o.totalAmountBdt),
          escapeCsv(o.paymentMethod),
          escapeCsv(o.paymentStatus),
        ].join(',')
      );
    }
    lines.push('');
  }

  // 3. Purchased Products Section
  if (sections.products && params.customer.products.length > 0) {
    lines.push('--- PURCHASED PRODUCTS ---');
    lines.push('Product Title,Variant,SKU,Total Qty,Delivered Qty,Cancelled Qty,Returned Qty,Orders Count,First Purchase,Last Purchase,Net Spend (BDT)');
    for (const p of params.customer.products) {
      lines.push(
        [
          escapeCsv(p.title),
          escapeCsv(p.variant),
          escapeCsv(p.sku),
          escapeCsv(p.totalOrderedQty),
          escapeCsv(p.deliveredQty),
          escapeCsv(p.cancelledQty),
          escapeCsv(p.returnedQty),
          escapeCsv(p.distinctOrdersCount),
          escapeCsv(p.firstPurchaseDate),
          escapeCsv(p.lastPurchaseDate),
          escapeCsv(p.netItemSpending),
        ].join(',')
      );
    }
    lines.push('');
  }

  // 4. Notes Section
  if (sections.notes && params.customer.notes.length > 0) {
    lines.push('--- INTERNAL ADMIN NOTES ---');
    lines.push('Date,Category,Author,Note');
    for (const n of params.customer.notes) {
      lines.push(
        [
          escapeCsv(n.createdAt),
          escapeCsv(n.category),
          escapeCsv(n.author),
          escapeCsv(n.note),
        ].join(',')
      );
    }
  }

  return lines.join('\n');
}
