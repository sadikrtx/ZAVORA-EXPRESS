import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Search,
  Plus,
  PackageCheck,
  ArrowRight,
  FileText,
  Building2,
  CheckCircle2,
  X,
} from 'lucide-react';
import { formatBdt, formatNumber } from '../utils/businessRules';
import {
  StockPurchaseRecord,
  BENGALI_WEEKDAYS,
  ENGLISH_WEEKDAYS,
  getPurchaseDateMeta,
  createStockPurchaseRecord,
  filterStockPurchaseHistory,
  summarizeStockPurchaseHistory,
} from '../utils/stockPurchaseHistory';
import { ProductVisual } from './ProductVisual';

interface StockPurchaseHistorySectionProps {
  lang: 'bn' | 'en';
  ownProducts: any[];
  historyRecords: StockPurchaseRecord[];
  onAddPurchaseRecord: (record: StockPurchaseRecord, shouldIncrementProductStock: boolean) => void;
  onSwitchToGeneralTab: () => void;
}

export const StockPurchaseHistorySection: React.FC<StockPurchaseHistorySectionProps> = ({
  lang,
  ownProducts,
  historyRecords,
  onAddPurchaseRecord,
  onSwitchToGeneralTab,
}) => {
  const isBn = lang === 'bn';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWeekday, setSelectedWeekday] = useState<number | 'ALL'>('ALL');
  const [selectedDateFilter, setSelectedDateFilter] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Purchase Form State
  const [selectedProductId, setSelectedProductId] = useState<string>(() =>
    ownProducts[0] ? String(ownProducts[0].id) : ''
  );
  const [purchaseQty, setPurchaseQty] = useState<string>('20');
  const [purchaseDate, setPurchaseDate] = useState<string>(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [unitCost, setUnitCost] = useState<string>('1200');
  const [supplierName, setSupplierName] = useState<string>('');
  const [noteText, setNoteText] = useState<string>('');

  const filteredRecords = filterStockPurchaseHistory(historyRecords, {
    searchQuery,
    dayOfWeekIndex: selectedWeekday,
    dateFilter: selectedDateFilter,
  });

  const summary = summarizeStockPurchaseHistory(historyRecords);
  const previewDateMeta = getPurchaseDateMeta(purchaseDate);

  const handleCreatePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProd =
      ownProducts.find((p) => String(p.id) === String(selectedProductId)) || ownProducts[0];
    const qtyNum = Math.max(1, Math.round(Number(purchaseQty) || 1));
    const costNum = Math.max(
      0,
      Math.round(
        Number(unitCost) ||
          Number(targetProd?.costPriceBdt || Math.round(Number(targetProd?.sellingPriceBdt || 1000) * 0.65))
      )
    );

    const now = new Date();
    const hours = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const periodBn =
      hours < 12 ? 'সকাল' : hours < 15 ? 'দুপুর' : hours < 18 ? 'বিকেল' : 'সন্ধ্যা';
    const hour12 = hours % 12 || 12;
    const timeText = isBn
      ? `${periodBn} ${formatNumber(hour12, 'bn')}:${formatNumber(Number(mins), 'bn').padStart(2, '০')} মি.`
      : `${hour12}:${mins} ${hours >= 12 ? 'PM' : 'AM'}`;

    const newRec = createStockPurchaseRecord({
      productId: targetProd ? targetProd.id : 'custom_prod',
      productTitle: targetProd ? targetProd.title : 'Own Store Product',
      productTitleBn: targetProd ? targetProd.titleBn || targetProd.title : 'নিজস্ব স্টোর প্রোডাক্ট',
      sku: targetProd ? targetProd.sku : 'SKU-OWN',
      category: targetProd ? targetProd.category : 'General',
      imageUrl: targetProd ? targetProd.imageUrl : undefined,
      purchasedQuantity: qtyNum,
      previousStock: Number(targetProd?.stockQuantity || 0),
      unitCostBdt: costNum,
      purchaseDate,
      purchaseTimeText: timeText,
      supplierName:
        supplierName.trim() || (isBn ? 'ঢাকা সেন্ট্রাল সাপ্লাই হাব' : 'Dhaka Central Supply Hub'),
      note: noteText.trim() || (isBn ? 'নতুন প্রোডাক্ট পারচেস ও স্টক ইন' : 'New product purchase & restock'),
    });

    onAddPurchaseRecord(newRec, true);
    setShowAddForm(false);
    setPurchaseQty('20');
    setSupplierName('');
    setNoteText('');
  };

  return (
    <div data-testid="stock-purchase-history-view" className="space-y-5">
      {/* Summary KPI Cards for Stock Purchase History */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">
            {isBn ? 'মোট পারচেস হিস্টোরি' : 'Total Purchase Logs'}
          </div>
          <div
            data-testid="stock-history-kpi-entries"
            className="text-2xl font-bold text-slate-900 mt-1 tabular-nums"
          >
            {formatNumber(summary.totalEntries, lang)}{' '}
            <span className="text-xs font-semibold text-slate-500">
              {isBn ? 'বার' : 'entries'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">
            {isBn ? 'মোট পারচেসকৃত প্রোডাক্ট সংখ্যা' : 'Total Purchased Products'}
          </div>
          <div
            data-testid="stock-history-kpi-units"
            className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums"
          >
            +{formatNumber(summary.totalPurchasedUnits, lang)}{' '}
            <span className="text-xs font-semibold text-slate-500">
              {isBn ? 'টি প্রোডাক্ট' : 'units'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">
            {isBn ? 'সর্বশেষ পারচেস তারিখ ও কিবার' : 'Latest Purchase Date & Day'}
          </div>
          <div className="text-sm sm:text-base font-bold text-slate-900 mt-1">
            {summary.latestRecord
              ? isBn
                ? summary.latestRecord.formattedDateBn
                : summary.latestRecord.formattedDateEn
              : '—'}
          </div>
          {summary.latestRecord && (
            <div className="text-xs font-semibold text-[#990000] mt-0.5">
              {isBn
                ? `${summary.latestRecord.dayOfWeekBn} · +${formatNumber(summary.latestRecord.purchasedQuantity, 'bn')} টি`
                : `${summary.latestRecord.dayOfWeekEn} · +${summary.latestRecord.purchasedQuantity} units`}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="text-[11px] font-semibold text-slate-500">
            {isBn ? 'মোট স্টক পারচেস ভ্যালু' : 'Total Purchase Value'}
          </div>
          <div className="text-2xl font-bold text-[#990000] mt-1 font-mono tabular-nums">
            {formatBdt(summary.totalPurchaseCostBdt, lang)}
          </div>
        </div>
      </div>

      {/* Collapsible Form to Record New Product Purchase */}
      {showAddForm && (
        <div
          data-testid="stock-history-add-form-card"
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isBn
                  ? 'নতুন প্রোডাক্ট পারচেস এন্ট্রি যুক্ত করুন'
                  : 'Record New Product Stock Purchase'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isBn
                  ? 'আপনি কবে, কত তারিখে, কিবারে এবং কতটি প্রোডাক্ট পারচেস করেছেন তা সংরক্ষণ করুন।'
                  : 'Log when, on what date and weekday, and how many units were purchased.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreatePurchaseSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBn ? 'প্রোডাক্ট নির্বাচন করুন *' : 'Select Product *'}
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                data-testid="stock-history-product-select"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#990000]"
              >
                {ownProducts.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {isBn && p.titleBn ? p.titleBn : p.title} ({p.sku})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBn ? 'পারচেস তারিখ (কবে ও কিবার) *' : 'Purchase Date *'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  data-testid="stock-history-date-input"
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-[#990000]"
                />
                <span className="h-10 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold inline-flex items-center shrink-0">
                  {isBn ? previewDateMeta.dayOfWeekBn : previewDateMeta.dayOfWeekEn}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBn ? 'কতটি প্রোডাক্ট পারচেস করেছেন (ইউনিট) *' : 'Purchased Quantity (Units) *'}
              </label>
              <input
                type="number"
                min={1}
                required
                value={purchaseQty}
                onChange={(e) => setPurchaseQty(e.target.value)}
                data-testid="stock-history-qty-input"
                placeholder="25"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-[#990000]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBn ? 'প্রতি পিস পারচেস মূল্য (৳)' : 'Unit Purchase Cost (BDT)'}
              </label>
              <input
                type="number"
                min={0}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="1200"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#990000]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBn ? 'সাপ্লায়ার বা উৎস' : 'Supplier / Source'}
              </label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder={isBn ? 'যেমন: মিরপুর বেনারসি তাঁত ঘর' : 'e.g. Dhaka Textile Hub'}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#990000]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isBn ? 'নোট / ইনভয়েস রেফারেন্স' : 'Reference / Note'}
              </label>
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={isBn ? 'যেমন: সাপ্তাহিক নতুন স্টক পারচেস' : 'e.g. Weekly batch restock'}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#990000]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                data-testid="stock-history-submit-btn"
                className="h-9 px-5 rounded-xl bg-[#990000] hover:bg-[#800000] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isBn ? 'পারচেস হিস্টোরিতে সেভ করুন' : 'Save Purchase Record'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Purchase History Table & Filter Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        {/* Search, Weekday Filter & Action Bar */}
        <div className="p-4 border-b border-slate-200/80 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="stock-history-search-input"
                placeholder={
                  isBn
                    ? 'প্রোডাক্টের নাম, তারিখ, বার (যেমন মঙ্গলবার) বা সাপ্লায়ার দিয়ে খুঁজুন...'
                    : 'Search by product, date, weekday, or supplier...'
                }
                className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#990000]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={selectedDateFilter}
                onChange={(e) => setSelectedDateFilter(e.target.value)}
                title={isBn ? 'নির্দিষ্ট তারিখ অনুযায়ী ফিল্টার' : 'Filter by specific date'}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-[#990000]"
              />
              {selectedDateFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter('')}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {isBn ? 'সব তারিখ' : 'Clear Date'}
                </button>
              )}

              <button
                type="button"
                data-testid="stock-history-open-add-form-btn"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="h-9 px-4 rounded-xl bg-[#990000] hover:bg-[#800000] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'নতুন পারচেস এন্ট্রি' : 'Log Stock Purchase'}</span>
              </button>
            </div>
          </div>

          {/* Weekday Filter Pills (কিবারে পারচেস করেছে) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[11px] font-semibold text-slate-500 mr-1 shrink-0">
              {isBn ? 'বার অনুযায়ী ফিল্টার:' : 'Filter by Day:'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedWeekday('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                selectedWeekday === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {isBn ? 'সকল বার' : 'All Days'}
            </button>
            {BENGALI_WEEKDAYS.map((dayBn, idx) => (
              <button
                key={dayBn}
                type="button"
                data-testid={`stock-history-weekday-filter-${idx}`}
                onClick={() => setSelectedWeekday(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  selectedWeekday === idx
                    ? 'bg-[#990000] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {isBn ? dayBn : ENGLISH_WEEKDAYS[idx]}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                <th className="py-3.5 px-4 font-semibold">
                  {isBn ? 'তারিখ ও সময় (কবে)' : 'Purchase Date & Time'}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {isBn ? 'বার (কিবারে)' : 'Day of Week'}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {isBn ? 'প্রোডাক্টের বিবরণ' : 'Product Details'}
                </th>
                <th className="py-3.5 px-4 font-semibold text-center">
                  {isBn ? 'কতটি প্রোডাক্ট পারচেস' : 'Purchased Quantity'}
                </th>
                <th className="py-3.5 px-4 font-semibold text-center">
                  {isBn ? 'স্টক পরিবর্তন' : 'Stock Change'}
                </th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  {isBn ? 'পারচেস মূল্য' : 'Purchase Cost'}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {isBn ? 'সাপ্লায়ার ও রেফারেন্স' : 'Supplier & Reference'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    {isBn
                      ? 'এই ফিল্টারে কোনো স্টক পারচেস হিস্টোরি পাওয়া যায়নি।'
                      : 'No stock purchase history records match your filter.'}
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    data-testid={`stock-history-row-${rec.id}`}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    {/* Date & Time */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <Calendar className="w-3.5 h-3.5 text-[#990000] shrink-0" />
                        <span>{isBn ? rec.formattedDateBn : rec.formattedDateEn}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{rec.purchaseTimeText}</span>
                      </div>
                    </td>

                    {/* Day of Week (কিবারে) */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        data-testid={`stock-history-day-${rec.id}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-bold"
                      >
                        {isBn ? rec.dayOfWeekBn : rec.dayOfWeekEn}
                      </span>
                    </td>

                    {/* Product Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                          <ProductVisual
                            src={rec.imageUrl}
                            alt={rec.productTitle}
                            category={rec.category}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate max-w-[230px]">
                            {isBn && rec.productTitleBn ? rec.productTitleBn : rec.productTitle}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                            <span className="font-mono">{rec.sku}</span>
                            <span>·</span>
                            <span>{rec.category}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Purchased Quantity (কতটি প্রোডাক্ট পারচেস) */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span
                        data-testid={`stock-history-qty-${rec.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs tabular-nums"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>
                          +{formatNumber(rec.purchasedQuantity, lang)}{' '}
                          {isBn ? 'টি প্রোডাক্ট' : 'Units'}
                        </span>
                      </span>
                    </td>

                    {/* Previous -> New Stock */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                        <span>{formatNumber(rec.previousStock, lang)}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <strong className="text-slate-900">
                          {formatNumber(rec.newStock, lang)}
                        </strong>
                      </div>
                    </td>

                    {/* Purchase Cost */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-bold font-mono text-slate-900 tabular-nums">
                        {formatBdt(rec.totalCostBdt, lang)}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {formatBdt(rec.unitCostBdt, lang)} × {formatNumber(rec.purchasedQuantity, lang)}
                      </div>
                    </td>

                    {/* Supplier & Reference */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 font-semibold text-slate-800">
                        <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{rec.supplierName}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <FileText className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="font-mono text-slate-600">{rec.referenceNo}</span>
                        {rec.note && <span className="truncate max-w-[140px]">· {rec.note}</span>}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Cards View */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {isBn
                ? 'কোনো স্টক পারচেস হিস্টোরি পাওয়া যায়নি।'
                : 'No stock purchase history found.'}
            </div>
          ) : (
            filteredRecords.map((rec) => (
              <div key={rec.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                      {isBn ? rec.dayOfWeekBn : rec.dayOfWeekEn}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {isBn ? rec.formattedDateBn : rec.formattedDateEn}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    +{formatNumber(rec.purchasedQuantity, lang)} {isBn ? 'টি প্রোডাক্ট' : 'Units'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {isBn && rec.productTitleBn ? rec.productTitleBn : rec.productTitle}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {rec.supplierName} · <span className="font-mono">{rec.referenceNo}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold font-mono text-slate-900">
                      {formatBdt(rec.totalCostBdt, lang)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {isBn ? 'স্টক:' : 'Stock:'} {formatNumber(rec.previousStock, lang)} →{' '}
                      {formatNumber(rec.newStock, lang)}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
