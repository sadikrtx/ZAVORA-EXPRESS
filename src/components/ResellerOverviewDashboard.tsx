import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Plus,
  Bell,
  User,
  ShoppingCart,
  DollarSign,
  Box,
  Users,
  TrendingUp,
  FileText,
  Smartphone,
  Monitor,
  Globe,
  Share2,
  Clock,
  MapPin,
  Link2,
} from 'lucide-react';
import { LanguageCode, WalletSummarySnapshot, formatBdt } from '../utils/businessRules';
import { CustomDateRangePickerModal } from './CustomDateRangePickerModal';
import { computePresetDates } from '../utils/dateRangeFilter';
import {
  computeResellerDashboardAnalytics,
  StoreVisitorLogEntry,
} from '../utils/resellerDashboardAnalytics';

interface ResellerOverviewDashboardProps {
  lang: LanguageCode;
  store?: any;
  user?: any;
  orders: any[];
  products: any[];
  incompleteOrders?: any[];
  wishlistActivities?: any[];
  landingPages?: any[];
  visitorLogs?: StoreVisitorLogEntry[];
  lowStockCount: number;
  walletBalanceBdt: number;
  walletSummary?: WalletSummarySnapshot | null;
  customerCount: number;
  onToggleLang?: () => void;
  onOpenStorefront?: (slug: string) => void;
  onOpenCustomerMarketplace?: () => void;
  onOpenStoreBuilder?: () => void;
  onCreateOrder: () => void;
  onOpenStockAlert: () => void;
  onCheckBalance: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onSelectOrder?: (order: any) => void;
}

const EMPLOYEE_STATUS_HEADERS: { label: string; badgeClass: string }[] = [
  { label: 'Incomplete', badgeClass: 'border-slate-300 text-slate-600 bg-slate-50' },
  { label: 'Pending', badgeClass: 'border-amber-300 text-amber-700 bg-amber-50/70' },
  { label: 'Pending Response', badgeClass: 'border-yellow-300 text-yellow-700 bg-yellow-50/70' },
  { label: 'No Response', badgeClass: 'border-orange-300 text-orange-700 bg-orange-50/70' },
  { label: 'Fake', badgeClass: 'border-red-300 text-red-600 bg-red-50/70' },
  { label: 'Advance Payment', badgeClass: 'border-blue-300 text-blue-600 bg-blue-50/70' },
  { label: 'On Hold', badgeClass: 'border-purple-300 text-purple-600 bg-purple-50/70' },
  { label: 'Confirmed', badgeClass: 'border-emerald-300 text-emerald-700 bg-emerald-50/70' },
  { label: 'Processing', badgeClass: 'border-indigo-300 text-indigo-600 bg-indigo-50/70' },
  { label: 'Ready For Pickup', badgeClass: 'border-violet-300 text-violet-600 bg-violet-50/70' },
  { label: 'In Transit', badgeClass: 'border-sky-300 text-sky-600 bg-sky-50/70' },
  { label: 'Delivered', badgeClass: 'border-green-300 text-green-700 bg-green-50/70' },
  { label: 'Partial Delivered', badgeClass: 'border-teal-300 text-teal-700 bg-teal-50/70' },
  { label: 'Returned', badgeClass: 'border-orange-300 text-orange-700 bg-orange-50/70' },
  { label: 'Cancelled', badgeClass: 'border-rose-300 text-rose-600 bg-rose-50/70' },
  { label: 'Lost', badgeClass: 'border-slate-300 text-slate-600 bg-slate-50' },
];

const DOUGHNUT_CIRCUMFERENCE = 2 * Math.PI * 44; // ~276.46
const GAUGE_ARC_LENGTH = Math.PI * 80; // ~251.33

export const ResellerOverviewDashboard: React.FC<ResellerOverviewDashboardProps> = ({
  lang,
  store,
  user,
  orders,
  products,
  incompleteOrders = [],
  wishlistActivities = [],
  landingPages = [],
  visitorLogs = [],
  lowStockCount,
  walletBalanceBdt,
  walletSummary,
  customerCount,
  onCreateOrder,
  onOpenStockAlert,
  onCheckBalance,
  onOpenNotifications,
  onOpenProfile,
  onSelectOrder,
}) => {
  const initialRange = useMemo(() => computePresetDates('Last 30 Days', new Date()), []);
  const [dateFilter, setDateFilter] = useState<string>('Last 30 Days');
  const [customFromDate, setCustomFromDate] = useState<Date>(initialRange.from);
  const [customToDate, setCustomToDate] = useState<Date>(initialRange.to);
  const [startTime, setStartTime] = useState<string>(initialRange.startTime);
  const [endTime, setEndTime] = useState<string>(initialRange.endTime);
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [hoveredHeatmapCell, setHoveredHeatmapCell] = useState<{ date: string; count: number } | null>(null);
  const dateFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dateDropdownOpen) return;
    const handleOutsideMouseDown = (event: MouseEvent) => {
      if (dateFilterRef.current && !dateFilterRef.current.contains(event.target as Node)) {
        setDateDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dateDropdownOpen]);

  // Compute all real-time store analytics from live workspace data
  const analytics = useMemo(() => {
    return computeResellerDashboardAnalytics({
      orders,
      products,
      incompleteOrders,
      wishlistActivities,
      store,
      landingPages,
      visitorLogs,
      customerCount,
      preset: dateFilter,
      fromDate: customFromDate,
      toDate: customToDate,
      startTime,
      endTime,
      now: new Date(),
    });
  }, [
    orders,
    products,
    incompleteOrders,
    wishlistActivities,
    store,
    landingPages,
    visitorLogs,
    customerCount,
    dateFilter,
    customFromDate,
    customToDate,
    startTime,
    endTime,
  ]);

  const { kpiMetrics } = analytics;

  // Build SVG path for Hourly Report smooth spline chart
  const hourlySvgPoints = useMemo(() => {
    const width = 760;
    const height = 180;
    const padLeft = 28;
    const padRight = 18;
    const padTop = 26;
    const padBottom = 24;
    const usableW = width - padLeft - padRight;
    const usableH = height - padTop - padBottom;
    const maxVal = Math.max(4, analytics.hourlyMaxY);

    return analytics.hourlyData.map((item, idx) => {
      const x = padLeft + (idx / (analytics.hourlyData.length - 1)) * usableW;
      const y = padTop + usableH - (item.count / maxVal) * usableH;
      return { x, y, ...item };
    });
  }, [analytics.hourlyData, analytics.hourlyMaxY]);

  const hourlyLinePath = useMemo(() => {
    if (hourlySvgPoints.length === 0) return '';
    let d = `M ${hourlySvgPoints[0].x} ${hourlySvgPoints[0].y}`;
    for (let i = 0; i < hourlySvgPoints.length - 1; i++) {
      const p0 = hourlySvgPoints[i];
      const p1 = hourlySvgPoints[i + 1];
      const cpx1 = p0.x + (p1.x - p0.x) * 0.45;
      const cpy1 = p0.y;
      const cpx2 = p0.x + (p1.x - p0.x) * 0.55;
      const cpy2 = p1.y;
      d += ` C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${p1.x} ${p1.y}`;
    }
    return d;
  }, [hourlySvgPoints]);

  const hourlyAreaPath = useMemo(() => {
    if (!hourlyLinePath || hourlySvgPoints.length === 0) return '';
    const baselineY = 180 - 24;
    const firstX = hourlySvgPoints[0].x;
    const lastX = hourlySvgPoints[hourlySvgPoints.length - 1].x;
    return `${hourlyLinePath} L ${lastX} ${baselineY} L ${firstX} ${baselineY} Z`;
  }, [hourlyLinePath, hourlySvgPoints]);

  const alertBadgeCount = Math.max(0, lowStockCount);

  // Compute multi-segment doughnut arcs helper
  const buildDoughnutSegments = (
    items: { count: number; color: string }[],
    total: number
  ) => {
    if (total <= 0 || items.length === 0) return [];
    let cumulative = 0;
    return items.map((item) => {
      const len = (item.count / total) * DOUGHNUT_CIRCUMFERENCE;
      const offset = -cumulative;
      cumulative += len;
      return {
        color: item.color,
        dashArray: `${len} ${Math.max(0, DOUGHNUT_CIRCUMFERENCE - len)}`,
        dashOffset: offset,
      };
    });
  };

  const statusDoughnutArcs = useMemo(
    () =>
      buildDoughnutSegments(
        analytics.orderStatusBreakdown.map((s) => ({ count: s.count, color: s.color })),
        kpiMetrics.totalOrders
      ),
    [analytics.orderStatusBreakdown, kpiMetrics.totalOrders]
  );

  const sourceDoughnutArcs = useMemo(
    () =>
      buildDoughnutSegments(
        analytics.orderSources.map((s) => ({ count: s.count, color: s.color })),
        kpiMetrics.totalOrders
      ),
    [analytics.orderSources, kpiMetrics.totalOrders]
  );

  const brandTotalOrders = useMemo(
    () => analytics.brandOverview.reduce((s, b) => s + b.ordersCount, 0),
    [analytics.brandOverview]
  );
  const brandTotalAmount = useMemo(
    () => analytics.brandOverview.reduce((s, b) => s + b.amountBdt, 0),
    [analytics.brandOverview]
  );
  const brandDoughnutArcs = useMemo(
    () =>
      buildDoughnutSegments(
        analytics.brandOverview.map((b) => ({ count: b.amountBdt || b.ordersCount, color: b.color })),
        brandTotalAmount || brandTotalOrders
      ),
    [analytics.brandOverview, brandTotalAmount, brandTotalOrders]
  );

  const categoryTotalOrders = useMemo(
    () => analytics.categoryOverview.reduce((s, c) => s + c.ordersCount, 0),
    [analytics.categoryOverview]
  );
  const categoryTotalAmount = useMemo(
    () => analytics.categoryOverview.reduce((s, c) => s + c.amountBdt, 0),
    [analytics.categoryOverview]
  );
  const categoryDoughnutArcs = useMemo(
    () =>
      buildDoughnutSegments(
        analytics.categoryOverview.map((c) => ({
          count: c.amountBdt || c.ordersCount,
          color: c.color,
        })),
        categoryTotalAmount || categoryTotalOrders
      ),
    [analytics.categoryOverview, categoryTotalAmount, categoryTotalOrders]
  );

  return (
    <div className="space-y-4 pb-8 text-slate-800 select-none">
      {/* ====================================================================
          A. TOP TOOLBAR (Date Filter, Stock Alert, Create Order, Check Balance, Bell, Profile)
      ==================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-1">
        {/* Left: Date Filter Dropdown with Dual Calendar & Presets Popup */}
        <div className="relative w-full sm:w-auto" ref={dateFilterRef}>
          <button
            type="button"
            onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
            data-testid="dashboard-date-filter-btn"
            className="w-full sm:w-auto inline-flex items-center justify-between gap-4 px-3.5 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 hover:border-slate-300 shadow-2xs cursor-pointer min-w-0 sm:min-w-[285px]"
          >
            <span className="inline-flex items-center gap-2 min-w-0 truncate">
              <Calendar className="w-3.5 h-3.5 text-[#990000] shrink-0" />
              <span className="font-semibold text-slate-800 truncate">{dateFilter}</span>
            </span>
            {dateDropdownOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>

          <CustomDateRangePickerModal
            isOpen={dateDropdownOpen}
            onClose={() => setDateDropdownOpen(false)}
            selectedPreset={dateFilter}
            fromDate={customFromDate}
            toDate={customToDate}
            startTime={startTime}
            endTime={endTime}
            onApplyRange={(preset, from, to, nextStart, nextEnd) => {
              setDateFilter(preset);
              setCustomFromDate(from);
              setCustomToDate(to);
              setStartTime(nextStart);
              setEndTime(nextEnd);
            }}
          />
        </div>

        {/* Right: Stock Alert, Create Order, Check Balance, Notification, Profile */}
        <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-2.5">
          {/* Stock Alert Button */}
          <button
            type="button"
            onClick={onOpenStockAlert}
            data-testid="dashboard-stock-alert-btn"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-white border border-amber-400 hover:bg-amber-50/40 rounded-xl text-[11px] sm:text-xs font-semibold text-slate-800 shadow-2xs transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Stock Alert</span>
            <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
              {alertBadgeCount}
            </span>
          </button>

          {/* + Create Order Button */}
          <button
            type="button"
            onClick={onCreateOrder}
            data-testid="dashboard-create-order-btn"
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-[#990000] hover:bg-[#7f0000] text-white rounded-xl text-[11px] sm:text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
            <span>Create Order</span>
          </button>

          {/* Check Balance Pill */}
          <button
            type="button"
            onClick={() => {
              setShowBalanceModal(!showBalanceModal);
              onCheckBalance();
            }}
            data-testid="dashboard-check-balance-btn"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 bg-white border border-red-200 hover:border-red-300 rounded-full text-[11px] sm:text-xs font-semibold text-[#990000] shadow-2xs transition-colors cursor-pointer"
          >
            <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#990000] text-white text-[10px] sm:text-[11px] font-bold inline-flex items-center justify-center shrink-0">
              ৳
            </span>
            <span>
              {showBalanceModal
                ? `৳ ${(walletSummary?.currentBalanceBdt ?? walletBalanceBdt).toLocaleString()}`
                : 'Check Balance'}
            </span>
          </button>

          <div className="inline-flex items-center gap-1.5 sm:gap-2.5">
            {/* Notification Bell Circle */}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center shadow-2xs cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* Profile Avatar Circle */}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Profile"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-600 inline-flex items-center justify-center shadow-2xs cursor-pointer"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Synchronized 5 Ledger Wallet Numbers */}
      {walletSummary && (
        <div
          data-testid="seller-home-wallet-summary"
          className="bg-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">ওয়ালেট ও লাভের হিসাব</span>
            <button
              type="button"
              onClick={onCheckBalance}
              className="text-xs font-bold text-[#990000] hover:underline cursor-pointer"
            >
              ওয়ালেট ও উত্তোলন →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">বর্তমান ব্যালেন্স</div>
              <div className="text-sm font-extrabold font-mono text-slate-900">
                {formatBdt(walletSummary.currentBalanceBdt, lang)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[11px] text-emerald-800 font-semibold">উত্তোলনযোগ্য ব্যালেন্স</div>
              <div className="text-sm font-extrabold font-mono text-emerald-700">
                {formatBdt(walletSummary.withdrawableBalanceBdt, lang)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-[11px] text-amber-800 font-semibold">অপেক্ষমাণ লাভ</div>
              <div className="text-sm font-extrabold font-mono text-amber-700">
                {formatBdt(walletSummary.pendingProfitBdt, lang)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">মোট লাভ</div>
              <div className="text-sm font-extrabold font-mono text-indigo-700">
                {formatBdt(walletSummary.totalProfitBdt, lang)}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">মোট উত্তোলন</div>
              <div className="text-sm font-extrabold font-mono text-slate-900">
                {formatBdt(walletSummary.totalWithdrawnBdt, lang)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          B. FOUR SUMMARY CARDS IN ONE DESKTOP ROW (2X2 ON MOBILE)
      ==================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: Total Orders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-5 shadow-2xs flex items-center gap-2.5 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#FDF2F2] flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-[#990000]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Total Orders</div>
            <div
              data-testid="kpi-total-orders"
              className="text-base sm:text-xl font-bold text-slate-900 leading-tight mt-0.5 truncate"
            >
              {kpiMetrics.totalOrders}
            </div>
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1 text-[10px] sm:text-[11px]">
              <span className="inline-flex items-center gap-0.5 font-bold text-[#16A34A]">
                <TrendingUp className="w-3 h-3" />{' '}
                {kpiMetrics.ordersGrowthPct >= 0
                  ? `+${kpiMetrics.ordersGrowthPct}%`
                  : `${kpiMetrics.ordersGrowthPct}%`}
              </span>
              <span className="text-slate-400">{kpiMetrics.comparisonLabel}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Sales */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-5 shadow-2xs flex items-center gap-2.5 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#FDF2F2] flex items-center justify-center shrink-0">
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-400/20 border border-amber-500/40 flex items-center justify-center text-[#990000] font-bold text-xs">
              <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#990000]" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Total Sales</div>
            <div
              data-testid="kpi-total-sales"
              className="text-base sm:text-xl font-bold text-slate-900 leading-tight mt-0.5 truncate"
            >
              ৳ {kpiMetrics.totalSales.toLocaleString()}
            </div>
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1 text-[10px] sm:text-[11px]">
              <span className="inline-flex items-center gap-0.5 font-bold text-[#16A34A]">
                <TrendingUp className="w-3 h-3" />{' '}
                {kpiMetrics.salesGrowthPct >= 0
                  ? `+${kpiMetrics.salesGrowthPct}%`
                  : `${kpiMetrics.salesGrowthPct}%`}
              </span>
              <span className="text-slate-400">{kpiMetrics.comparisonLabel}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Items */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-5 shadow-2xs flex items-center gap-2.5 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#FDF2F2] flex items-center justify-center shrink-0">
            <Box className="w-5 h-5 sm:w-6 sm:h-6 text-[#990000]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Total Items</div>
            <div
              data-testid="kpi-total-items"
              className="text-base sm:text-xl font-bold text-slate-900 leading-tight mt-0.5 truncate"
            >
              {kpiMetrics.totalItems}
            </div>
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1 text-[10px] sm:text-[11px]">
              <span className="inline-flex items-center gap-0.5 font-bold text-[#16A34A]">
                <TrendingUp className="w-3 h-3" />{' '}
                {kpiMetrics.itemsGrowthPct >= 0
                  ? `+${kpiMetrics.itemsGrowthPct}%`
                  : `${kpiMetrics.itemsGrowthPct}%`}
              </span>
              <span className="text-slate-400">{kpiMetrics.comparisonLabel}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Total Customers */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-5 shadow-2xs flex items-center gap-2.5 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#FDF2F2] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-[#990000]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">Total Customers</div>
            <div
              data-testid="kpi-total-customers"
              className="text-base sm:text-xl font-bold text-slate-900 leading-tight mt-0.5 truncate"
            >
              {kpiMetrics.totalCustomers}
            </div>
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1 text-[10px] sm:text-[11px]">
              <span className="inline-flex items-center gap-0.5 font-bold text-[#16A34A]">
                <TrendingUp className="w-3 h-3" />{' '}
                {kpiMetrics.customersGrowthPct >= 0
                  ? `+${kpiMetrics.customersGrowthPct}%`
                  : `${kpiMetrics.customersGrowthPct}%`}
              </span>
              <span className="text-slate-400">{kpiMetrics.comparisonLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          C & D. ORDER ACTIVITY (8 COLS) + TOP SELLING PRODUCTS (4 COLS)
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* C. Order activity (Red Bar Chart) */}
        <div className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          {/* Card Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Order activity</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Activity Overview</p>
            </div>

            <div className="flex items-center gap-4 text-right">
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  TOTAL
                </div>
                <div
                  data-testid="order-activity-30d-total"
                  className="text-xs font-bold text-slate-800 mt-0.5"
                >
                  {analytics.barTotal}
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  AVG
                </div>
                <div
                  data-testid="order-activity-30d-avg"
                  className="text-xs font-bold text-slate-800 mt-0.5"
                >
                  {analytics.barAvg}
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  BEST
                </div>
                <div
                  data-testid="order-activity-30d-best"
                  className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1 mt-0.5"
                >
                  <TrendingUp className="w-3 h-3" />
                  <span>{analytics.barBest}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bar Chart Body */}
          <div className="relative pt-2 pb-12 overflow-x-auto">
            <div className="min-w-[640px] pl-2">
              {/* Horizontal Grid Lines + Y-Axis */}
              <div className="relative h-48 flex">
                {/* Y-Axis Labels */}
                <div className="w-7 flex flex-col justify-between text-[10px] text-slate-400 pr-2 text-right select-none pb-1">
                  {analytics.barYTicks.map((tick, idx) => (
                    <span key={idx}>{tick}</span>
                  ))}
                </div>

                {/* Plot Area */}
                <div className="flex-1 relative">
                  {/* Dashed Grid Lines */}
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                    <div className="border-b border-dashed border-slate-200/90 w-full h-0" />
                    <div className="border-b border-dashed border-slate-200/90 w-full h-0" />
                    <div className="border-b border-dashed border-slate-200/90 w-full h-0" />
                    <div className="border-b border-dashed border-slate-200/90 w-full h-0" />
                    <div className="border-b border-slate-200 w-full h-0" />
                  </div>

                  {/* 30 Vertical Bars */}
                  <div className="relative z-10 h-full grid grid-cols-[repeat(30,minmax(0,1fr))] items-end gap-1 px-1">
                    {analytics.dailyBarData.map((d) => {
                      const heightPct = Math.round(
                        (d.count / Math.max(1, analytics.barMaxY)) * 100
                      );
                      return (
                        <div
                          key={d.date}
                          className="h-full flex flex-col justify-end items-center group relative"
                          title={`${d.date}: ${d.count} orders`}
                        >
                          {/* Value label above bar */}
                          <span className="text-[9px] font-semibold text-slate-600 mb-0.5 leading-none">
                            {d.count}
                          </span>
                          {/* Red Bar */}
                          <div
                            className="w-full max-w-[14px] bg-[#990000] group-hover:bg-[#b30000] rounded-t-sm transition-all"
                            style={{
                              height: d.count > 0 ? `${Math.max(4, heightPct)}%` : '0%',
                            }}
                          />
                          {/* Rotated Date Label */}
                          <div className="absolute -bottom-2 right-1/2 origin-top-right -rotate-45 text-[8px] text-slate-400 whitespace-nowrap font-mono pointer-events-none">
                            {d.date}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* D. Top Selling Products */}
        <div
          data-testid="dashboard-top-selling-products"
          className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col"
        >
          <h2 className="text-sm font-bold text-slate-900 mb-4">Top Selling Products</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-y border-slate-100 text-[10px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 px-2.5">IMAGE</th>
                  <th className="py-2.5 px-2.5">NAME</th>
                  <th className="py-2.5 px-2.5 text-center">SOLD</th>
                  <th className="py-2.5 px-2.5 text-right">PRICE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {analytics.topSellingProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400 text-xs">
                      No products found in store catalog
                    </td>
                  </tr>
                ) : (
                  analytics.topSellingProducts.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-2.5">
                        <img
                          src={row.imageUrl}
                          alt={row.title}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 bg-slate-100"
                        />
                      </td>
                      <td className="py-3 px-2.5 font-semibold text-slate-700 text-[11px]">
                        {row.title}
                      </td>
                      <td className="py-3 px-2.5 text-center font-semibold text-slate-600 text-[11px]">
                        {row.sold}
                      </td>
                      <td className="py-3 px-2.5 text-right font-semibold text-slate-600 text-[11px] whitespace-nowrap">
                        ৳ {row.priceBdt.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ====================================================================
          E & F. ORDER STATUS (8 COLS) + ORDER AREAS (4 COLS)
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* E. Order status (Doughnut Chart + Breakdown) */}
        <div
          data-testid="dashboard-order-status"
          className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between"
        >
          <h2 className="text-sm font-bold text-slate-900">Order status</h2>

          <div className="py-6 flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-12">
            {/* Multi-Segment Doughnut */}
            <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="16"
                />
                {statusDoughnutArcs.map((arc, idx) => (
                  <circle
                    key={idx}
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="16"
                    strokeDasharray={arc.dashArray}
                    strokeDashoffset={arc.dashOffset}
                    strokeLinecap="butt"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold text-slate-800">
                  {kpiMetrics.totalOrders}
                </span>
              </div>
            </div>

            {/* Status Legend Boxes */}
            <div className="flex flex-col gap-2.5 w-full sm:w-auto sm:min-w-[260px]">
              {analytics.orderStatusBreakdown.length === 0 ? (
                <div className="border border-slate-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-8 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold text-[11px]">
                      Pending
                    </span>
                    <span className="text-xs font-bold text-slate-800">0</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-600">৳ 0</span>
                </div>
              ) : (
                analytics.orderStatusBreakdown.map((st) => (
                  <div
                    key={st.key}
                    className="border border-slate-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-8 shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                      <span className="text-xs font-bold text-slate-800">{st.count}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      ৳ {st.amountBdt.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-center text-xs font-bold text-slate-700">
            Total: ৳ {analytics.orderStatusTotalAmountBdt.toLocaleString()}
          </div>
        </div>

        {/* F. Order Areas */}
        <div
          data-testid="dashboard-order-areas"
          className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col"
        >
          <h2 className="text-sm font-bold text-slate-900 mb-5">Order Areas</h2>

          <div className="space-y-4">
            {analytics.orderAreas.length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">
                No order area data in selected range
              </div>
            ) : (
              analytics.orderAreas.map((row) => (
                <div key={row.area} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 w-28 truncate shrink-0" title={row.area}>
                    {row.area}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#991B1B] rounded-full transition-all"
                      style={{ width: `${Math.max(8, row.pct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-800 w-6 text-right">
                    {row.count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ====================================================================
          G & H (PART 1). RECENT ORDERS (8 COLS) + ORDER SOURCES (4 COLS)
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Orders Table */}
        <div
          data-testid="dashboard-recent-orders"
          className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs"
        >
          <h2 className="text-sm font-bold text-slate-900 mb-4">Recent Orders</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-y border-slate-100 text-[10px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 px-3">ORDER ID</th>
                  <th className="py-2.5 px-3">ITEM</th>
                  <th className="py-2.5 px-3">AMOUNT</th>
                  <th className="py-2.5 px-3">EMPLOYEE</th>
                  <th className="py-2.5 px-3 text-center">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {analytics.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400 text-xs">
                      No recent orders in selected range
                    </td>
                  </tr>
                ) : (
                  analytics.recentOrders.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => ord.rawOrder && onSelectOrder && onSelectOrder(ord.rawOrder)}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        onSelectOrder ? 'cursor-pointer' : ''
                      }`}
                    >
                      <td className="py-3 px-3 font-medium text-slate-500 whitespace-nowrap text-[11px]">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={ord.imageUrl}
                            alt={ord.itemTitle}
                            className="w-8 h-8 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-700 text-[11px] truncate max-w-[240px]">
                              {ord.itemTitle}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[240px]">
                              {ord.itemMeta}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap text-[11px]">
                        ৳ {ord.amountBdt.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap text-[11px]">
                        {ord.employee}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-semibold ${ord.badgeClass}`}
                        >
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Sources (Green Doughnut) */}
        <div
          data-testid="dashboard-order-sources"
          className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between"
        >
          <h2 className="text-sm font-bold text-slate-900">Order Sources</h2>

          <div className="py-6 flex flex-col items-center justify-center gap-6">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="16"
                />
                {sourceDoughnutArcs.map((arc, idx) => (
                  <circle
                    key={idx}
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="16"
                    strokeDasharray={arc.dashArray}
                    strokeDashoffset={arc.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-800 leading-none">
                  {kpiMetrics.totalOrders}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                  ORDERS
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {analytics.orderSources.length === 0 ? (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Website</span>
                  <span className="font-bold">0</span>
                </div>
              ) : (
                analytics.orderSources.map((src) => (
                  <div
                    key={src.source}
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold ${src.pillClass}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${src.dotClass}`} />
                    <span>{src.source}</span>
                    <span className="font-bold">{src.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div />
        </div>
      </div>

      {/* ====================================================================
          G & H (PART 2). HOURLY REPORT (8 COLS) + ORDER HEALTH (4 COLS)
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Hourly Report (24h Red Spline Line Chart) */}
        <div
          data-testid="dashboard-hourly-report"
          className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Hourly Report</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Orders by hour of day</p>
            </div>

            <div className="flex items-center gap-4 text-right">
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  TOTAL
                </div>
                <div className="text-xs font-bold text-slate-800 mt-0.5">
                  {analytics.hourlyTotal}
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  AVG
                </div>
                <div className="text-xs font-bold text-slate-800 mt-0.5">
                  {analytics.hourlyAvg}
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  PEAK
                </div>
                <div className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1 mt-0.5">
                  <TrendingUp className="w-3 h-3" />
                  <span>{analytics.hourlyPeakCount}</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    {analytics.hourlyPeakLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="w-full overflow-x-auto pt-2">
            <div className="min-w-[620px]">
              <svg viewBox="0 0 760 190" className="w-full h-48 overflow-visible">
                <defs>
                  <linearGradient id="hourlyRedArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#990000" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#990000" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Dashed Grid Lines & Y-Axis Labels */}
                {analytics.hourlyYTicks.map((val, idx) => {
                  const maxVal = Math.max(4, analytics.hourlyMaxY);
                  const y = 26 + (1 - val / maxVal) * (180 - 26 - 24);
                  return (
                    <g key={idx}>
                      <text
                        x="16"
                        y={y + 3}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px]"
                      >
                        {val}
                      </text>
                      <line
                        x1="28"
                        y1={y}
                        x2="742"
                        y2={y}
                        stroke="#E2E8F0"
                        strokeDasharray={val === 0 ? undefined : '3 3'}
                        strokeWidth="1"
                      />
                    </g>
                  );
                })}

                {/* Area under curve */}
                <path d={hourlyAreaPath} fill="url(#hourlyRedArea)" />

                {/* Smooth Red Curve */}
                <path
                  d={hourlyLinePath}
                  fill="none"
                  stroke="#990000"
                  strokeWidth="2.2"
                />

                {/* Data Points & Value Labels */}
                {hourlySvgPoints.map((pt, idx) => (
                  <g key={idx}>
                    <text
                      x={pt.x}
                      y={pt.y - 8}
                      textAnchor="middle"
                      className="fill-slate-600 text-[9px] font-semibold"
                    >
                      {pt.count}
                    </text>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="3.2"
                      fill="#FFFFFF"
                      stroke="#990000"
                      strokeWidth="1.8"
                    />
                    {pt.showTick && (
                      <text
                        x={pt.x}
                        y={176}
                        textAnchor="middle"
                        className="fill-slate-400 text-[9px]"
                      >
                        {pt.hourLabel}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </div>

        {/* Order health (Semicircular Green Gauge) */}
        <div
          data-testid="dashboard-order-health"
          className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between"
        >
          <h2 className="text-sm font-bold text-slate-900">Order health</h2>

          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative w-52 h-28 flex items-end justify-center overflow-hidden">
              <svg viewBox="0 0 200 110" className="w-full h-full">
                <path
                  d="M 20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <path
                  d="M 20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeDasharray={GAUGE_ARC_LENGTH}
                  strokeDashoffset={
                    GAUGE_ARC_LENGTH * (1 - analytics.realOrderPct / 100)
                  }
                />
              </svg>
              <div className="absolute bottom-1 inset-x-0 text-center">
                <span className="text-2xl font-bold text-slate-800">
                  {analytics.realOrderPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                <span>Real Order</span>
              </div>
              <span className="font-bold text-slate-800">
                {analytics.realOrderPct}%
              </span>
            </div>
            <div className="border-t border-slate-100" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span>Fake Order</span>
              </div>
              <span className="font-bold text-slate-800">
                {analytics.fakeOrderPct}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          I. BRAND OVERVIEW & CATEGORY OVERVIEW (JOINED 2-COLUMN CONTAINER)
      ==================================================================== */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
        {/* Left: Brand Overview */}
        <div data-testid="dashboard-brand-overview" className="p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Brand Overview</h2>
          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* Multi-Brand Doughnut */}
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="15"
                />
                {brandDoughnutArcs.map((arc, idx) => (
                  <circle
                    key={idx}
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="15"
                    strokeDasharray={arc.dashArray}
                    strokeDashoffset={arc.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-bold text-slate-800 leading-none">
                  {kpiMetrics.totalOrders}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 mt-1">
                  ৳ {brandTotalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Brand Items List */}
            <div className="flex-1 w-full space-y-2.5">
              {analytics.brandOverview.length === 0 ? (
                <div className="border border-slate-200 rounded-xl p-3 text-center text-xs text-slate-400">
                  No brand orders in selected range
                </div>
              ) : (
                analytics.brandOverview.map((b) => (
                  <div
                    key={b.brand}
                    className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: b.color }}
                      />
                      <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 font-bold text-xs shrink-0">
                        {b.initial}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          {b.brand}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {b.ordersCount} orders
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                      ৳ {b.amountBdt.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Category Overview */}
        <div data-testid="dashboard-category-overview" className="p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Category Overview</h2>
          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* Multi-Category Doughnut */}
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="15"
                />
                {categoryDoughnutArcs.map((arc, idx) => (
                  <circle
                    key={idx}
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="15"
                    strokeDasharray={arc.dashArray}
                    strokeDashoffset={arc.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-bold text-slate-800 leading-none">
                  {kpiMetrics.totalOrders}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 mt-1">
                  ৳ {categoryTotalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Category Items List */}
            <div className="flex-1 w-full space-y-2.5">
              {analytics.categoryOverview.length === 0 ? (
                <div className="border border-slate-200 rounded-xl p-3 text-center text-xs text-slate-400">
                  No category orders in selected range
                </div>
              ) : (
                analytics.categoryOverview.map((c) => (
                  <div
                    key={c.category}
                    className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      <img
                        src={c.imageUrl}
                        alt={c.category}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          {c.category}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {c.ordersCount} orders
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                      ৳ {c.amountBdt.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          J. EMPLOYEE REPORT (FULL WIDTH TABLE WITH 16 COLORED STATUS PILLS)
          NOTE: Left untouched as explicitly requested by the user.
      ==================================================================== */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
        <h2 className="text-sm font-bold text-slate-900 mb-4">Employee Report</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-y border-slate-100">
                <th className="py-2.5 px-2 text-left text-[9px] font-bold uppercase text-slate-500 whitespace-nowrap">
                  EMPLOYEE
                </th>
                {EMPLOYEE_STATUS_HEADERS.map((st) => (
                  <th key={st.label} className="py-2.5 px-0.5 whitespace-nowrap">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded-full border text-[8.5px] font-semibold leading-tight ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                  </th>
                ))}
                <th className="py-2.5 px-2 text-right text-[9px] font-bold uppercase text-slate-500 whitespace-nowrap">
                  AMOUNT
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[11px]">
              {(() => {
                const ownerName = user?.fullName || store?.name || (lang === 'bn' ? 'স্টোর ওনার' : 'Store Owner');
                const getOrderStatus = (o: any) => String(o.orderStatus || '').toUpperCase();
                const statusCounts = [
                  incompleteOrders.length, // Incomplete
                  orders.filter((o) => ['PLACED', 'PENDING', 'IN_REVIEW'].includes(getOrderStatus(o))).length, // Pending
                  orders.filter((o) => getOrderStatus(o) === 'PENDING_RESPONSE').length, // Pending Response
                  orders.filter((o) => getOrderStatus(o) === 'NO_RESPONSE').length, // No Response
                  orders.filter((o) => getOrderStatus(o) === 'FAKE').length, // Fake
                  orders.filter((o) => getOrderStatus(o) === 'ADVANCE_PAYMENT').length, // Advance Payment
                  orders.filter((o) => getOrderStatus(o) === 'ON_HOLD').length, // On Hold
                  orders.filter((o) => ['CONFIRMED', 'APPROVED'].includes(getOrderStatus(o))).length, // Confirmed
                  orders.filter((o) => ['PROCESSING', 'PACKED'].includes(getOrderStatus(o))).length, // Processing
                  orders.filter((o) => getOrderStatus(o) === 'READY_FOR_PICKUP').length, // Ready For Pickup
                  orders.filter((o) => ['SHIPPED', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'].includes(getOrderStatus(o))).length, // In Transit
                  orders.filter((o) => getOrderStatus(o) === 'DELIVERED').length, // Delivered
                  orders.filter((o) => getOrderStatus(o) === 'PARTIAL_DELIVERED').length, // Partial Delivered
                  orders.filter((o) => getOrderStatus(o) === 'RETURNED').length, // Returned
                  orders.filter((o) => getOrderStatus(o) === 'CANCELLED').length, // Cancelled
                  orders.filter((o) => getOrderStatus(o) === 'LOST').length, // Lost
                ];
                const totalOrderAmount = orders.reduce(
                  (sum, o) => sum + Number(o.totalAmountBdt || o.subtotalBdt || 0),
                  0
                );
                return (
                  <>
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-3 px-2 text-left font-medium text-slate-700 whitespace-nowrap">
                        {ownerName}
                      </td>
                      {EMPLOYEE_STATUS_HEADERS.map((st, idx) => (
                        <td
                          key={st.label}
                          className={`py-3 px-0.5 font-semibold ${
                            (statusCounts[idx] || 0) > 0 ? 'text-slate-800 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {statusCounts[idx] || 0}
                        </td>
                      ))}
                      <td className="py-3 px-2 text-right font-semibold text-slate-700 whitespace-nowrap">
                        ৳ {totalOrderAmount.toLocaleString('en-US')}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/60 font-bold text-slate-800">
                      <td className="py-3 px-2 text-left whitespace-nowrap">Total</td>
                      {EMPLOYEE_STATUS_HEADERS.map((st, idx) => (
                        <td key={st.label} className="py-3 px-0.5">
                          {statusCounts[idx] || 0}
                        </td>
                      ))}
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        ৳ {totalOrderAmount.toLocaleString('en-US')}
                      </td>
                    </tr>
                  </>
                );
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* ====================================================================
          K. 365-DAY ORDER ACTIVITY HEATMAP
      ==================================================================== */}
      <div
        data-testid="dashboard-365d-heatmap"
        className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Order Activity</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Orders in the last 365 days</p>
          </div>

          <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            <div className="px-2 sm:px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-center min-w-0 sm:min-w-[74px]">
              <div className="text-[9px] font-bold uppercase text-slate-400">TOTAL</div>
              <div
                data-testid="heatmap-365-total"
                className="text-xs sm:text-sm font-bold text-[#990000]"
              >
                {analytics.heatmapTotal}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-center min-w-0 sm:min-w-[74px]">
              <div className="text-[9px] font-bold uppercase text-slate-400">HIGHEST</div>
              <div
                data-testid="heatmap-365-highest"
                className="text-xs sm:text-sm font-bold text-[#16A34A]"
              >
                {analytics.heatmapHighest}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-center min-w-0 sm:min-w-[74px]">
              <div className="text-[9px] font-bold uppercase text-slate-400">LOWEST</div>
              <div
                data-testid="heatmap-365-lowest"
                className="text-xs sm:text-sm font-bold text-slate-700"
              >
                {analytics.heatmapLowest}
              </div>
            </div>
            <div className="px-2 sm:px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/50 text-center min-w-0 sm:min-w-[74px]">
              <div className="text-[9px] font-bold uppercase text-slate-400">AVERAGE</div>
              <div
                data-testid="heatmap-365-average"
                className="text-xs sm:text-sm font-bold text-blue-600"
              >
                {analytics.heatmapAverage}
              </div>
            </div>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto pt-1">
          <div className="min-w-[760px]">
            {/* Month Labels Row */}
            <div className="flex items-center pl-8 mb-1.5 text-[10px] text-slate-400 justify-between pr-2">
              {[
                'Nov',
                'Dec',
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
              ].map((m, idx) => (
                <span key={idx}>{m}</span>
              ))}
            </div>

            <div className="flex items-start gap-2">
              {/* Day of Week Labels */}
              <div className="w-6 flex flex-col justify-between h-[106px] py-2 text-[9px] text-slate-400">
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
              </div>

              {/* 53 Weeks Columns */}
              <div className="flex-1 grid grid-cols-[repeat(53,minmax(0,1fr))] gap-1">
                {analytics.heatmapWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-1">
                    {week.map((cell) => {
                      const bgClass =
                        cell.level === 4
                          ? 'bg-[#990000]'
                          : cell.level === 3
                          ? 'bg-[#DC2626]'
                          : cell.level === 2
                          ? 'bg-[#F87171]'
                          : cell.level === 1
                          ? 'bg-[#FECACA]'
                          : 'bg-[#F1F5F9]';
                      return (
                        <div
                          key={cell.date}
                          onMouseEnter={() =>
                            setHoveredHeatmapCell({ date: cell.date, count: cell.count })
                          }
                          onMouseLeave={() => setHoveredHeatmapCell(null)}
                          className={`w-full aspect-square rounded-[2px] ${bgClass} hover:ring-1 hover:ring-slate-400 transition-all cursor-pointer`}
                          title={`${cell.date}: ${cell.count} orders`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legend & Hover Helper */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
          <span>
            {hoveredHeatmapCell
              ? `${hoveredHeatmapCell.date}: ${hoveredHeatmapCell.count} orders`
              : 'Hover a cell to see daily orders'}
          </span>

          <div className="flex items-center gap-1.5">
            <span>Less</span>
            <span className="w-3 h-3 rounded-[2px] bg-[#F1F5F9] inline-block" />
            <span className="w-3 h-3 rounded-[2px] bg-[#FECACA] inline-block" />
            <span className="w-3 h-3 rounded-[2px] bg-[#F87171] inline-block" />
            <span className="w-3 h-3 rounded-[2px] bg-[#DC2626] inline-block" />
            <span className="w-3 h-3 rounded-[2px] bg-[#990000] inline-block" />
            <span>More</span>
          </div>
        </div>
      </div>

      {/* ====================================================================
          L. VISITOR ANALYTICS — TOP PAGES & DEVICES
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Top Pages (8 cols) */}
        <div
          data-testid="dashboard-top-pages"
          className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col"
        >
          <div className="flex items-start gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
              <FileText size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Top Pages</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Most visited pages in selected range
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3 w-8">#</th>
                  <th className="py-2.5 px-2">PAGE</th>
                  <th className="py-2.5 px-3 text-right w-24">UNIQUE</th>
                  <th className="py-2.5 pl-3 text-right w-20">TOTAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 text-xs">
                {analytics.topPages.map((row) => (
                  <tr key={row.rank} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 pr-3 text-[11px] font-medium text-slate-400">
                      {row.rank}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11.5px] text-slate-700 truncate max-w-[340px]">
                      {row.page}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-indigo-600">
                      {row.unique}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-bold text-slate-800">
                      {row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Devices (4 cols) */}
        <div
          data-testid="dashboard-devices"
          className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col"
        >
          <div className="flex items-start gap-2.5 mb-5">
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
              <Smartphone size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Devices</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Visitor device breakdown</p>
            </div>
          </div>

          <div className="space-y-5">
            {analytics.devicesBreakdown.map((dev) => (
              <div key={dev.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{dev.label}</span>
                  <span className="font-bold text-slate-800">{dev.count}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${dev.barClass}`}
                    style={{ width: `${dev.pct}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400">{dev.pct}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ====================================================================
          M. VISITOR ANALYTICS — BROWSERS & TRAFFIC SOURCES
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Browsers */}
        <div
          data-testid="dashboard-browsers"
          className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col"
        >
          <div className="flex items-start gap-2.5 mb-5">
            <div className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 mt-0.5">
              <Globe size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Browsers</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Which browsers visitors use</p>
            </div>
          </div>

          <div className="space-y-4">
            {analytics.browsersBreakdown.map((br) => (
              <div key={br.name} className="flex items-center gap-3">
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{br.name}</span>
                    <span className="text-[11px] text-slate-400">{br.pct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#06B6D4]"
                      style={{ width: `${br.pct}%` }}
                    />
                  </div>
                </div>
                <span className="w-7 text-right text-xs font-bold text-slate-800 shrink-0">
                  {br.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Traffic Sources */}
        <div
          data-testid="dashboard-traffic-sources"
          className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col"
        >
          <div className="flex items-start gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center shrink-0 mt-0.5">
              <Share2 size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Traffic Sources</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Where visitors come from</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {analytics.trafficSources.map((src) => (
              <div
                key={src.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Link2 size={13} className="text-pink-500 shrink-0" />
                  <span className="text-slate-700 font-medium truncate">{src.domain}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] text-slate-400">{src.pct}</span>
                  <span className="w-5 text-right font-bold text-slate-800">{src.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ====================================================================
          N. RECENT VISITORS (FULL WIDTH TABLE)
      ==================================================================== */}
      <div
        data-testid="dashboard-recent-visitors"
        className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs"
      >
        <div className="flex items-start gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
            <Clock size={15} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 leading-tight">Recent Visitors</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Last 30 visits</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4 whitespace-nowrap">TIME</th>
                <th className="py-2.5 px-3 whitespace-nowrap">PAGE</th>
                <th className="py-2.5 px-3 whitespace-nowrap">IP</th>
                <th className="py-2.5 px-3 whitespace-nowrap">LOCATION</th>
                <th className="py-2.5 px-3 whitespace-nowrap">DEVICE</th>
                <th className="py-2.5 px-3 whitespace-nowrap">BROWSER</th>
                <th className="py-2.5 pl-3 whitespace-nowrap">REFERRER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80 text-xs">
              {analytics.recentVisitors.map((visit) => (
                <tr key={visit.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pr-4 text-slate-500 whitespace-nowrap">{visit.time}</td>
                  <td className="py-3 px-3 font-mono text-[11.5px] text-indigo-600 whitespace-nowrap">
                    {visit.page}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-blue-600 font-mono text-[11.5px]">
                      <MapPin size={12} className="text-rose-500 shrink-0" />
                      {visit.ip}
                    </span>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <Globe size={12} className="text-sky-500 shrink-0" />
                      {visit.location}
                    </span>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {visit.device === 'Mobile' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-600 border border-purple-200/60 text-[11px] font-semibold">
                        <Smartphone size={11} />
                        Mobile
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200/60 text-[11px] font-semibold">
                        <Monitor size={11} />
                        Desktop
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{visit.browser}</td>
                  <td className="py-3 pl-3 text-slate-400 whitespace-nowrap">{visit.referrer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
