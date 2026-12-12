// Pure utility functions for Store & Marketplace Coupon Code management

export type CouponDiscountType = 'FIXED_AMOUNT' | 'PERCENTAGE' | 'FREE_SHIPPING';

export interface ResellerCoupon {
  id: string;
  code: string; // e.g. "WELCOME100", "EID2026"
  titleEn: string;
  titleBn: string;
  discountType: CouponDiscountType;
  discountValue: number; // Amount in BDT or percentage %
  minOrderBdt: number; // Minimum order subtotal required
  maxDiscountBdt?: number; // Optional cap for percentage discounts
  maxUsageLimit: number; // 0 for unlimited, or e.g. 100
  usedCount: number;
  usageLimitPerCustomer: number; // Default 1
  startDate?: string;
  expiryDate?: string; // ISO string or YYYY-MM-DD
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  notes?: string;
}

export interface CouponValidationResult {
  isValid: boolean;
  errorBn?: string;
  errorEn?: string;
  coupon?: ResellerCoupon;
  discountBdt: number;
  isFreeShipping: boolean;
}

export function validateAndApplyCoupon(
  coupons: ResellerCoupon[],
  inputCode: string,
  subtotalBdt: number,
  shippingChargeBdt: number = 0
): CouponValidationResult {
  const cleanCode = String(inputCode || '').trim().toUpperCase();
  if (!cleanCode) {
    return {
      isValid: false,
      errorBn: 'দয়া করে কুপন কোড প্রবেশ করান।',
      errorEn: 'Please enter a coupon code.',
      discountBdt: 0,
      isFreeShipping: false,
    };
  }

  if (!Array.isArray(coupons) || coupons.length === 0) {
    return {
      isValid: false,
      errorBn: 'কোনো সক্রিয় কুপন কোড পাওয়া যায়নি।',
      errorEn: 'No active coupon code found.',
      discountBdt: 0,
      isFreeShipping: false,
    };
  }

  const matched = coupons.find(
    (c) => String(c.code).trim().toUpperCase() === cleanCode
  );

  if (!matched) {
    return {
      isValid: false,
      errorBn: 'অকার্যকর কুপন কোড। দয়া করে সঠিক কোড দিন।',
      errorEn: 'Invalid coupon code. Please enter a valid code.',
      discountBdt: 0,
      isFreeShipping: false,
    };
  }

  if (matched.status !== 'ACTIVE') {
    return {
      isValid: false,
      errorBn: 'এই কুপন কোডটি বর্তমানে নিষ্ক্রিয় রয়েছে।',
      errorEn: 'This coupon code is currently inactive.',
      discountBdt: 0,
      isFreeShipping: false,
    };
  }

  // Expiry check
  if (matched.expiryDate) {
    const expiryTimestamp = new Date(matched.expiryDate).getTime();
    if (!isNaN(expiryTimestamp) && Date.now() > expiryTimestamp) {
      return {
        isValid: false,
        errorBn: 'কুপন কোডটির মেয়াদ শেষ হয়ে গেছে।',
        errorEn: 'This coupon code has expired.',
        discountBdt: 0,
        isFreeShipping: false,
      };
    }
  }

  // Max usage limit check
  if (matched.maxUsageLimit > 0 && matched.usedCount >= matched.maxUsageLimit) {
    return {
      isValid: false,
      errorBn: 'এই কুপন কোডটির ব্যবহারের সীমা শেষ হয়ে গেছে।',
      errorEn: 'Maximum usage limit reached for this coupon code.',
      discountBdt: 0,
      isFreeShipping: false,
    };
  }

  // Minimum Order Check
  const safeSubtotal = Math.max(0, Math.round(Number(subtotalBdt) || 0));
  const minOrder = Math.max(0, Math.round(Number(matched.minOrderBdt) || 0));

  if (safeSubtotal < minOrder) {
    return {
      isValid: false,
      errorBn: `এই কুপন কোডটি ব্যবহার করতে সর্বনিম্ন ৳${minOrder.toLocaleString('en-US')} টাকার অর্ডার প্রয়োজন।`,
      errorEn: `Minimum order amount of ৳${minOrder.toLocaleString('en-US')} is required for this coupon.`,
      discountBdt: 0,
      isFreeShipping: false,
    };
  }

  // Compute discount amount
  let calculatedDiscountBdt = 0;
  let isFreeShipping = false;

  if (matched.discountType === 'FIXED_AMOUNT') {
    const fixedVal = Math.max(0, Math.round(Number(matched.discountValue) || 0));
    calculatedDiscountBdt = Math.min(safeSubtotal, fixedVal);
  } else if (matched.discountType === 'PERCENTAGE') {
    const percentVal = Math.min(100, Math.max(0, Number(matched.discountValue) || 0));
    let rawDiscount = Math.round((safeSubtotal * percentVal) / 100);
    if (matched.maxDiscountBdt && matched.maxDiscountBdt > 0) {
      rawDiscount = Math.min(rawDiscount, matched.maxDiscountBdt);
    }
    calculatedDiscountBdt = Math.min(safeSubtotal, rawDiscount);
  } else if (matched.discountType === 'FREE_SHIPPING') {
    isFreeShipping = true;
    calculatedDiscountBdt = Math.max(0, Math.round(Number(shippingChargeBdt) || 0));
  }

  return {
    isValid: true,
    coupon: matched,
    discountBdt: calculatedDiscountBdt,
    isFreeShipping,
  };
}

export const DEFAULT_DEMO_COUPONS: ResellerCoupon[] = [
  {
    id: 'cpn_welcome100',
    code: 'WELCOME100',
    titleEn: 'Welcome Bonus ৳100 Off',
    titleBn: 'ওয়েলকাম বোনাস ৳১০০ ডিসকাউন্ট',
    discountType: 'FIXED_AMOUNT',
    discountValue: 100,
    minOrderBdt: 500,
    maxUsageLimit: 500,
    usedCount: 42,
    usageLimitPerCustomer: 1,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    notes: 'For first-time store customers',
  },
  {
    id: 'cpn_eid2026',
    code: 'EID2026',
    titleEn: 'Festive Eid Special 10% Off',
    titleBn: 'ঈদ আনন্দ অফার ১০% ক্যাশব্যাক/ডিসকাউন্ট',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderBdt: 1000,
    maxDiscountBdt: 300,
    maxUsageLimit: 200,
    usedCount: 88,
    usageLimitPerCustomer: 1,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    notes: 'Eid promotional offer max ৳300 discount',
  },
  {
    id: 'cpn_freedel',
    code: 'FREEDELIVERY',
    titleEn: 'Free Delivery Special Coupon',
    titleBn: 'ফ্রি ডেলিভারি স্পেশাল কুপন',
    discountType: 'FREE_SHIPPING',
    discountValue: 0,
    minOrderBdt: 800,
    maxUsageLimit: 100,
    usedCount: 15,
    usageLimitPerCustomer: 2,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    notes: 'Waives shipping charge on orders above ৳800',
  },
];
