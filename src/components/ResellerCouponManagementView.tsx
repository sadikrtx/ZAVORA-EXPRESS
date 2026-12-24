import React, { useState, useMemo } from 'react';
import {
  Tags,
  Plus,
  Search,
  Copy,
  Check,
  Percent,
  DollarSign,
  Truck,
  Trash2,
  Edit3,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  AlertCircle,
  TrendingUp,
  X,
  Filter,
  RefreshCw,
} from 'lucide-react';
import {
  ResellerCoupon,
  CouponDiscountType,
  DEFAULT_DEMO_COUPONS,
} from '../utils/couponLogic';
import { LanguageCode, formatBdt } from '../utils/businessRules';

interface ResellerCouponManagementViewProps {
  lang: LanguageCode;
  coupons?: ResellerCoupon[];
  onSaveCoupons?: (coupons: ResellerCoupon[]) => void;
  showNotice?: (type: 'success' | 'error', message: string) => void;
}

export const ResellerCouponManagementView: React.FC<ResellerCouponManagementViewProps> = ({
  lang,
  coupons: initialCoupons = DEFAULT_DEMO_COUPONS,
  onSaveCoupons,
  showNotice,
}) => {
  const [coupons, setCoupons] = useState<ResellerCoupon[]>(initialCoupons);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'EXPIRED' | 'INACTIVE'>('ALL');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<ResellerCoupon | null>(null);

  // Form Fields
  const [code, setCode] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('FIXED_AMOUNT');
  const [discountValue, setDiscountValue] = useState('100');
  const [minOrderBdt, setMinOrderBdt] = useState('500');
  const [maxDiscountBdt, setMaxDiscountBdt] = useState('');
  const [maxUsageLimit, setMaxUsageLimit] = useState('100');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  const updateCouponsList = (newList: ResellerCoupon[]) => {
    setCoupons(newList);
    if (onSaveCoupons) {
      onSaveCoupons(newList);
    }
  };

  const handleCopyCode = (cCode: string) => {
    navigator.clipboard.writeText(cCode);
    setCopiedCode(cCode);
    setTimeout(() => setCopiedCode(null), 2000);
    if (showNotice) {
      showNotice(
        'success',
        lang === 'bn' ? `কুপন কোড "${cCode}" কপি করা হয়েছে!` : `Coupon code "${cCode}" copied!`
      );
    }
  };

  const handleGenerateRandomCode = () => {
    const prefixes = ['SAVE', 'K2026', 'DEAL', 'OFF', 'MEGA', 'VIP'];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(100 + Math.random() * 900);
    setCode(`${randomPrefix}${randomNum}`);
  };

  const handleOpenCreateModal = () => {
    setEditingCoupon(null);
    handleGenerateRandomCode();
    setTitleBn('বিশেষ ডিসকাউন্ট কুপন');
    setTitleEn('Special Discount Coupon');
    setDiscountType('FIXED_AMOUNT');
    setDiscountValue('100');
    setMinOrderBdt('500');
    setMaxDiscountBdt('');
    setMaxUsageLimit('100');
    setExpiryDate('');
    setNotes('');
    setStatus('ACTIVE');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (coupon: ResellerCoupon) => {
    setEditingCoupon(coupon);
    setCode(coupon.code);
    setTitleBn(coupon.titleBn || '');
    setTitleEn(coupon.titleEn || '');
    setDiscountType(coupon.discountType);
    setDiscountValue(String(coupon.discountValue || 0));
    setMinOrderBdt(String(coupon.minOrderBdt || 0));
    setMaxDiscountBdt(coupon.maxDiscountBdt ? String(coupon.maxDiscountBdt) : '');
    setMaxUsageLimit(String(coupon.maxUsageLimit || 0));
    setExpiryDate(coupon.expiryDate ? coupon.expiryDate.split('T')[0] : '');
    setNotes(coupon.notes || '');
    setStatus(coupon.status);
    setIsModalOpen(true);
  };

  const handleToggleStatus = (id: string) => {
    const updated = coupons.map((item) => {
      if (item.id === id) {
        const nextStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        return { ...item, status: nextStatus as 'ACTIVE' | 'INACTIVE' };
      }
      return item;
    });
    updateCouponsList(updated);
    if (showNotice) {
      showNotice(
        'success',
        lang === 'bn' ? 'কুপন স্ট্যাটাস পরিবর্তন করা হয়েছে।' : 'Coupon status updated.'
      );
    }
  };

  const handleDeleteCoupon = (id: string) => {
    if (
      window.confirm(
        lang === 'bn'
          ? 'আপনি কি নিশ্চিত যে এই কুপনটি মুছে ফেলতে চান?'
          : 'Are you sure you want to delete this coupon?'
      )
    ) {
      const filtered = coupons.filter((c) => c.id !== id);
      updateCouponsList(filtered);
      if (showNotice) {
        showNotice(
          'success',
          lang === 'bn' ? 'কুপন কোড মুছে ফেলা হয়েছে।' : 'Coupon deleted successfully.'
        );
      }
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      if (showNotice)
        showNotice(
          'error',
          lang === 'bn' ? 'দয়া করে কুপন কোড নাম লিখুন।' : 'Please enter coupon code.'
        );
      return;
    }

    const val = Number(discountValue) || 0;
    const minOrder = Number(minOrderBdt) || 0;
    const maxLimit = Number(maxUsageLimit) || 0;
    const maxCap = maxDiscountBdt ? Number(maxDiscountBdt) : undefined;

    if (editingCoupon) {
      // Edit existing
      const updated = coupons.map((c) => {
        if (c.id === editingCoupon.id) {
          return {
            ...c,
            code: cleanCode,
            titleBn: titleBn || cleanCode,
            titleEn: titleEn || cleanCode,
            discountType,
            discountValue: val,
            minOrderBdt: minOrder,
            maxDiscountBdt: maxCap,
            maxUsageLimit: maxLimit,
            expiryDate: expiryDate ? new Date(expiryDate).toISOString() : undefined,
            notes,
            status,
          };
        }
        return c;
      });
      updateCouponsList(updated);
      if (showNotice)
        showNotice('success', lang === 'bn' ? 'কুপন আপডেট করা হয়েছে!' : 'Coupon updated!');
    } else {
      // Check duplicate code
      if (coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
        if (showNotice)
          showNotice(
            'error',
            lang === 'bn'
              ? 'এই কুপন কোডটি ইতিপূর্বে তৈরি করা হয়েছে।'
              : 'This coupon code already exists.'
          );
        return;
      }
      const newCoupon: ResellerCoupon = {
        id: `cpn_${Date.now()}`,
        code: cleanCode,
        titleBn: titleBn || cleanCode,
        titleEn: titleEn || cleanCode,
        discountType,
        discountValue: val,
        minOrderBdt: minOrder,
        maxDiscountBdt: maxCap,
        maxUsageLimit: maxLimit,
        usedCount: 0,
        usageLimitPerCustomer: 1,
        expiryDate: expiryDate ? new Date(expiryDate).toISOString() : undefined,
        notes,
        status,
        createdAt: new Date().toISOString(),
      };
      updateCouponsList([newCoupon, ...coupons]);
      if (showNotice)
        showNotice('success', lang === 'bn' ? 'নতুন কুপন তৈরি হয়েছে!' : 'New coupon created!');
    }

    setIsModalOpen(false);
  };

  // Filtered Coupons
  const filteredCoupons = useMemo(() => {
    return coupons.filter((c) => {
      const matchQuery =
        c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.titleBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.titleEn.toLowerCase().includes(searchQuery.toLowerCase());

      const isExpired = c.expiryDate && new Date(c.expiryDate).getTime() < Date.now();

      if (!matchQuery) return false;

      if (activeTab === 'ACTIVE') return c.status === 'ACTIVE' && !isExpired;
      if (activeTab === 'INACTIVE') return c.status === 'INACTIVE';
      if (activeTab === 'EXPIRED') return isExpired;
      return true;
    });
  }, [coupons, searchQuery, activeTab]);

  // Statistics
  const stats = useMemo(() => {
    const total = coupons.length;
    const active = coupons.filter(
      (c) => c.status === 'ACTIVE' && (!c.expiryDate || new Date(c.expiryDate).getTime() >= Date.now())
    ).length;
    const totalUses = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);
    const estDiscountBdt = coupons.reduce((sum, c) => {
      const avgVal = c.discountType === 'FIXED_AMOUNT' ? c.discountValue : 120;
      return sum + c.usedCount * avgVal;
    }, 0);

    return { total, active, totalUses, estDiscountBdt };
  }, [coupons]);

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                {lang === 'bn' ? 'কুপন কোড ও প্রমোশনাল প্রমোশন' : 'Coupon Codes & Promo Management'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'আপনার স্টোরের জন্য কুপন কোড তৈরি করুন এবং চেকআউটে গ্রাহকদের বিশেষ ছাড় দিন।'
                  : 'Create promotional coupon codes and offer discounts at customer checkout.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-xl font-medium text-xs shadow-sm transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'bn' ? 'নতুন কুপন ক্রিয়েট করুন' : 'Create New Coupon'}</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">
            {lang === 'bn' ? 'মোট কুপন কোড' : 'Total Coupons'}
          </div>
          <div className="text-xl font-black text-slate-900 mt-1">{stats.total}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium text-emerald-600 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'সক্রিয় কুপন' : 'Active Coupons'}</span>
          </div>
          <div className="text-xl font-black text-emerald-700 mt-1">{stats.active}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">
            {lang === 'bn' ? 'মোট ব্যবহার' : 'Total Redemptions'}
          </div>
          <div className="text-xl font-black text-indigo-600 mt-1">{stats.totalUses} {lang === 'bn' ? 'বার' : 'times'}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">
            {lang === 'bn' ? 'মোট ছাড় দেওয়া হয়েছে' : 'Total Dispersed Savings'}
          </div>
          <div className="text-xl font-black text-slate-900 mt-1">৳{stats.estDiscountBdt.toLocaleString('en-US')}</div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'ALL'
                  ? 'bg-white text-indigo-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'bn' ? 'সকল কুপন' : 'All'} ({coupons.length})
            </button>
            <button
              onClick={() => setActiveTab('ACTIVE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'ACTIVE'
                  ? 'bg-white text-emerald-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'bn' ? 'সক্রিয়' : 'Active'} ({stats.active})
            </button>
            <button
              onClick={() => setActiveTab('INACTIVE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                activeTab === 'INACTIVE'
                  ? 'bg-white text-slate-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'bn' ? 'কুপন কোড সার্চ করুন...' : 'Search coupon code...'}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
            />
          </div>
        </div>

        {/* Coupons Table / Grid */}
        {filteredCoupons.length === 0 ? (
          <div className="py-12 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
            <Tags className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-600">
              {lang === 'bn' ? 'কোনো কুপন কোড পাওয়া যায়নি।' : 'No coupon codes found.'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {lang === 'bn'
                ? 'নতুন কুপন তৈরি করতে উপরের "নতুন কুপন ক্রিয়েট করুন" বাটনে ক্লিক করুন।'
                : 'Click "Create New Coupon" to start offering promo discounts.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">{lang === 'bn' ? 'কুপন কোড' : 'Coupon Code'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'ছাড়ের বিবরণ' : 'Discount Offer'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'সর্বনিম্ন অর্ডার' : 'Min Spend'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'ব্যবহার / সীমা' : 'Usage / Limit'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCoupons.map((item) => {
                  const isExpired =
                    item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg border border-indigo-200/80 tracking-wide">
                            {item.code}
                          </span>
                          <button
                            onClick={() => handleCopyCode(item.code)}
                            title={lang === 'bn' ? 'কপি করুন' : 'Copy Code'}
                            className="p-1 hover:bg-slate-200/70 rounded-md text-slate-500 hover:text-indigo-600 transition cursor-pointer"
                          >
                            {copiedCode === item.code ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                          {lang === 'bn' ? item.titleBn : item.titleEn}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-medium">
                        {item.discountType === 'FIXED_AMOUNT' && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                            ৳{item.discountValue} {lang === 'bn' ? 'ফ্ল্যাট ছাড়' : 'Flat Off'}
                          </span>
                        )}
                        {item.discountType === 'PERCENTAGE' && (
                          <span className="inline-flex items-center gap-1 text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200/60">
                            {item.discountValue}% {lang === 'bn' ? 'ছাড়' : 'Off'}
                            {item.maxDiscountBdt ? ` (max ৳${item.maxDiscountBdt})` : ''}
                          </span>
                        )}
                        {item.discountType === 'FREE_SHIPPING' && (
                          <span className="inline-flex items-center gap-1 text-sky-700 font-bold bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200/60">
                            <Truck className="w-3 h-3" />
                            {lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Shipping'}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        ৳{item.minOrderBdt.toLocaleString('en-US')}
                      </td>

                      <td className="py-3.5 px-4 font-medium">
                        <div className="text-slate-900">
                          {item.usedCount} / {item.maxUsageLimit > 0 ? item.maxUsageLimit : '∞'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {lang === 'bn' ? 'বার ব্যবহৃত' : 'times used'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {isExpired ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-amber-200">
                            <Clock className="w-3 h-3" />
                            {lang === 'bn' ? 'মেয়াদোত্তীর্ণ' : 'Expired'}
                          </span>
                        ) : item.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            {lang === 'bn' ? 'সক্রিয়' : 'Active'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-slate-200">
                            <XCircle className="w-3 h-3" />
                            {lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right space-x-1">
                        <button
                          onClick={() => handleToggleStatus(item.id)}
                          className="px-2 py-1 text-[11px] rounded-lg font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
                        >
                          {item.status === 'ACTIVE'
                            ? lang === 'bn'
                              ? 'বন্ধ করুন'
                              : 'Disable'
                            : lang === 'bn'
                            ? 'চালু করুন'
                            : 'Enable'}
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(item)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                          title={lang === 'bn' ? 'এডিট করুন' : 'Edit Coupon'}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDeleteCoupon(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title={lang === 'bn' ? 'ডিলিট করুন' : 'Delete Coupon'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Coupon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Tags className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingCoupon
                    ? lang === 'bn'
                      ? 'কুপন কোড সম্পাদনা করুন'
                      : 'Edit Coupon Code'
                    : lang === 'bn'
                    ? 'নতুন কুপন কোড তৈরি করুন'
                    : 'Create New Coupon Code'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Coupon Code Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {lang === 'bn' ? 'কুপন কোড (Coupon Code)' : 'Coupon Code'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateRandomCode}
                    className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{lang === 'bn' ? 'অটো জেনারেট করুন' : 'Auto Generate'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder={lang === 'bn' ? 'কুপন কোড লিখুন' : 'Enter coupon code'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 text-sm transition"
                />
              </div>

              {/* Title Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কুপন নাম (বাংলা)' : 'Title (Bangla)'}
                  </label>
                  <input
                    type="text"
                    value={titleBn}
                    onChange={(e) => setTitleBn(e.target.value)}
                    placeholder="e.g. ওয়েলকাম ছাড় ৳১০০"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কুপন নাম (English)' : 'Title (English)'}
                  </label>
                  <input
                    type="text"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="e.g. Welcome ৳100 Off"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              {/* Discount Type Radio Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {lang === 'bn' ? 'ছাড়ের ধরণ (Discount Type)' : 'Discount Type'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDiscountType('FIXED_AMOUNT')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                      discountType === 'FIXED_AMOUNT'
                        ? 'border-indigo-600 bg-indigo-50/80 text-indigo-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>{lang === 'bn' ? 'ফ্ল্যাট টাকা' : 'Flat BDT'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDiscountType('PERCENTAGE')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                      discountType === 'PERCENTAGE'
                        ? 'border-indigo-600 bg-indigo-50/80 text-indigo-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Percent className="w-4 h-4" />
                    <span>{lang === 'bn' ? 'পার্সেন্টেজ (%)' : 'Percentage %'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDiscountType('FREE_SHIPPING')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                      discountType === 'FREE_SHIPPING'
                        ? 'border-indigo-600 bg-indigo-50/80 text-indigo-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                    <span>{lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}</span>
                  </button>
                </div>
              </div>

              {/* Discount Value & Min Order */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {discountType !== 'FREE_SHIPPING' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {discountType === 'FIXED_AMOUNT'
                        ? lang === 'bn'
                          ? 'ডিসকাউন্ট পরিমাণ (৳ BDT)'
                          : 'Discount Value (৳ BDT)'
                        : lang === 'bn'
                        ? 'ডিসকাউন্ট হার (%)'
                        : 'Discount Rate (%)'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 font-bold text-slate-900 transition"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সর্বনিম্ন অর্ডার মূল্য (৳)' : 'Minimum Order Amount (৳)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minOrderBdt}
                    onChange={(e) => setMinOrderBdt(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 font-bold text-slate-900 transition"
                  />
                </div>
              </div>

              {/* Max Discount Cap for Percentage */}
              {discountType === 'PERCENTAGE' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'সর্বোচ্চ ছাড়ের সীমা BDT (ঐচ্ছিক)'
                      : 'Max Discount Cap BDT (Optional)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 200"
                    value={maxDiscountBdt}
                    onChange={(e) => setMaxDiscountBdt(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              )}

              {/* Usage Limits & Expiry Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সর্বোচ্চ মোট ব্যবহার সীমা' : 'Total Usage Limit'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxUsageLimit}
                    onChange={(e) => setMaxUsageLimit(e.target.value)}
                    placeholder="0 for unlimited"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'মেয়াদ শেষের তারিখ' : 'Expiry Date'}
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'স্ট্যাটাস (Status)' : 'Status'}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                >
                  <option value="ACTIVE">{lang === 'bn' ? 'সক্রিয় (Active)' : 'Active'}</option>
                  <option value="INACTIVE">{lang === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive'}</option>
                </select>
              </div>

              {/* Submit Button */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
                >
                  {editingCoupon
                    ? lang === 'bn'
                      ? 'কুপন সেভ করুন'
                      : 'Save Coupon'
                    : lang === 'bn'
                    ? 'কুপন প্রকাশ করুন'
                    : 'Publish Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
