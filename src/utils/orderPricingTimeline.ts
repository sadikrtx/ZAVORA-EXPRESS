export type DiscountInputMode = 'FIXED' | 'PERCENT';

export interface OrderTimelineItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type?: 'CREATED' | 'PRICE_UPDATED' | 'STATUS_UPDATED' | 'EDITED';
}

export function computeOrderDiscountAmount(
  subtotalBdt: number,
  mode: DiscountInputMode,
  rawValue: number
): number {
  const safeSubtotal = Math.max(0, Math.round(Number(subtotalBdt) || 0));
  const safeVal = Math.max(0, Number(rawValue) || 0);
  if (mode === 'PERCENT') {
    const clampedPercent = Math.min(100, safeVal);
    return Math.min(safeSubtotal, Math.round((safeSubtotal * clampedPercent) / 100));
  }
  return Math.min(safeSubtotal, Math.round(safeVal));
}

export function computeOrderSummaryTotals(params: {
  subtotalBdt: number;
  shippingChargeBdt: number;
  discountBdt: number;
}): {
  subtotalBdt: number;
  shippingChargeBdt: number;
  discountBdt: number;
  grandTotalBdt: number;
} {
  const subtotalBdt = Math.max(0, Math.round(Number(params.subtotalBdt) || 0));
  const shippingChargeBdt = Math.max(0, Math.round(Number(params.shippingChargeBdt) || 0));
  const discountBdt = Math.min(subtotalBdt, Math.max(0, Math.round(Number(params.discountBdt) || 0)));
  const grandTotalBdt = Math.max(0, subtotalBdt + shippingChargeBdt - discountBdt);
  return {
    subtotalBdt,
    shippingChargeBdt,
    discountBdt,
    grandTotalBdt,
  };
}

export function formatOrderTimelineTimestamp(isoOrDate?: string | Date): string {
  const dateObj = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(dateObj.getTime())) {
    return new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }
  return dateObj.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function createPricingTimelineEntry(params: {
  actorName: string;
  field: 'discount' | 'delivery_fee';
  previousAmountBdt: number;
  nextAmountBdt: number;
  reason?: string;
  timestamp?: string;
}): OrderTimelineItem {
  const actor = (params.actorName || 'Store Admin').trim();
  const prev = Math.max(0, Math.round(Number(params.previousAmountBdt) || 0));
  const next = Math.max(0, Math.round(Number(params.nextAmountBdt) || 0));
  const cleanReason = (params.reason || '').trim();
  const reasonSuffix = cleanReason ? ` (${cleanReason})` : '';
  const fieldLabel = params.field === 'discount' ? 'discount' : 'delivery fee';

  return {
    id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: `Order edited · ${actor}`,
    description: `Price updated: ${fieldLabel} ৳${prev} → ৳${next}${reasonSuffix}`,
    timestamp: params.timestamp || new Date().toISOString(),
    type: 'PRICE_UPDATED',
  };
}

export function buildOrderTimelineEntries(
  order: any,
  storeName: string = 'Store'
): OrderTimelineItem[] {
  const createdTime = order?.createdAt || new Date().toISOString();
  const initialEntry: OrderTimelineItem = {
    id: `tl-init-${order?.id || 'new'}`,
    title: 'Order Pending',
    description: 'Order created',
    timestamp: createdTime,
    type: 'CREATED',
  };

  if (!order) {
    return [initialEntry];
  }

  let fulfillments: any[] = [];
  try {
    fulfillments = JSON.parse(order.fulfillmentRecordsJson || '[]');
  } catch {
    fulfillments = [];
  }
  const firstFulfillment = fulfillments[0] || {};
  if (Array.isArray(firstFulfillment.orderTimelineEntries) && firstFulfillment.orderTimelineEntries.length > 0) {
    const saved = firstFulfillment.orderTimelineEntries as OrderTimelineItem[];
    const hasCreated = saved.some((e) => e.type === 'CREATED' || e.description === 'Order created');
    return hasCreated ? saved : [initialEntry, ...saved];
  }

  let rawTimeline: any[] = [];
  try {
    rawTimeline = JSON.parse(order.timelineJson || '[]');
  } catch {
    rawTimeline = [];
  }

  const mapped: OrderTimelineItem[] = [initialEntry];
  rawTimeline.forEach((raw, idx) => {
    if (!raw) return;
    const noteStr = String(raw.note || '').trim();
    if (
      idx === 0 &&
      (noteStr.toLowerCase().includes('order placed') ||
        noteStr.toLowerCase().includes('order created') ||
        raw.status === 'PLACED')
    ) {
      return;
    }
    const title = raw.title
      ? String(raw.title)
      : noteStr.startsWith('Price updated:')
      ? `Order edited · ${storeName}`
      : `Order edited · ${storeName}`;
    mapped.push({
      id: raw.id || `tl-hist-${idx}`,
      title,
      description: noteStr || `Status updated to ${raw.status || 'Updated'}`,
      timestamp: raw.timestamp || createdTime,
      type: noteStr.startsWith('Price updated:') ? 'PRICE_UPDATED' : 'EDITED',
    });
  });

  return mapped;
}
