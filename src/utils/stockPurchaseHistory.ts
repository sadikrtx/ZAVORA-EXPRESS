import { LanguageCode, formatNumber } from './businessRules';

export interface StockPurchaseRecord {
  id: string;
  productId: number | string;
  productTitle: string;
  productTitleBn?: string;
  sku: string;
  category: string;
  imageUrl?: string;
  purchasedQuantity: number;
  previousStock: number;
  newStock: number;
  unitCostBdt: number;
  totalCostBdt: number;
  purchaseDateIso: string; // YYYY-MM-DD or full ISO string
  purchaseTimeText: string;
  dayOfWeekIndex: number; // 0 (Sunday) - 6 (Saturday)
  dayOfWeekBn: string;
  dayOfWeekEn: string;
  formattedDateBn: string;
  formattedDateEn: string;
  supplierName: string;
  referenceNo: string;
  note?: string;
}

export const BENGALI_WEEKDAYS: readonly string[] = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

export const ENGLISH_WEEKDAYS: readonly string[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const BENGALI_MONTHS: readonly string[] = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const ENGLISH_MONTHS: readonly string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Parses a date string (YYYY-MM-DD or ISO) into a local Date object without timezone drift
 */
export function parsePurchaseDate(dateInput: string | Date): Date {
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? new Date() : dateInput;
  }
  const clean = String(dateInput || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }
  const parsed = new Date(clean);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Returns formatted date & weekday metadata in both Bengali and English
 */
export function getPurchaseDateMeta(dateInput: string | Date): {
  dayOfWeekIndex: number;
  dayOfWeekBn: string;
  dayOfWeekEn: string;
  formattedDateBn: string;
  formattedDateEn: string;
  isoDateOnly: string;
} {
  const dt = parsePurchaseDate(dateInput);
  const dayOfWeekIndex = dt.getDay();
  const day = dt.getDate();
  const monthIdx = dt.getMonth();
  const year = dt.getFullYear();

  const dayBn = formatNumber(day, 'bn');
  const yearBn = formatNumber(year, 'bn').replace(/,/g, '');
  const formattedDateBn = `${dayBn} ${BENGALI_MONTHS[monthIdx]} ${yearBn}`;
  const formattedDateEn = `${day} ${ENGLISH_MONTHS[monthIdx]} ${year}`;

  const yyyy = String(year);
  const mm = String(monthIdx + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    dayOfWeekIndex,
    dayOfWeekBn: BENGALI_WEEKDAYS[dayOfWeekIndex],
    dayOfWeekEn: ENGLISH_WEEKDAYS[dayOfWeekIndex],
    formattedDateBn,
    formattedDateEn,
    isoDateOnly: `${yyyy}-${mm}-${dd}`,
  };
}

/**
 * Creates a structured StockPurchaseRecord
 */
export function createStockPurchaseRecord(params: {
  id?: string;
  productId: number | string;
  productTitle: string;
  productTitleBn?: string;
  sku?: string;
  category?: string;
  imageUrl?: string;
  purchasedQuantity: number;
  previousStock: number;
  unitCostBdt?: number;
  purchaseDate?: string | Date;
  purchaseTimeText?: string;
  supplierName?: string;
  referenceNo?: string;
  note?: string;
}): StockPurchaseRecord {
  const qty = Math.max(1, Math.round(Number(params.purchasedQuantity) || 1));
  const prev = Math.max(0, Math.round(Number(params.previousStock) || 0));
  const unitCost = Math.max(0, Math.round(Number(params.unitCostBdt) || 0));
  const meta = getPurchaseDateMeta(params.purchaseDate || new Date());

  return {
    id: params.id || `pur_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    productId: params.productId,
    productTitle: params.productTitle,
    productTitleBn: params.productTitleBn || params.productTitle,
    sku: params.sku || 'SKU-GEN',
    category: params.category || 'General',
    imageUrl: params.imageUrl,
    purchasedQuantity: qty,
    previousStock: prev,
    newStock: prev + qty,
    unitCostBdt: unitCost,
    totalCostBdt: qty * unitCost,
    purchaseDateIso: meta.isoDateOnly,
    purchaseTimeText: params.purchaseTimeText || 'দুপুর ০২:৩০ মি.',
    dayOfWeekIndex: meta.dayOfWeekIndex,
    dayOfWeekBn: meta.dayOfWeekBn,
    dayOfWeekEn: meta.dayOfWeekEn,
    formattedDateBn: meta.formattedDateBn,
    formattedDateEn: meta.formattedDateEn,
    supplierName: params.supplierName || 'নিজস্ব ওয়্যারহাউস সাপ্লাই',
    referenceNo: params.referenceNo || `#PUR-${String(Math.floor(1000 + Math.random() * 9000))}`,
    note: params.note || 'স্টক রিস্টক ও পারচেস এন্ট্রি',
  };
}

/**
 * Builds deterministic initial purchase history seeded from the reseller's own products
 */
export function buildInitialStockPurchaseHistory(ownProducts: any[]): StockPurchaseRecord[] {
  const p0 = ownProducts[0] || {
    id: 101,
    title: 'Dhakai Benarasi Katan Saree',
    titleBn: 'ঢাকাই বেনারসি কাতান শাড়ি',
    sku: 'DSS-BEN-01',
    category: 'Jamdani & Saree',
    stockQuantity: 18,
    costPriceBdt: 2800,
    sellingPriceBdt: 4200,
  };
  const p1 = ownProducts[1] || {
    id: 102,
    title: 'Artisanal Leather Tote Bag',
    titleBn: 'আর্টিসানাল লেদার টোট ব্যাগ',
    sku: 'DSS-BAG-02',
    category: 'Leather & Bags',
    stockQuantity: 50,
    costPriceBdt: 1450,
    sellingPriceBdt: 2290,
  };
  const p2 = ownProducts[2] || {
    id: 103,
    title: 'Premium Embroidered Panjabi',
    titleBn: 'প্রিমিয়াম এমব্রয়ডারি পাঞ্জাবি',
    sku: 'DSS-PNJ-03',
    category: 'Panjabi & Kurta',
    stockQuantity: 35,
    costPriceBdt: 1350,
    sellingPriceBdt: 2150,
  };
  const p3 = ownProducts[3] || {
    id: 104,
    title: 'Handloom Dhakai Jamdani Saree',
    titleBn: 'হ্যান্ডলুম ঢাকাই জামদানি শাড়ি',
    sku: 'DSS-JAM-04',
    category: 'Jamdani & Saree',
    stockQuantity: 23,
    costPriceBdt: 3200,
    sellingPriceBdt: 4800,
  };

  return [
    createStockPurchaseRecord({
      id: 'pur_seed_1',
      productId: p0.id,
      productTitle: p0.title,
      productTitleBn: p0.titleBn || p0.title,
      sku: p0.sku || 'DSS-BEN-01',
      category: p0.category || 'Jamdani & Saree',
      imageUrl: p0.imageUrl,
      purchasedQuantity: 25,
      previousStock: Math.max(0, Number(p0.stockQuantity || 25) - 25),
      unitCostBdt: Number(p0.costPriceBdt || Math.round(Number(p0.sellingPriceBdt || 2500) * 0.68)),
      purchaseDate: '2026-10-27',
      purchaseTimeText: 'সকাল ১১:২০ মি.',
      supplierName: 'মিরপুর বেনারসি তাঁত ঘর',
      referenceNo: '#PUR-4082',
      note: 'সাপ্তাহিক নতুন কালেকশন পারচেস',
    }),
    createStockPurchaseRecord({
      id: 'pur_seed_2',
      productId: p1.id,
      productTitle: p1.title,
      productTitleBn: p1.titleBn || p1.title,
      sku: p1.sku || 'DSS-BAG-02',
      category: p1.category || 'Leather & Bags',
      imageUrl: p1.imageUrl,
      purchasedQuantity: 40,
      previousStock: 10,
      unitCostBdt: Number(p1.costPriceBdt || Math.round(Number(p1.sellingPriceBdt || 1800) * 0.65)),
      purchaseDate: '2026-10-25',
      purchaseTimeText: 'বিকেল ০৪:১৫ মি.',
      supplierName: 'হাজারীবাগ লেদার ওয়ার্কস',
      referenceNo: '#PUR-4075',
      note: 'প্রিমিয়াম ব্যাচ রিস্টক',
    }),
    createStockPurchaseRecord({
      id: 'pur_seed_3',
      productId: p2.id,
      productTitle: p2.title,
      productTitleBn: p2.titleBn || p2.title,
      sku: p2.sku || 'DSS-PNJ-03',
      category: p2.category || 'Panjabi & Kurta',
      imageUrl: p2.imageUrl,
      purchasedQuantity: 30,
      previousStock: 5,
      unitCostBdt: Number(p2.costPriceBdt || Math.round(Number(p2.sellingPriceBdt || 2200) * 0.7)),
      purchaseDate: '2026-10-22',
      purchaseTimeText: 'দুপুর ০১:৪৫ মি.',
      supplierName: 'আড়ং ক্রাফট সাপ্লাই হাব',
      referenceNo: '#PUR-4061',
      note: 'উৎসব স্পেশাল স্টক পারচেস',
    }),
    createStockPurchaseRecord({
      id: 'pur_seed_4',
      productId: p3.id,
      productTitle: p3.title,
      productTitleBn: p3.titleBn || p3.title,
      sku: p3.sku || 'DSS-JAM-04',
      category: p3.category || 'Jamdani & Saree',
      imageUrl: p3.imageUrl,
      purchasedQuantity: 15,
      previousStock: 8,
      unitCostBdt: Number(p3.costPriceBdt || Math.round(Number(p3.sellingPriceBdt || 2500) * 0.68)),
      purchaseDate: '2026-10-19',
      purchaseTimeText: 'সন্ধ্যা ০৬:১০ মি.',
      supplierName: 'নারায়ণগঞ্জ জামদানি পল্লী',
      referenceNo: '#PUR-4049',
      note: 'লো-স্টক ইমার্জেন্সি পারচেস',
    }),
  ];
}

export function filterStockPurchaseHistory(
  records: StockPurchaseRecord[],
  options: {
    searchQuery?: string;
    dayOfWeekIndex?: number | 'ALL';
    dateFilter?: string;
  }
): StockPurchaseRecord[] {
  const q = (options.searchQuery || '').trim().toLowerCase();
  return records.filter((rec) => {
    if (options.dayOfWeekIndex !== undefined && options.dayOfWeekIndex !== 'ALL') {
      if (rec.dayOfWeekIndex !== options.dayOfWeekIndex) return false;
    }
    if (options.dateFilter && options.dateFilter.trim() !== '') {
      if (rec.purchaseDateIso !== options.dateFilter.trim()) return false;
    }
    if (!q) return true;
    return (
      rec.productTitle.toLowerCase().includes(q) ||
      (rec.productTitleBn || '').toLowerCase().includes(q) ||
      rec.sku.toLowerCase().includes(q) ||
      rec.supplierName.toLowerCase().includes(q) ||
      rec.referenceNo.toLowerCase().includes(q) ||
      rec.dayOfWeekBn.toLowerCase().includes(q) ||
      rec.dayOfWeekEn.toLowerCase().includes(q) ||
      rec.formattedDateBn.toLowerCase().includes(q) ||
      rec.formattedDateEn.toLowerCase().includes(q)
    );
  });
}

export function summarizeStockPurchaseHistory(records: StockPurchaseRecord[]): {
  totalEntries: number;
  totalPurchasedUnits: number;
  totalPurchaseCostBdt: number;
  latestRecord: StockPurchaseRecord | null;
} {
  const totalEntries = records.length;
  const totalPurchasedUnits = records.reduce((sum, r) => sum + Number(r.purchasedQuantity || 0), 0);
  const totalPurchaseCostBdt = records.reduce((sum, r) => sum + Number(r.totalCostBdt || 0), 0);
  const latestRecord = records.length > 0 ? records[0] : null;
  return {
    totalEntries,
    totalPurchasedUnits,
    totalPurchaseCostBdt,
    latestRecord,
  };
}
