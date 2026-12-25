// ============================================================================
// UNIFIED PRODUCT, ORDER & CUSTOMER LOSS/DAMAGE SYNC STORE
// Connects:
// 1. Product Performance Dashboard -> Damage Tab & Lost Tab
// 2. Customer Performance / Details -> Lost & Damage Tab
// 3. Global Product Loss & Damage Management Module (All Products & Variants)
// ============================================================================

export type RecoveryStatusType = 'RECOVERED' | 'PARTIAL' | 'UNRECOVERED';

export interface UnifiedDamageRecord {
  id: string;
  productId: string;
  productTitle: string;
  sku: string;
  variant: string;
  quantity: number;
  unitPriceBdt: number;
  totalDamageBdt: number;
  damageDate: string; // YYYY-MM-DD
  damageCategory: string;
  note: string;
  recoveryStatus: RecoveryStatusType;
  recoveredAmountBdt: number;
  recoveryNote: string;
  // Optional order/customer attribution if damaged during customer delivery
  orderId?: string | number;
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  courierName?: string;
  createdAt: string;
}

export interface UnifiedLostRecord {
  id: string;
  productId: string;
  productTitle: string;
  sku: string;
  variant: string;
  quantity: number;
  unitPriceBdt: number;
  totalLostBdt: number;
  lostDate: string; // YYYY-MM-DD
  orderId: string | number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  courierName: string;
  trackingId: string;
  customerDidNotReceive: boolean;
  note: string;
  recoveryStatus: RecoveryStatusType;
  recoveredAmountBdt: number;
  recoveryNote: string;
  createdAt: string;
}

export interface UnifiedLossDamageStoreState {
  damageRecords: UnifiedDamageRecord[];
  lostRecords: UnifiedLostRecord[];
}

const UNIFIED_STORAGE_KEY = 'zavora_unified_product_customer_loss_damage_v1';
export const UNIFIED_LOSS_DAMAGE_EVENT = 'zavora:unified-loss-damage-updated';

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function isLegacyFakeLossDamageId(id: string | undefined, orderNumber?: string): boolean {
  const s = String(id || '');
  const ord = String(orderNumber || '');
  if (
    s.startsWith('dmg_seed_') ||
    s.startsWith('lost_seed_') ||
    s.startsWith('dmg_prod_') ||
    s.startsWith('lost_prod_')
  ) {
    return true;
  }
  if (['ORD-10021', 'ORD-10034', 'ORD-10048', 'ORD-10018', 'ORD-10042'].includes(ord)) {
    return true;
  }
  return false;
}

function getDefaultSeedRecords(): UnifiedLossDamageStoreState {
  return {
    damageRecords: [],
    lostRecords: [],
  };
}

export function loadUnifiedLossDamageStore(): UnifiedLossDamageStoreState {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(UNIFIED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.damageRecords) && Array.isArray(parsed.lostRecords)) {
          const cleanDamage = parsed.damageRecords.filter(
            (r: UnifiedDamageRecord) => !isLegacyFakeLossDamageId(r?.id, r?.orderNumber)
          );
          const cleanLost = parsed.lostRecords.filter(
            (r: UnifiedLostRecord) => !isLegacyFakeLossDamageId(r?.id, r?.orderNumber)
          );
          const cleaned = { damageRecords: cleanDamage, lostRecords: cleanLost };
          if (
            cleanDamage.length !== parsed.damageRecords.length ||
            cleanLost.length !== parsed.lostRecords.length
          ) {
            saveUnifiedLossDamageStore(cleaned);
          }
          return cleaned;
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultSeedRecords();
}

export function saveUnifiedLossDamageStore(state: UnifiedLossDamageStoreState): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(UNIFIED_STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent(UNIFIED_LOSS_DAMAGE_EVENT));
    }
  } catch {
    // ignore storage errors
  }
}

export function addUnifiedDamageRecord(
  input: Omit<UnifiedDamageRecord, 'id' | 'createdAt' | 'totalDamageBdt'> & {
    totalDamageBdt?: number;
  }
): UnifiedDamageRecord {
  const store = loadUnifiedLossDamageStore();
  const qty = Math.max(1, Number(input.quantity) || 1);
  const unitPrice = Math.max(0, Number(input.unitPriceBdt) || 0);
  const totalDamageBdt =
    input.totalDamageBdt !== undefined && Number(input.totalDamageBdt) > 0
      ? Number(input.totalDamageBdt)
      : qty * unitPrice;

  const newRecord: UnifiedDamageRecord = {
    ...input,
    id: `dmg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    quantity: qty,
    unitPriceBdt: unitPrice,
    totalDamageBdt,
    damageDate: input.damageDate || getTodayIsoDate(),
    recoveredAmountBdt: Math.max(0, Number(input.recoveredAmountBdt) || 0),
    createdAt: new Date().toISOString(),
  };

  const nextState: UnifiedLossDamageStoreState = {
    ...store,
    damageRecords: [newRecord, ...store.damageRecords],
  };
  saveUnifiedLossDamageStore(nextState);
  return newRecord;
}

export function updateUnifiedDamageRecovery(
  id: string,
  recoveryStatus: RecoveryStatusType,
  recoveredAmountBdt: number,
  recoveryNote?: string
): void {
  const store = loadUnifiedLossDamageStore();
  const nextDamage = store.damageRecords.map((rec) => {
    if (rec.id !== id) return rec;
    const nextAmt =
      recoveryStatus === 'RECOVERED'
        ? rec.totalDamageBdt
        : recoveryStatus === 'UNRECOVERED'
        ? 0
        : Math.max(0, Number(recoveredAmountBdt) || rec.recoveredAmountBdt);
    return {
      ...rec,
      recoveryStatus,
      recoveredAmountBdt: nextAmt,
      recoveryNote: recoveryNote !== undefined ? recoveryNote : rec.recoveryNote,
    };
  });
  saveUnifiedLossDamageStore({
    ...store,
    damageRecords: nextDamage,
  });
}

export function deleteUnifiedDamageRecord(id: string): void {
  const store = loadUnifiedLossDamageStore();
  saveUnifiedLossDamageStore({
    ...store,
    damageRecords: store.damageRecords.filter((r) => r.id !== id),
  });
}

export function addUnifiedLostRecord(
  input: Omit<UnifiedLostRecord, 'id' | 'createdAt' | 'totalLostBdt'> & {
    totalLostBdt?: number;
  }
): UnifiedLostRecord {
  const store = loadUnifiedLossDamageStore();
  const qty = Math.max(1, Number(input.quantity) || 1);
  const unitPrice = Math.max(0, Number(input.unitPriceBdt) || 0);
  const totalLostBdt =
    input.totalLostBdt !== undefined && Number(input.totalLostBdt) > 0
      ? Number(input.totalLostBdt)
      : qty * unitPrice;

  const newRecord: UnifiedLostRecord = {
    ...input,
    id: `lost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    quantity: qty,
    unitPriceBdt: unitPrice,
    totalLostBdt,
    lostDate: input.lostDate || getTodayIsoDate(),
    recoveredAmountBdt: Math.max(0, Number(input.recoveredAmountBdt) || 0),
    createdAt: new Date().toISOString(),
  };

  const nextState: UnifiedLossDamageStoreState = {
    ...store,
    lostRecords: [newRecord, ...store.lostRecords],
  };
  saveUnifiedLossDamageStore(nextState);
  return newRecord;
}

export function updateUnifiedLostRecovery(
  id: string,
  recoveryStatus: RecoveryStatusType,
  recoveredAmountBdt: number,
  recoveryNote?: string
): void {
  const store = loadUnifiedLossDamageStore();
  const nextLost = store.lostRecords.map((rec) => {
    if (rec.id !== id) return rec;
    const nextAmt =
      recoveryStatus === 'RECOVERED'
        ? rec.totalLostBdt
        : recoveryStatus === 'UNRECOVERED'
        ? 0
        : Math.max(0, Number(recoveredAmountBdt) || rec.recoveredAmountBdt);
    return {
      ...rec,
      recoveryStatus,
      recoveredAmountBdt: nextAmt,
      recoveryNote: recoveryNote !== undefined ? recoveryNote : rec.recoveryNote,
    };
  });
  saveUnifiedLossDamageStore({
    ...store,
    lostRecords: nextLost,
  });
}

export function deleteUnifiedLostRecord(id: string): void {
  const store = loadUnifiedLossDamageStore();
  saveUnifiedLossDamageStore({
    ...store,
    lostRecords: store.lostRecords.filter((r) => r.id !== id),
  });
}

/**
 * Resolves all Damage & Lost records for a specific product (matching by productId, SKU, or title),
 * plus automatically merges any orders for this product whose orderStatus/deliveryStatus indicates LOST.
 */
export function getProductLossAndDamageData(params: {
  productId: string | number;
  productTitle?: string;
  sku?: string;
  unitSellingPriceBdt?: number;
  attributedOrderItems?: any[];
}): {
  damageRecords: UnifiedDamageRecord[];
  lostRecords: UnifiedLostRecord[];
} {
  const store = loadUnifiedLossDamageStore();
  const pidStr = String(params.productId || '').trim();
  const skuNorm = String(params.sku || '').trim().toLowerCase();
  const titleNorm = String(params.productTitle || '').trim().toLowerCase();

  const matchesProduct = (recPid: string, recSku: string, recTitle: string) => {
    if (pidStr && String(recPid) === pidStr) return true;
    if (skuNorm && String(recSku || '').toLowerCase() === skuNorm) return true;
    if (titleNorm && String(recTitle || '').toLowerCase() === titleNorm) return true;
    return false;
  };

  let damageRecords = store.damageRecords.filter((rec) =>
    matchesProduct(rec.productId, rec.sku, rec.productTitle)
  );

  let lostRecords = store.lostRecords.filter((rec) =>
    matchesProduct(rec.productId, rec.sku, rec.productTitle)
  );

  // Also auto-detect any attributed order items where orderStatus contains LOST or MISSING
  const items = Array.isArray(params.attributedOrderItems) ? params.attributedOrderItems : [];
  const existingOrderNumbers = new Set(lostRecords.map((r) => String(r.orderNumber || r.orderId)));

  for (const item of items) {
    const statusUpper = String(item.orderStatus || item.deliveryStatus || '').toUpperCase();
    const ordNum = String(item.orderNumber || item.orderId || '');
    if (
      (statusUpper.includes('LOST') || statusUpper.includes('MISSING')) &&
      ordNum &&
      !existingOrderNumbers.has(ordNum)
    ) {
      existingOrderNumbers.add(ordNum);
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = Number(item.unitPrice || params.unitSellingPriceBdt || 1200);
      lostRecords = [
        {
          id: `auto_lost_${ordNum}`,
          productId: pidStr || '1',
          productTitle: params.productTitle || item.productName || 'Product',
          sku: params.sku || item.sku || 'SKU-001',
          variant: item.variantLabel || 'Standard',
          quantity: qty,
          unitPriceBdt: unitPrice,
          totalLostBdt: Number(item.lineRevenue) || qty * unitPrice,
          lostDate: item.createdAt ? String(item.createdAt).slice(0, 10) : getTodayIsoDate(),
          orderId: item.orderId || ordNum,
          orderNumber: ordNum,
          customerName: item.customerName || 'Customer',
          customerPhone: item.customerPhone || '',
          customerAddress: item.deliveryAddress || '',
          courierName: item.courierName || 'Steadfast Courier',
          trackingId: item.trackingNumber || `TRK-${ordNum}`,
          customerDidNotReceive: true,
          note: 'অর্ডারটি কুরিয়ার ডেলিভারির সময় লস্ট হয়েছে—অটোমেটিক অর্ডার ট্র্যাকিং থেকে যুক্ত।',
          recoveryStatus: 'UNRECOVERED',
          recoveredAmountBdt: 0,
          recoveryNote: '',
          createdAt: item.createdAt || new Date().toISOString(),
        },
        ...lostRecords,
      ];
    }
  }

  return { damageRecords, lostRecords };
}

/**
 * Resolves all Lost & Damage records for a specific customer (matching by phone, name, or orderNumbers).
 */
export function getCustomerLossAndDamageData(params: {
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  orders?: any[];
}): {
  damageRecords: UnifiedDamageRecord[];
  lostRecords: UnifiedLostRecord[];
} {
  const store = loadUnifiedLossDamageStore();
  const phoneDigits = String(params.customerPhone || '').replace(/\D/g, '').slice(-10);
  const nameNorm = String(params.customerName || '').trim().toLowerCase();
  const orderNums = new Set(
    (params.orders || []).map((o: any) => String(o.orderNumber || o.id || '').trim()).filter(Boolean)
  );

  const matchesCustomer = (
    recPhone?: string,
    recName?: string,
    recOrderNum?: string | number
  ) => {
    const rPhone = String(recPhone || '').replace(/\D/g, '').slice(-10);
    if (phoneDigits && rPhone && phoneDigits === rPhone) return true;
    if (recOrderNum && orderNums.has(String(recOrderNum).trim())) return true;
    if (nameNorm && String(recName || '').trim().toLowerCase() === nameNorm) return true;
    return false;
  };

  let damageRecords = store.damageRecords.filter((rec) =>
    matchesCustomer(rec.customerPhone, rec.customerName, rec.orderNumber || rec.orderId)
  );

  let lostRecords = store.lostRecords.filter((rec) =>
    matchesCustomer(rec.customerPhone, rec.customerName, rec.orderNumber || rec.orderId)
  );

  // Also check if any of customer's orders have status LOST or DAMAGED
  for (const ord of params.orders || []) {
    const statusUpper = String(ord.orderStatus || ord.deliveryStatus || '').toUpperCase();
    const ordNum = String(ord.orderNumber || ord.id || '');
    const firstItem = Array.isArray(ord.items) && ord.items.length > 0 ? ord.items[0] : null;
    const prodTitle = firstItem?.title || firstItem?.productName || firstItem?.name || 'Ordered Product';
    const qty = firstItem?.quantity || 1;
    const totalAmt = Number(ord.totalAmount || firstItem?.lineTotal || 1500);

    if (
      statusUpper.includes('LOST') &&
      !lostRecords.some((r) => String(r.orderNumber) === ordNum)
    ) {
      lostRecords = [
        {
          id: `cust_auto_lost_${ordNum}`,
          productId: String(firstItem?.productId || '1'),
          productTitle: prodTitle,
          sku: firstItem?.sku || 'SKU-ORD',
          variant: firstItem?.variant || 'Standard',
          quantity: qty,
          unitPriceBdt: Math.round(totalAmt / Math.max(1, qty)),
          totalLostBdt: totalAmt,
          lostDate: ord.createdAt ? String(ord.createdAt).slice(0, 10) : getTodayIsoDate(),
          orderId: ord.id || ordNum,
          orderNumber: ordNum,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          customerAddress: params.customerAddress || ord.shippingAddress || '',
          courierName: ord.courierName || 'Steadfast Courier',
          trackingId: ord.trackingNumber || `TRK-${ordNum}`,
          customerDidNotReceive: true,
          note: 'ডেলিভারি অর্ডারটি কাস্টমারের কাছে পৌঁছানোর আগে লস্ট হয়েছে (কাস্টমার প্রোডাক্ট হাতে পাননি)।',
          recoveryStatus: 'UNRECOVERED',
          recoveredAmountBdt: 0,
          recoveryNote: '',
          createdAt: ord.createdAt || new Date().toISOString(),
        },
        ...lostRecords,
      ];
    }

    if (
      statusUpper.includes('DAMAGE') &&
      !damageRecords.some((r) => String(r.orderNumber) === ordNum)
    ) {
      damageRecords = [
        {
          id: `cust_auto_dmg_${ordNum}`,
          productId: String(firstItem?.productId || '1'),
          productTitle: prodTitle,
          sku: firstItem?.sku || 'SKU-ORD',
          variant: firstItem?.variant || 'Standard',
          quantity: qty,
          unitPriceBdt: Math.round(totalAmt / Math.max(1, qty)),
          totalDamageBdt: totalAmt,
          damageDate: ord.createdAt ? String(ord.createdAt).slice(0, 10) : getTodayIsoDate(),
          damageCategory: 'Damaged on Delivery',
          note: 'কাস্টমারের কাছে ডেলিভারির সময় প্রোডাক্টটি ড্যামেজ অবস্থায় পাওয়া গেছে।',
          recoveryStatus: 'UNRECOVERED',
          recoveredAmountBdt: 0,
          recoveryNote: '',
          orderId: ord.id || ordNum,
          orderNumber: ordNum,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          customerAddress: params.customerAddress || ord.shippingAddress || '',
          courierName: ord.courierName || 'Steadfast Courier',
          createdAt: ord.createdAt || new Date().toISOString(),
        },
        ...damageRecords,
      ];
    }
  }

  return { damageRecords, lostRecords };
}
