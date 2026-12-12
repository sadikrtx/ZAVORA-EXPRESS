export type OrderPageSizePreset = '10' | '20' | 'ALL' | '50' | '100' | 'CUSTOM';

export const ORDER_PAGE_SIZE_PRESETS: Array<{
  value: OrderPageSizePreset;
  labelEn: string;
  labelBn: string;
}> = [
  { value: '10', labelEn: '10 / page', labelBn: '১০টি / পেজ' },
  { value: '20', labelEn: '20 / page', labelBn: '২০টি / পেজ' },
  { value: 'ALL', labelEn: 'All Orders', labelBn: 'অল (সব অর্ডার)' },
];

export const MIN_ORDERS_PER_PAGE = 1;
export const MAX_ORDERS_PER_PAGE = 10000;
export const DEFAULT_ORDERS_PER_PAGE = 20;

/**
 * Resolves the effective number of orders per page from a preset or custom input string.
 */
export function resolveOrdersPerPage(
  mode: OrderPageSizePreset,
  customInput: string | number,
  fallback: number = DEFAULT_ORDERS_PER_PAGE,
  totalOrdersCount: number = MAX_ORDERS_PER_PAGE
): number {
  if (mode === 'ALL') {
    const safeTotal = Number(totalOrdersCount);
    if (Number.isFinite(safeTotal) && safeTotal >= MIN_ORDERS_PER_PAGE) {
      return Math.min(MAX_ORDERS_PER_PAGE, Math.floor(safeTotal));
    }
    return MAX_ORDERS_PER_PAGE;
  }

  if (mode !== 'CUSTOM') {
    const parsedPreset = Number(mode);
    if (Number.isFinite(parsedPreset) && parsedPreset >= MIN_ORDERS_PER_PAGE) {
      return Math.min(MAX_ORDERS_PER_PAGE, Math.floor(parsedPreset));
    }
  }

  // Convert Bengali digits if the user typed in Bengali (০-৯)
  const normalizedStr = String(customInput ?? '')
    .trim()
    .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

  const parsedCustom = Number(normalizedStr);
  if (!normalizedStr || !Number.isFinite(parsedCustom) || parsedCustom < MIN_ORDERS_PER_PAGE) {
    return Math.max(MIN_ORDERS_PER_PAGE, Math.min(MAX_ORDERS_PER_PAGE, Math.floor(fallback)));
  }

  return Math.max(MIN_ORDERS_PER_PAGE, Math.min(MAX_ORDERS_PER_PAGE, Math.floor(parsedCustom)));
}

export interface PaginatedOrdersResult<T> {
  items: T[];
  totalItems: number;
  perPage: number;
  currentPage: number;
  totalPages: number;
  startIndex: number; // 0-based inclusive
  endIndex: number; // 0-based exclusive
  displayStart: number; // 1-based for UI (0 if empty)
  displayEnd: number; // 1-based for UI (0 if empty)
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  pageTokens: Array<number | 'ELLIPSIS_LEFT' | 'ELLIPSIS_RIGHT'>;
}

/**
 * Computes smart page number tokens with ellipses so large order counts (100, 150, 500+)
 * remain clean and scannable while allowing direct page clicks.
 */
export function buildPaginationTokens(
  currentPage: number,
  totalPages: number
): Array<number | 'ELLIPSIS_LEFT' | 'ELLIPSIS_RIGHT'> {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeCurrent = Math.max(1, Math.min(safeTotal, Math.floor(currentPage)));

  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  if (safeCurrent <= 4) {
    return [1, 2, 3, 4, 5, 'ELLIPSIS_RIGHT', safeTotal];
  }

  if (safeCurrent >= safeTotal - 3) {
    return [
      1,
      'ELLIPSIS_LEFT',
      safeTotal - 4,
      safeTotal - 3,
      safeTotal - 2,
      safeTotal - 1,
      safeTotal,
    ];
  }

  return [
    1,
    'ELLIPSIS_LEFT',
    safeCurrent - 1,
    safeCurrent,
    safeCurrent + 1,
    'ELLIPSIS_RIGHT',
    safeTotal,
  ];
}

/**
 * Slices an array of orders and returns complete pagination metadata.
 */
export function paginateOrdersList<T>(params: {
  orders: T[];
  currentPage: number;
  perPage: number;
}): PaginatedOrdersResult<T> {
  const list = Array.isArray(params.orders) ? params.orders : [];
  const totalItems = list.length;
  const perPage = Math.max(
    MIN_ORDERS_PER_PAGE,
    Math.min(MAX_ORDERS_PER_PAGE, Math.floor(Number(params.perPage) || DEFAULT_ORDERS_PER_PAGE))
  );
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.max(
    1,
    Math.min(totalPages, Math.floor(Number(params.currentPage) || 1))
  );

  if (totalItems === 0) {
    return {
      items: [],
      totalItems: 0,
      perPage,
      currentPage: 1,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
      displayStart: 0,
      displayEnd: 0,
      hasPreviousPage: false,
      hasNextPage: false,
      pageTokens: [1],
    };
  }

  const startIndex = (currentPage - 1) * perPage;
  const endIndex = Math.min(totalItems, startIndex + perPage);
  const items = list.slice(startIndex, endIndex);

  return {
    items,
    totalItems,
    perPage,
    currentPage,
    totalPages,
    startIndex,
    endIndex,
    displayStart: startIndex + 1,
    displayEnd: endIndex,
    hasPreviousPage: currentPage > 1,
    hasNextPage: currentPage < totalPages,
    pageTokens: buildPaginationTokens(currentPage, totalPages),
  };
}

export interface OrderCourierBookingInfo {
  isBooked: boolean;
  courierPartner: string;
  trackingId: string;
  bookedAt: string | null;
  liveTrackingLink: string;
}

/**
 * Extracts whether an order has been booked with a courier (1-Click Courier Booking or manual tracking assignment).
 */
export function extractOrderCourierBookingState(order: any): OrderCourierBookingInfo {
  if (!order) {
    return {
      isBooked: false,
      courierPartner: '',
      trackingId: '',
      bookedAt: null,
      liveTrackingLink: '',
    };
  }

  let fulfillments: any[] = [];
  try {
    fulfillments =
      typeof order.fulfillmentRecordsJson === 'string'
        ? JSON.parse(order.fulfillmentRecordsJson || '[]')
        : Array.isArray(order.fulfillmentRecordsJson)
        ? order.fulfillmentRecordsJson
        : [];
  } catch {
    fulfillments = [];
  }

  const first = fulfillments[0] || {};
  const courierPartner = String(first.courierPartner || order.courierPartner || '').trim();
  const trackingId = String(first.courierTrackingId || order.courierTrackingId || '').trim();
  const liveTrackingLink = String(
    first.courierTrackingLiveLink || order.courierTrackingUrl || ''
  ).trim();
  const explicitBooked = Boolean(first.courierBooked);
  const rawStatus = String(order.orderStatus || 'PLACED').toUpperCase();
  const isPreBookingStage =
    rawStatus === 'PLACED' ||
    rawStatus === 'NEW' ||
    rawStatus === 'CONFIRMED' ||
    rawStatus === 'CANCELLED' ||
    rawStatus === 'FAKE_ORDER';
  const statusImpliesCourier =
    rawStatus === 'SHIPPED' ||
    rawStatus === 'IN_COURIER' ||
    rawStatus === 'OUT_FOR_DELIVERY' ||
    rawStatus === 'DELIVERED';

  const isBooked = Boolean(
    explicitBooked || (!isPreBookingStage && (trackingId.length > 0 || statusImpliesCourier))
  );

  return {
    isBooked,
    courierPartner: courierPartner || (isBooked ? 'Steadfast Courier' : ''),
    trackingId,
    bookedAt: first.courierBookedAt ? String(first.courierBookedAt) : null,
    liveTrackingLink,
  };
}

/**
 * Toggles a single order ID in the current selection array.
 */
export function toggleSingleOrderSelection(selectedIds: number[], orderId: number): number[] {
  const idNum = Number(orderId);
  if (!Number.isFinite(idNum)) return selectedIds;
  if (selectedIds.includes(idNum)) {
    return selectedIds.filter((id) => id !== idNum);
  }
  return [...selectedIds, idNum];
}

/**
 * Toggles all order IDs on the current page:
 * - If all pageOrderIds are already selected, removes them from selectedIds.
 * - Otherwise, adds any unselected pageOrderIds to selectedIds (preserving order).
 */
export function togglePageOrdersSelection(
  selectedIds: number[],
  pageOrderIds: number[]
): { nextSelectedIds: number[]; allPageSelected: boolean } {
  const validPageIds = pageOrderIds.map(Number).filter(Number.isFinite);
  if (validPageIds.length === 0) {
    return { nextSelectedIds: selectedIds, allPageSelected: false };
  }
  const selectedSet = new Set(selectedIds);
  const allAlreadySelected = validPageIds.every((id) => selectedSet.has(id));

  if (allAlreadySelected) {
    const pageSet = new Set(validPageIds);
    return {
      nextSelectedIds: selectedIds.filter((id) => !pageSet.has(id)),
      allPageSelected: false,
    };
  }

  const merged = [...selectedIds];
  for (const id of validPageIds) {
    if (!selectedSet.has(id)) {
      merged.push(id);
      selectedSet.add(id);
    }
  }
  return {
    nextSelectedIds: merged,
    allPageSelected: true,
  };
}

export interface BulkSelectionSummary {
  selectedCount: number;
  selectedOrders: any[];
  statusCounts: Record<string, number>;
  distinctStatuses: string[];
  isMixedStatus: boolean;
  dominantStatus: string | null;
  recommendedNextAction: {
    fromStatus: string;
    targetStatus: string;
    labelBn: string;
    labelEn: string;
  } | null;
  bookedCount: number;
  unbookedCount: number;
}

/**
 * Computes a complete summary of the currently selected orders, including status distribution
 * (for handling mixed selections in Total Orders vs homogeneous selections in Confirmed/Placed)
 * and courier booking counts.
 */
export function computeBulkSelectionSummary(
  allOrders: any[],
  selectedIds: number[]
): BulkSelectionSummary {
  const selectedSet = new Set(selectedIds.map(Number));
  const selectedOrders = (Array.isArray(allOrders) ? allOrders : []).filter((o) =>
    selectedSet.has(Number(o?.id))
  );

  const statusCounts: Record<string, number> = {};
  let bookedCount = 0;
  let unbookedCount = 0;

  for (const ord of selectedOrders) {
    const st = String(ord?.orderStatus || 'PLACED').toUpperCase();
    statusCounts[st] = (statusCounts[st] || 0) + 1;
    const booking = extractOrderCourierBookingState(ord);
    if (booking.isBooked) {
      bookedCount += 1;
    } else {
      unbookedCount += 1;
    }
  }

  const distinctStatuses = Object.keys(statusCounts);
  const isMixedStatus = distinctStatuses.length > 1;

  let dominantStatus: string | null = null;
  let maxCount = 0;
  for (const [st, count] of Object.entries(statusCounts)) {
    if (count > maxCount) {
      maxCount = count;
      dominantStatus = st;
    }
  }

  let recommendedNextAction: BulkSelectionSummary['recommendedNextAction'] = null;
  if (selectedOrders.length > 0 && distinctStatuses.length === 1) {
    const singleStatus = distinctStatuses[0];
    if (singleStatus === 'PLACED') {
      recommendedNextAction = {
        fromStatus: 'PLACED',
        targetStatus: 'CONFIRMED',
        labelBn: 'কনফার্ম করুন',
        labelEn: 'Confirm Orders',
      };
    } else if (singleStatus === 'CONFIRMED') {
      recommendedNextAction = {
        fromStatus: 'CONFIRMED',
        targetStatus: 'PROCESSING',
        labelBn: 'প্রসেসিংয়ে নিন',
        labelEn: 'Move to Processing',
      };
    } else if (singleStatus === 'PROCESSING') {
      recommendedNextAction = {
        fromStatus: 'PROCESSING',
        targetStatus: 'SHIPPED',
        labelBn: 'ইন কুরিয়ারে পাঠান',
        labelEn: 'Move to Shipped',
      };
    } else if (singleStatus === 'SHIPPED') {
      recommendedNextAction = {
        fromStatus: 'SHIPPED',
        targetStatus: 'DELIVERED',
        labelBn: 'ডেলিভার্ড করুন',
        labelEn: 'Mark Delivered',
      };
    }
  }

  return {
    selectedCount: selectedOrders.length,
    selectedOrders,
    statusCounts,
    distinctStatuses,
    isMixedStatus,
    dominantStatus,
    recommendedNextAction,
    bookedCount,
    unbookedCount,
  };
}

/**
 * Sorts orders in strict reverse chronological order so newly arrived / most recent orders
 * are always at the top of the serial list, and older orders appear below them.
 */
export function sortOrdersMostRecentFirst<
  T extends { id?: number | string | null; createdAt?: string | Date | number | null }
>(orders: T[]): T[] {
  if (!Array.isArray(orders)) return [];
  return [...orders].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt as any).getTime() : 0;
    const timeB = b?.createdAt ? new Date(b.createdAt as any).getTime() : 0;
    const validTimeA = Number.isFinite(timeA) ? timeA : 0;
    const validTimeB = Number.isFinite(timeB) ? timeB : 0;
    if (validTimeB !== validTimeA) {
      return validTimeB - validTimeA;
    }
    const idA = Number(a?.id || 0);
    const idB = Number(b?.id || 0);
    return idB - idA;
  });
}

/**
 * Toggles all order IDs matching the active status filter across ALL pages:
 * - If all filteredOrderIds are already selected, deselects all of them.
 * - Otherwise, selects all filteredOrderIds across all pages.
 */
export function toggleAllFilteredOrdersSelection(
  selectedIds: number[],
  filteredOrderIds: number[]
): { nextSelectedIds: number[]; allFilteredSelected: boolean } {
  const validFilteredIds = filteredOrderIds.map(Number).filter(Number.isFinite);
  if (validFilteredIds.length === 0) {
    return { nextSelectedIds: selectedIds, allFilteredSelected: false };
  }
  const selectedSet = new Set(selectedIds.map(Number));
  const allAlreadySelected = validFilteredIds.every((id) => selectedSet.has(id));

  if (allAlreadySelected) {
    const filterSet = new Set(validFilteredIds);
    return {
      nextSelectedIds: selectedIds.filter((id) => !filterSet.has(Number(id))),
      allFilteredSelected: false,
    };
  }

  const merged = [...selectedIds.map(Number)];
  for (const id of validFilteredIds) {
    if (!selectedSet.has(id)) {
      merged.push(id);
      selectedSet.add(id);
    }
  }
  return {
    nextSelectedIds: merged,
    allFilteredSelected: true,
  };
}

/**
 * Normalizes a courier partner display name or code to its canonical courierCode.
 */
export function resolveCourierCodeFromPartnerName(partnerNameOrCode: string): string {
  const raw = String(partnerNameOrCode || '').trim().toLowerCase();
  if (!raw) return 'steadfast';
  if (raw.includes('steadfast') || raw === 'sf') return 'steadfast';
  if (raw.includes('pathao') || raw === 'pth') return 'pathao';
  if (raw.includes('redx') || raw === 'rdx') return 'redx';
  if (raw.includes('paperfly') || raw === 'pfy') return 'paperfly';
  if (raw.includes('carrybee') || raw === 'cb') return 'carrybee';
  if (raw.includes('sundarban') || raw === 'sdb') return 'sundarban';
  return raw;
}

/**
 * Checks whether a courier partner is configured and active with non-empty API Key & Secret.
 * 1-Click Courier Booking MUST NOT proceed unless this returns true.
 */
export function isCourierPartnerConfigured(
  courierIntegrations: any[],
  partnerNameOrCode: string
): boolean {
  if (!Array.isArray(courierIntegrations) || courierIntegrations.length === 0) {
    return false;
  }
  const targetCode = resolveCourierCodeFromPartnerName(partnerNameOrCode);
  const found = courierIntegrations.find(
    (item) => resolveCourierCodeFromPartnerName(item?.courierCode || '') === targetCode
  );
  if (!found) return false;
  const isActive = Boolean(found.isActive);
  const hasApiKey = String(found.apiKey || '').trim().length > 0;
  const hasApiSecret = String(found.apiSecret || '').trim().length > 0;
  return isActive && hasApiKey && hasApiSecret;
}

