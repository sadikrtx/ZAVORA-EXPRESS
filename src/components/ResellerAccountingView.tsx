import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowDown,
  ArrowUp,
  TrendingUp,
  PieChart,
  Receipt,
  Coins,
  Users,
  ShoppingBag,
  Plus,
  Trash2,
  Save,
} from 'lucide-react';
import { LanguageCode } from '../utils/businessRules';

export type AccountingSubTabKey =
  | 'accountingOverview'
  | 'accountingSpends'
  | 'accountingIncomes'
  | 'accountingPartners'
  | 'accountingInvestments';

export interface AccountingSpendItem {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  paymentMethod: string;
  attachmentName?: string;
  note: string;
}

export interface AccountingIncomeItem {
  id: string;
  title: string;
  source: string;
  amount: number;
  date: string;
  paymentMethod: string;
  note: string;
}

export interface AccountingPartnerItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  sharePercent: number;
  investment: number;
  withdrawn: number;
  date: string;
  note: string;
  status: 'Active' | 'Inactive';
}

export interface AccountingInvestmentItem {
  id: string;
  title: string;
  type: string;
  amount: number;
  expectedReturn: number;
  investedDate: string;
  returnDate: string;
  status: 'Active' | 'Completed' | 'Withdrawn';
  note: string;
}

interface ResellerAccountingViewProps {
  lang: LanguageCode;
  storeId?: number | string;
  activeSubTab: AccountingSubTabKey;
  onSelectSubTab: (subTab: AccountingSubTabKey) => void;
  onNavigateToOrders: () => void;
}

const DEFAULT_PARTNERS: AccountingPartnerItem[] = [
  {
    id: 'partner-default-1',
    name: 'MD SADIKUL ISLAM',
    phone: '01734567891',
    email: '',
    sharePercent: 20,
    investment: 5000,
    withdrawn: 0,
    date: '2026-10-01',
    note: '',
    status: 'Active',
  },
];

function formatCurrencyBdt(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `৳${rounded.toLocaleString('en-IN')}`;
}

export const ResellerAccountingView: React.FC<ResellerAccountingViewProps> = ({
  storeId,
  activeSubTab,
  onSelectSubTab,
  onNavigateToOrders,
}) => {
  const storageKeyPrefix = `kenax_accounting_${storeId || 'default'}`;

  // Persistent state for Spends, Incomes, Partners, Investments
  const [spends, setSpends] = useState<AccountingSpendItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${storageKeyPrefix}_spends`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [incomes, setIncomes] = useState<AccountingIncomeItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${storageKeyPrefix}_incomes`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [partners, setPartners] = useState<AccountingPartnerItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${storageKeyPrefix}_partners`);
      return saved ? JSON.parse(saved) : DEFAULT_PARTNERS;
    } catch {
      return DEFAULT_PARTNERS;
    }
  });

  const [investments, setInvestments] = useState<AccountingInvestmentItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${storageKeyPrefix}_investments`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKeyPrefix}_spends`, JSON.stringify(spends));
    } catch {}
  }, [spends, storageKeyPrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKeyPrefix}_incomes`, JSON.stringify(incomes));
    } catch {}
  }, [incomes, storageKeyPrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKeyPrefix}_partners`, JSON.stringify(partners));
    } catch {}
  }, [partners, storageKeyPrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKeyPrefix}_investments`, JSON.stringify(investments));
    } catch {}
  }, [investments, storageKeyPrefix]);

  // 1. Overview Date Filter State
  const [overviewFromDate, setOverviewFromDate] = useState('2026-10-01');
  const [overviewToDate, setOverviewToDate] = useState('2026-10-25');
  const [appliedOverviewRange, setAppliedOverviewRange] = useState({
    from: '2026-10-01',
    to: '2026-10-25',
  });

  // 2. Spends Form State
  const [showSpendForm, setShowSpendForm] = useState(true);
  const [spendTitle, setSpendTitle] = useState('');
  const [spendCategory, setSpendCategory] = useState('');
  const [spendAmount, setSpendAmount] = useState('');
  const [spendDate, setSpendDate] = useState('2026-10-25');
  const [spendPaymentMethod, setSpendPaymentMethod] = useState('');
  const [spendAttachmentName, setSpendAttachmentName] = useState('');
  const [spendNote, setSpendNote] = useState('');

  // 3. Incomes Form & Filter State
  const [showIncomeForm, setShowIncomeForm] = useState(true);
  const [incomeTitle, setIncomeTitle] = useState('');
  const [incomeSource, setIncomeSource] = useState('');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState('2026-10-25');
  const [incomePaymentMethod, setIncomePaymentMethod] = useState('');
  const [incomeNote, setIncomeNote] = useState('');

  const [incomeSearch, setIncomeSearch] = useState('');
  const [incomeSourceFilter, setIncomeSourceFilter] = useState('ALL');
  const [incomeFromDate, setIncomeFromDate] = useState('');
  const [incomeToDate, setIncomeToDate] = useState('');
  const [appliedIncomeFilter, setAppliedIncomeFilter] = useState({
    search: '',
    source: 'ALL',
    from: '',
    to: '',
  });

  // 4. Partners Form State
  const [showPartnerForm, setShowPartnerForm] = useState(true);
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerShare, setPartnerShare] = useState('');
  const [partnerInvestment, setPartnerInvestment] = useState('');
  const [partnerDate, setPartnerDate] = useState('');
  const [partnerNote, setPartnerNote] = useState('');

  // 5. Investments Form & Filter State
  const [showInvestmentForm, setShowInvestmentForm] = useState(true);
  const [invTitle, setInvTitle] = useState('');
  const [invType, setInvType] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invExpectedReturn, setInvExpectedReturn] = useState('');
  const [invDate, setInvDate] = useState('2026-10-25');
  const [invReturnDate, setInvReturnDate] = useState('');
  const [invStatus, setInvStatus] = useState<'Active' | 'Completed' | 'Withdrawn'>('Active');
  const [invNote, setInvNote] = useState('');

  const [invStatusFilter, setInvStatusFilter] = useState('ALL');
  const [appliedInvStatusFilter, setAppliedInvStatusFilter] = useState('ALL');

  // Computed Metrics
  const totalManualIncome = useMemo(
    () => incomes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [incomes]
  );

  const totalSpendAmount = useMemo(
    () => spends.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [spends]
  );

  const activeInvestmentsTotal = useMemo(
    () =>
      investments
        .filter((item) => item.status === 'Active')
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [investments]
  );

  const netProfitAmount = totalManualIncome - totalSpendAmount;

  // Filtered Incomes
  const filteredIncomes = useMemo(() => {
    return incomes.filter((item) => {
      if (
        appliedIncomeFilter.search &&
        !item.title.toLowerCase().includes(appliedIncomeFilter.search.toLowerCase())
      ) {
        return false;
      }
      if (
        appliedIncomeFilter.source !== 'ALL' &&
        item.source.toLowerCase() !== appliedIncomeFilter.source.toLowerCase()
      ) {
        return false;
      }
      if (appliedIncomeFilter.from && item.date < appliedIncomeFilter.from) {
        return false;
      }
      if (appliedIncomeFilter.to && item.date > appliedIncomeFilter.to) {
        return false;
      }
      return true;
    });
  }, [incomes, appliedIncomeFilter]);

  // Filtered Investments
  const filteredInvestments = useMemo(() => {
    return investments.filter((item) => {
      if (appliedInvStatusFilter !== 'ALL' && item.status !== appliedInvStatusFilter) {
        return false;
      }
      return true;
    });
  }, [investments, appliedInvStatusFilter]);

  // Recent Activity for Overview
  const recentActivityList = useMemo(() => {
    const items: Array<{
      id: string;
      type: 'SPEND' | 'INCOME' | 'INVESTMENT';
      title: string;
      date: string;
      amount: number;
    }> = [
      ...spends.map((s) => ({
        id: s.id,
        type: 'SPEND' as const,
        title: s.title,
        date: s.date,
        amount: s.amount,
      })),
      ...incomes.map((i) => ({
        id: i.id,
        type: 'INCOME' as const,
        title: i.title,
        date: i.date,
        amount: i.amount,
      })),
      ...investments.map((inv) => ({
        id: inv.id,
        type: 'INVESTMENT' as const,
        title: inv.title,
        date: inv.investedDate,
        amount: inv.amount,
      })),
    ];
    return items.slice(0, 6);
  }, [spends, incomes, investments]);

  // Handlers
  const handleSaveSpend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spendTitle.trim() || !spendAmount) return;
    const newItem: AccountingSpendItem = {
      id: `spend-${Date.now()}`,
      title: spendTitle.trim(),
      category: spendCategory.trim() || 'General',
      amount: Math.max(0, Number(spendAmount) || 0),
      date: spendDate || '2026-10-25',
      paymentMethod: spendPaymentMethod.trim() || 'Cash',
      attachmentName: spendAttachmentName || undefined,
      note: spendNote.trim(),
    };
    setSpends((prev) => [newItem, ...prev]);
    setSpendTitle('');
    setSpendCategory('');
    setSpendAmount('');
    setSpendPaymentMethod('');
    setSpendAttachmentName('');
    setSpendNote('');
  };

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incomeTitle.trim() || !incomeAmount) return;
    const newItem: AccountingIncomeItem = {
      id: `income-${Date.now()}`,
      title: incomeTitle.trim(),
      source: incomeSource.trim() || 'Manual',
      amount: Math.max(0, Number(incomeAmount) || 0),
      date: incomeDate || '2026-10-25',
      paymentMethod: incomePaymentMethod.trim() || 'Cash',
      note: incomeNote.trim(),
    };
    setIncomes((prev) => [newItem, ...prev]);
    setIncomeTitle('');
    setIncomeSource('');
    setIncomeAmount('');
    setIncomePaymentMethod('');
    setIncomeNote('');
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim()) return;
    const newItem: AccountingPartnerItem = {
      id: `partner-${Date.now()}`,
      name: partnerName.trim().toUpperCase(),
      phone: partnerPhone.trim() || '01700000000',
      email: partnerEmail.trim(),
      sharePercent: Math.max(0, Number(partnerShare) || 0),
      investment: Math.max(0, Number(partnerInvestment) || 0),
      withdrawn: 0,
      date: partnerDate || '2026-10-25',
      note: partnerNote.trim(),
      status: 'Active',
    };
    setPartners((prev) => [...prev, newItem]);
    setPartnerName('');
    setPartnerPhone('');
    setPartnerEmail('');
    setPartnerShare('');
    setPartnerInvestment('');
    setPartnerDate('');
    setPartnerNote('');
  };

  const handleSaveInvestment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invTitle.trim() || !invAmount) return;
    const newItem: AccountingInvestmentItem = {
      id: `inv-${Date.now()}`,
      title: invTitle.trim(),
      type: invType || 'Inventory',
      amount: Math.max(0, Number(invAmount) || 0),
      expectedReturn: Math.max(0, Number(invExpectedReturn) || 0),
      investedDate: invDate || '2026-10-25',
      returnDate: invReturnDate || '',
      status: invStatus,
      note: invNote.trim(),
    };
    setInvestments((prev) => [newItem, ...prev]);
    setInvTitle('');
    setInvType('');
    setInvAmount('');
    setInvExpectedReturn('');
    setInvReturnDate('');
    setInvNote('');
  };

  return (
    <div className="space-y-5" data-testid={`reseller-accounting-${activeSubTab}`}>
      {/* ====================================================================
          1. ACCOUNTING -> OVERVIEW (Screenshot_61_907c322f.png)
      ==================================================================== */}
      {activeSubTab === 'accountingOverview' && (
        <div className="space-y-5">
          {/* Page Header */}
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Accounting</h1>
            <p className="text-xs text-slate-400">Financial Overview</p>
          </div>

          {/* Date Range Filter Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">From</label>
              <input
                type="date"
                value={overviewFromDate}
                onChange={(e) => setOverviewFromDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">To</label>
              <input
                type="date"
                value={overviewToDate}
                onChange={(e) => setOverviewToDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setAppliedOverviewRange({ from: overviewFromDate, to: overviewToDate })
              }
              data-testid="accounting-overview-apply-filter"
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition shadow-2xs"
            >
              Apply Filter
            </button>
          </div>

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* TOTAL INCOME */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-500 flex items-center justify-center">
                <ArrowDown className="w-4 h-4" />
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-3">
                TOTAL INCOME
              </div>
              <div className="text-2xl font-bold text-emerald-600 mt-0.5">
                {formatCurrencyBdt(totalManualIncome)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Orders: ৳0 · Manual: {formatCurrencyBdt(totalManualIncome)}
              </div>
            </div>

            {/* TOTAL SPEND */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center">
                <ArrowUp className="w-4 h-4" />
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-3">
                TOTAL SPEND
              </div>
              <div className="text-2xl font-bold text-rose-600 mt-0.5">
                {formatCurrencyBdt(totalSpendAmount)}
              </div>
            </div>

            {/* NET PROFIT */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-3">
                NET PROFIT
              </div>
              <div className="text-2xl font-bold text-blue-600 mt-0.5">
                {formatCurrencyBdt(netProfitAmount)}
              </div>
            </div>

            {/* INVESTMENT */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-500 flex items-center justify-center">
                <PieChart className="w-4 h-4" />
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-3">
                INVESTMENT
              </div>
              <div className="text-2xl font-bold text-purple-600 mt-0.5">
                {formatCurrencyBdt(activeInvestmentsTotal)}
              </div>
            </div>
          </div>

          {/* 5 Quick-Navigation Action Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <button
              type="button"
              onClick={() => onSelectSubTab('accountingSpends')}
              data-testid="accounting-quick-spends"
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center gap-2.5 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                <Receipt className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-700">Spends</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSubTab('accountingIncomes')}
              data-testid="accounting-quick-incomes"
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center gap-2.5 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center">
                <Coins className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-700">Incomes</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSubTab('accountingPartners')}
              data-testid="accounting-quick-partners"
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center gap-2.5 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-700">Partners</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSubTab('accountingInvestments')}
              data-testid="accounting-quick-investments"
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center gap-2.5 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-purple-50 text-purple-500 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-700">Investments</span>
            </button>

            <button
              type="button"
              onClick={onNavigateToOrders}
              data-testid="accounting-quick-orders"
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center gap-2.5 shadow-2xs hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-700">Orders</span>
            </button>
          </div>

          {/* Bottom 2-Column Grid: Partners Overview & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Partners Overview */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-800 mb-3">Partners Overview</h2>
              {partners.length === 0 ? (
                <div className="text-xs text-slate-400 py-4">No partners added yet</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {partners.map((partner) => (
                    <div
                      key={partner.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-800 uppercase">
                          {partner.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {Number(partner.sharePercent).toFixed(2)}% share
                        </div>
                      </div>
                      <div className="text-xs font-bold text-blue-600">
                        {formatCurrencyBdt(partner.investment)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-800 mb-3">Recent Activity</h2>
              {recentActivityList.length > 0 && (
                <div className="divide-y divide-slate-100">
                  {recentActivityList.map((act) => (
                    <div
                      key={act.id}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">{act.title}</span>
                        <span className="text-slate-400 ml-2 text-[11px]">{act.date}</span>
                      </div>
                      <span
                        className={`font-bold ${
                          act.type === 'SPEND'
                            ? 'text-rose-600'
                            : act.type === 'INCOME'
                            ? 'text-emerald-600'
                            : 'text-purple-600'
                        }`}
                      >
                        {act.type === 'SPEND' ? '-' : '+'}
                        {formatCurrencyBdt(act.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          2. ACCOUNTING -> SPENDS (Screenshot_62_a43f2fdf.png)
      ==================================================================== */}
      {activeSubTab === 'accountingSpends' && (
        <div className="space-y-4">
          {/* Page Header */}
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Spends</h1>
            <p className="text-xs text-slate-400">Track all your expenses</p>
          </div>

          {/* Total & + Add Spend Row */}
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Total:{' '}
              <span className="font-bold text-rose-600 text-sm">
                {formatCurrencyBdt(totalSpendAmount)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSpendForm((prev) => !prev)}
              data-testid="accounting-add-spend-toggle"
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Spend</span>
            </button>
          </div>

          {/* Inline Add Spend Form Card */}
          {showSpendForm && (
            <form
              onSubmit={handleSaveSpend}
              className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  required
                  value={spendTitle}
                  onChange={(e) => setSpendTitle(e.target.value)}
                  placeholder="Title *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
                <input
                  type="text"
                  value={spendCategory}
                  onChange={(e) => setSpendCategory(e.target.value)}
                  placeholder="Category"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={spendAmount}
                  onChange={(e) => setSpendAmount(e.target.value)}
                  placeholder="Amount *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <input
                  type="date"
                  value={spendDate}
                  onChange={(e) => setSpendDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-rose-500"
                />
                <input
                  type="text"
                  value={spendPaymentMethod}
                  onChange={(e) => setSpendPaymentMethod(e.target.value)}
                  placeholder="Payment Method"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <input
                  type="file"
                  onChange={(e) => setSpendAttachmentName(e.target.files?.[0]?.name || '')}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs text-slate-500 file:mr-3 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                />
              </div>

              <div>
                <textarea
                  rows={2}
                  value={spendNote}
                  onChange={(e) => setSpendNote(e.target.value)}
                  placeholder="Note"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 resize-y"
                />
              </div>

              <button
                type="submit"
                data-testid="accounting-save-spend-btn"
                className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition shadow-2xs"
              >
                Save Spend
              </button>
            </form>
          )}

          {/* Spends Table Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Title</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {spends.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400 text-xs">
                        No spends yet
                      </td>
                    </tr>
                  ) : (
                    spends.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 text-slate-600">{item.date}</td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          <div>{item.title}</div>
                          {item.note && (
                            <div className="text-[11px] text-slate-400">{item.note}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{item.category}</td>
                        <td className="py-3 px-4 font-bold text-rose-600">
                          {formatCurrencyBdt(item.amount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setSpends((prev) => prev.filter((s) => s.id !== item.id))
                            }
                            title="Delete Spend"
                            aria-label="Delete Spend"
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          3. ACCOUNTING -> INCOMES (Screenshot_63_71e14698.png)
      ==================================================================== */}
      {activeSubTab === 'accountingIncomes' && (
        <div className="space-y-4">
          {/* Page Header */}
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Incomes</h1>
            <p className="text-xs text-slate-400">Track all manual income sources</p>
          </div>

          {/* Sub-header Row */}
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Total Income:{' '}
              <span className="font-bold text-emerald-600 text-sm">
                {formatCurrencyBdt(totalManualIncome)}
              </span>{' '}
              · {filteredIncomes.length} entries
            </div>
            <button
              type="button"
              onClick={() => setShowIncomeForm((prev) => !prev)}
              data-testid="accounting-add-income-toggle"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Income</span>
            </button>
          </div>

          {/* Inline Add Income Form Card */}
          {showIncomeForm && (
            <form
              onSubmit={handleSaveIncome}
              className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  required
                  value={incomeTitle}
                  onChange={(e) => setIncomeTitle(e.target.value)}
                  placeholder="Title *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={incomeSource}
                  onChange={(e) => setIncomeSource(e.target.value)}
                  placeholder="Source (e.g. Manual, Refund)"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value)}
                  placeholder="Amount *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <input
                  type="date"
                  value={incomeDate}
                  onChange={(e) => setIncomeDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={incomePaymentMethod}
                  onChange={(e) => setIncomePaymentMethod(e.target.value)}
                  placeholder="Payment Method (Cash/bKash/Bank)"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <textarea
                  rows={2}
                  value={incomeNote}
                  onChange={(e) => setIncomeNote(e.target.value)}
                  placeholder="Note"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 resize-y"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  data-testid="accounting-save-income-btn"
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Income</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIncomeTitle('');
                    setIncomeSource('');
                    setIncomeAmount('');
                    setIncomePaymentMethod('');
                    setIncomeNote('');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Filter Bar Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Search</label>
              <input
                type="text"
                value={incomeSearch}
                onChange={(e) => setIncomeSearch(e.target.value)}
                placeholder="Title..."
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500 w-36 sm:w-44"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Source</label>
              <select
                value={incomeSourceFilter}
                onChange={(e) => setIncomeSourceFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Sources</option>
                <option value="Manual">Manual</option>
                <option value="Refund">Refund</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">From</label>
              <input
                type="date"
                value={incomeFromDate}
                onChange={(e) => setIncomeFromDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">To</label>
              <input
                type="date"
                value={incomeToDate}
                onChange={(e) => setIncomeToDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setAppliedIncomeFilter({
                  search: incomeSearch,
                  source: incomeSourceFilter,
                  from: incomeFromDate,
                  to: incomeToDate,
                })
              }
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition"
            >
              Filter
            </button>

            <button
              type="button"
              onClick={() => {
                setIncomeSearch('');
                setIncomeSourceFilter('ALL');
                setIncomeFromDate('');
                setIncomeToDate('');
                setAppliedIncomeFilter({ search: '', source: 'ALL', from: '', to: '' });
              }}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer transition"
            >
              Reset
            </button>
          </div>

          {/* Incomes Table Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Title</th>
                    <th className="py-3 px-4 font-semibold">Source</th>
                    <th className="py-3 px-4 font-semibold">Method</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIncomes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center">
                        <div className="flex flex-col items-center justify-center space-y-2.5">
                          <Coins className="w-8 h-8 text-slate-300" />
                          <div className="text-xs text-slate-400">No income entries yet</div>
                          <button
                            type="button"
                            onClick={() => setShowIncomeForm(true)}
                            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add First Income</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredIncomes.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 text-slate-600">{item.date}</td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          <div>{item.title}</div>
                          {item.note && (
                            <div className="text-[11px] text-slate-400">{item.note}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{item.source}</td>
                        <td className="py-3 px-4 text-slate-600">{item.paymentMethod}</td>
                        <td className="py-3 px-4 font-bold text-emerald-600">
                          {formatCurrencyBdt(item.amount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setIncomes((prev) => prev.filter((inc) => inc.id !== item.id))
                            }
                            title="Delete Income"
                            aria-label="Delete Income"
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          4. ACCOUNTING -> PARTNERS (Screenshot_64_2acd1690.png)
      ==================================================================== */}
      {activeSubTab === 'accountingPartners' && (
        <div className="space-y-4">
          {/* Page Header */}
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Partners</h1>
            <p className="text-xs text-slate-400">Manage business partners</p>
          </div>

          {/* Sub-header Row */}
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">Total: {partners.length} partners</div>
            <button
              type="button"
              onClick={() => setShowPartnerForm((prev) => !prev)}
              data-testid="accounting-add-partner-toggle"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Partner</span>
            </button>
          </div>

          {/* Inline Add Partner Form Card */}
          {showPartnerForm && (
            <form
              onSubmit={handleSavePartner}
              className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  required
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Name *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={partnerPhone}
                  onChange={(e) => setPartnerPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="email"
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={partnerShare}
                  onChange={(e) => setPartnerShare(e.target.value)}
                  placeholder="Share %"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={partnerInvestment}
                  onChange={(e) => setPartnerInvestment(e.target.value)}
                  placeholder="Investment"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="date"
                  value={partnerDate}
                  onChange={(e) => setPartnerDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <textarea
                  rows={2}
                  value={partnerNote}
                  onChange={(e) => setPartnerNote(e.target.value)}
                  placeholder="Note"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-y"
                />
              </div>

              <button
                type="submit"
                data-testid="accounting-save-partner-btn"
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition shadow-2xs"
              >
                Save Partner
              </button>
            </form>
          )}

          {/* Partners Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.map((partner) => (
              <div
                key={partner.id}
                className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900 uppercase">
                      {partner.name}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{partner.phone}</div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-semibold">
                    {partner.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Share</span>
                    <span className="font-bold text-slate-800">
                      {Number(partner.sharePercent).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Investment</span>
                    <span className="font-bold text-blue-600">
                      {formatCurrencyBdt(partner.investment)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Withdrawn</span>
                    <span className="font-bold text-rose-500">
                      {formatCurrencyBdt(partner.withdrawn)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setPartners((prev) => prev.filter((p) => p.id !== partner.id))
                  }
                  data-testid={`delete-partner-${partner.id}`}
                  className="w-full py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer transition"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          5. ACCOUNTING -> INVESTMENTS (Screenshot_65_7feacd79.png)
      ==================================================================== */}
      {activeSubTab === 'accountingInvestments' && (
        <div className="space-y-4">
          {/* Page Header */}
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Investments</h1>
            <p className="text-xs text-slate-400">Track your business investments</p>
          </div>

          {/* Sub-header Row */}
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Active Investment:{' '}
              <span className="font-bold text-purple-600 text-sm">
                {formatCurrencyBdt(activeInvestmentsTotal)}
              </span>{' '}
              · {investments.length} total entries
            </div>
            <button
              type="button"
              onClick={() => setShowInvestmentForm((prev) => !prev)}
              data-testid="accounting-add-investment-toggle"
              className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Investment</span>
            </button>
          </div>

          {/* Inline Add Investment Form Card */}
          {showInvestmentForm && (
            <form
              onSubmit={handleSaveInvestment}
              className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs space-y-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  required
                  value={invTitle}
                  onChange={(e) => setInvTitle(e.target.value)}
                  placeholder="Title *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
                />
                <select
                  value={invType}
                  onChange={(e) => setInvType(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">Select Type</option>
                  <option value="Inventory">Inventory</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={invAmount}
                  onChange={(e) => setInvAmount(e.target.value)}
                  placeholder="Amount *"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={invExpectedReturn}
                  onChange={(e) => setInvExpectedReturn(e.target.value)}
                  placeholder="Expected Return"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
                />
                <input
                  type="date"
                  value={invDate}
                  onChange={(e) => setInvDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-purple-500"
                />
                <input
                  type="date"
                  value={invReturnDate}
                  onChange={(e) => setInvReturnDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-start">
                <select
                  value={invStatus}
                  onChange={(e) =>
                    setInvStatus(e.target.value as 'Active' | 'Completed' | 'Withdrawn')
                  }
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-purple-500"
                >
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Withdrawn">Withdrawn</option>
                </select>
                <div className="md:col-span-2">
                  <textarea
                    rows={2}
                    value={invNote}
                    onChange={(e) => setInvNote(e.target.value)}
                    placeholder="Note"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-purple-500 resize-y"
                  />
                </div>
              </div>

              <button
                type="submit"
                data-testid="accounting-save-investment-btn"
                className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition shadow-2xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Investment</span>
              </button>
            </form>
          )}

          {/* Filter Bar Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Status</label>
              <select
                value={invStatusFilter}
                onChange={(e) => setInvStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Status</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Withdrawn">Withdrawn</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setAppliedInvStatusFilter(invStatusFilter)}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition"
            >
              Filter
            </button>

            <button
              type="button"
              onClick={() => {
                setInvStatusFilter('ALL');
                setAppliedInvStatusFilter('ALL');
              }}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer transition"
            >
              Reset
            </button>
          </div>

          {/* Investments Table Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                    <th className="py-3 px-4 font-semibold">Title</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Invested Date</th>
                    <th className="py-3 px-4 font-semibold">Expected Return</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvestments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <TrendingUp className="w-7 h-7 text-slate-300" />
                          <div className="text-xs text-slate-400">No investments yet</div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredInvestments.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-medium text-slate-800">
                          <div>{inv.title}</div>
                          {inv.note && (
                            <div className="text-[11px] text-slate-400">{inv.note}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{inv.type}</td>
                        <td className="py-3 px-4 text-slate-600">{inv.investedDate}</td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatCurrencyBdt(inv.expectedReturn)}
                        </td>
                        <td className="py-3 px-4 font-bold text-purple-600">
                          {formatCurrencyBdt(inv.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-600 text-[10px] font-semibold">
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setInvestments((prev) => prev.filter((i) => i.id !== inv.id))
                            }
                            title="Delete Investment"
                            aria-label="Delete Investment"
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
