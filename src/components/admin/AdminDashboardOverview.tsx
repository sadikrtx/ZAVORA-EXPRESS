import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  MessageSquare,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { AdminTabKey, formatBnMoney } from './adminNavConfig';
import { AnimatedCounter, GlassSparkline } from './adminSharedUi';

export interface SystemWarningItem {
  key: 'APP_URL' | 'EXTERNAL_API_ENCRYPTION_KEY' | 'PAYVERIFY';
  titleBn: string;
  descriptionBn: string;
  targetTab: AdminTabKey;
  actionLabelBn: string;
}

interface AdminDashboardOverviewProps {
  data: any;
  onNavigateTab: (tab: AdminTabKey) => void;
}

function isDeliveredStatus(status: string | null | undefined): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'DELIVERED' || s === 'COMPLETED';
}

function isCancelledStatus(status: string | null | undefined): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'CANCELLED' || s === 'CANCELED';
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  data,
  onNavigateTab,
}) => {
  const [chartDays, setChartDays] = useState<7 | 30>(7);

  const stats = data?.stats || {};
  const allOrders: any[] = Array.isArray(data?.orders) ? data.orders : [];
  const allUsers: any[] = Array.isArray(data?.users) ? data.users : [];
  const allStores: any[] = Array.isArray(data?.stores) ? data.stores : [];
  const allProducts: any[] = Array.isArray(data?.resellerProducts) ? data.resellerProducts : [];
  const systemWarnings: SystemWarningItem[] = Array.isArray(data?.systemWarnings)
    ? data.systemWarnings
    : [];

  // Role-separated honest counts (sellers and resellers are NEVER merged)
  const counts = useMemo(() => {
    const sellers = allUsers.filter((u) => String(u.role || '').toUpperCase() === 'SELLER');
    const resellers = allUsers.filter((u) => String(u.role || '').toUpperCase() === 'RESELLER');
    const customers = allUsers.filter((u) => String(u.role || '').toUpperCase() === 'CUSTOMER');

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const todayOrders = allOrders.filter((o) => {
      const ts = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      return ts >= todayMs;
    });
    const todayRevenueBdt = todayOrders
      .filter((o) => !isCancelledStatus(o.orderStatus))
      .reduce((sum, o) => sum + Number(o.totalAmountBdt || 0), 0);

    const newSellersToday =
      typeof stats.newSellersToday === 'number'
        ? stats.newSellersToday
        : sellers.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= todayMs).length;
    const newResellersToday =
      typeof stats.newResellersToday === 'number'
        ? stats.newResellersToday
        : resellers.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= todayMs).length;

    const pendingSellerApps =
      typeof stats.pendingSellerApplications === 'number'
        ? stats.pendingSellerApplications
        : sellers.filter((u) =>
            ['PENDING', 'INFO_REQUESTED'].includes(
              String(u.sellerApplicationStatus || u.accountStatus || '').toUpperCase()
            )
          ).length;

    const pendingResellerApps =
      typeof stats.pendingResellerApplications === 'number'
        ? stats.pendingResellerApplications
        : resellers.filter((u) =>
            ['PENDING', 'INFO_REQUESTED'].includes(
              String(u.resellerApplicationStatus || u.accountStatus || '').toUpperCase()
            )
          ).length;

    const pendingMarketplaceListings =
      typeof stats.marketplacePendingListings === 'number'
        ? stats.marketplacePendingListings
        : allProducts.filter(
            (p) => String(p.marketplaceApprovalStatus || '').toUpperCase() === 'PENDING'
          ).length;

    const pendingWithdrawals =
      typeof stats.pendingWithdrawalsCount === 'number'
        ? stats.pendingWithdrawalsCount
        : (Array.isArray(data?.withdrawals) ? data.withdrawals : []).filter((w: any) =>
            ['PENDING', 'REQUESTED', 'IN_REVIEW'].includes(String(w.status || '').toUpperCase())
          ).length;

    const openSupportTickets =
      typeof stats.openSupportTicketsCount === 'number' ? stats.openSupportTicketsCount : 0;

    const totalPendingActions =
      pendingSellerApps +
      pendingResellerApps +
      pendingMarketplaceListings +
      pendingWithdrawals +
      openSupportTickets;

    const storefrontPublished =
      typeof stats.storefrontPublishedProducts === 'number'
        ? stats.storefrontPublishedProducts
        : allProducts.filter((p) => String(p.publicationStatus || '').toUpperCase() === 'PUBLISHED')
            .length;

    const marketplaceApproved =
      typeof stats.marketplaceApprovedProducts === 'number'
        ? stats.marketplaceApprovedProducts
        : allProducts.filter(
            (p) => String(p.marketplaceApprovalStatus || '').toUpperCase() === 'APPROVED'
          ).length;

    const externalCatalogCount =
      typeof stats.externalCatalogProducts === 'number'
        ? stats.externalCatalogProducts
        : (Array.isArray(data?.marketplaceProducts) ? data.marketplaceProducts : []).length;

    return {
      todayOrdersCount:
        typeof stats.todayOrdersCount === 'number' ? stats.todayOrdersCount : todayOrders.length,
      todayRevenueBdt:
        typeof stats.todayRevenueBdt === 'number' ? stats.todayRevenueBdt : todayRevenueBdt,
      newSellersToday,
      newResellersToday,
      pendingSellerApps,
      pendingResellerApps,
      pendingMarketplaceListings,
      pendingWithdrawals,
      openSupportTickets,
      totalPendingActions,
      totalSellers:
        typeof stats.totalSellersOnly === 'number' ? stats.totalSellersOnly : sellers.length,
      totalResellers:
        typeof stats.totalResellersOnly === 'number' ? stats.totalResellersOnly : resellers.length,
      totalCustomers:
        typeof stats.totalCustomers === 'number' ? stats.totalCustomers : customers.length,
      activeStores: allStores.filter((s) => String(s.status || '').toUpperCase() === 'PUBLISHED')
        .length,
      storefrontPublished,
      marketplaceApproved,
      externalCatalogCount,
    };
  }, [allOrders, allProducts, allStores, allUsers, data?.marketplaceProducts, data?.withdrawals, stats]);

  // Real 7/30-day sales chart data (never fabricate numbers)
  const salesTrendData = useMemo(() => {
    const days: Array<{ key: string; label: string; orders: number; revenue: number }> = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' });
      days.push({ key, label, orders: 0, revenue: 0 });
    }

    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const o of allOrders) {
      if (!o.createdAt || isCancelledStatus(o.orderStatus)) continue;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.orders += 1;
        bucket.revenue += Number(o.totalAmountBdt || 0);
      }
    }
    return days;
  }, [allOrders, chartDays]);

  const hasChartData = salesTrendData.some((d) => d.orders > 0 || d.revenue > 0);

  // Top Products & Top Sellers ONLY from real delivered orders
  const { topProducts, topSellers } = useMemo(() => {
    const delivered = allOrders.filter((o) => isDeliveredStatus(o.orderStatus));
    const prodMap = new Map<string, { title: string; qty: number; revenue: number }>();
    const sellerMap = new Map<string, { uid: string; name: string; orders: number; revenue: number }>();

    const userNameByUid = new Map<string, string>();
    for (const u of allUsers) {
      userNameByUid.set(
        u.uid,
        u.sellerStoreName || u.resellerStoreName || u.businessName || u.fullName || 'বিক্রেতা'
      );
    }

    for (const o of delivered) {
      const revenue = Number(o.totalAmountBdt || 0);
      const sellerKey = String(o.sellerUid || o.fulfillmentOwnerUid || o.resellerUid || '');
      if (sellerKey) {
        const current = sellerMap.get(sellerKey) || {
          uid: sellerKey,
          name: userNameByUid.get(sellerKey) || 'বিক্রেতা',
          orders: 0,
          revenue: 0,
        };
        current.orders += 1;
        current.revenue += revenue;
        sellerMap.set(sellerKey, current);
      }

      const items = Array.isArray(o.items)
        ? o.items
        : (() => {
            try {
              const parsed = JSON.parse(o.itemsJson || '[]');
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return [];
            }
          })();

      if (items.length > 0) {
        for (const item of items) {
          const title = String(item.title || item.name || item.productName || 'পণ্য').trim();
          const qty = Math.max(1, Number(item.quantity || 1));
          const lineRev = Number(item.lineTotalBdt || item.unitPriceBdt || item.price || 0) * (item.lineTotalBdt ? 1 : qty);
          const cur = prodMap.get(title) || { title, qty: 0, revenue: 0 };
          cur.qty += qty;
          cur.revenue += lineRev;
          prodMap.set(title, cur);
        }
      } else if (o.productTitle) {
        const title = String(o.productTitle).trim();
        const qty = Math.max(1, Number(o.quantity || 1));
        const cur = prodMap.get(title) || { title, qty: 0, revenue: 0 };
        cur.qty += qty;
        cur.revenue += revenue;
        prodMap.set(title, cur);
      }
    }

    return {
      topProducts: Array.from(prodMap.values())
        .sort((a, b) => b.revenue - a.revenue || b.qty - a.qty)
        .slice(0, 5),
      topSellers: Array.from(sellerMap.values())
        .filter((s) => s.orders > 0)
        .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)
        .slice(0, 5),
    };
  }, [allOrders, allUsers]);

  const pendingQueueItems: Array<{
    key: string;
    labelBn: string;
    hintBn: string;
    count: number;
    targetTab: AdminTabKey;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      key: 'seller_apps',
      labelBn: 'সেলার আবেদন',
      hintBn: 'নতুন সেলার যাচাই ও অনুমোদন',
      count: counts.pendingSellerApps,
      targetTab: 'SELLER_APPLICATIONS',
      icon: UserCheck,
    },
    {
      key: 'reseller_apps',
      labelBn: 'রিসেলার আবেদন',
      hintBn: 'নতুন রিসেলার যাচাই ও অনুমোদন',
      count: counts.pendingResellerApps,
      targetTab: 'RESELLER_APPLICATIONS',
      icon: Users,
    },
    {
      key: 'marketplace_listings',
      labelBn: 'মার্কেটপ্লেস লিস্টিং',
      hintBn: 'পাবলিক মার্কেটপ্লেসে প্রকাশের অপেক্ষায়',
      count: counts.pendingMarketplaceListings,
      targetTab: 'MARKETPLACE_LISTINGS',
      icon: Package,
    },
    {
      key: 'withdrawals',
      labelBn: 'উত্তোলন অনুরোধ',
      hintBn: 'বিক্রেতা ও রিসেলার পেআউট যাচাই',
      count: counts.pendingWithdrawals,
      targetTab: 'WITHDRAWALS',
      icon: Wallet,
    },
    {
      key: 'support_tickets',
      labelBn: 'খোলা সাপোর্ট টিকেট',
      hintBn: 'কাস্টমারের উত্তর বাকি থাকা অনুরোধ',
      count: counts.openSupportTickets,
      targetTab: 'SUPPORT_SERVICES',
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-6" data-testid="admin-overview-panel">
      {/* 1. Honest System Configuration Warnings Strip */}
      {systemWarnings.length > 0 && (
        <section
          aria-label="সিস্টেম সতর্কতা"
          data-testid="admin-system-warnings"
          className="rounded-xl border border-amber-200 bg-amber-50/70 divide-y divide-amber-200/70"
        >
          {systemWarnings.map((warn) => (
            <div
              key={warn.key}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <span className="font-bold text-amber-950">{warn.titleBn}: </span>
                  <span className="text-amber-900">{warn.descriptionBn}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(warn.targetTab)}
                className="self-start sm:self-center shrink-0 text-xs font-bold text-amber-950 hover:text-amber-800 underline underline-offset-2 whitespace-nowrap cursor-pointer"
              >
                {warn.actionLabelBn}
              </button>
            </div>
          ))}
        </section>
      )}

      {/* 2. Today's Command Centre KPI Cards (Frosted Glass + Gradient Animated Numerals + Real Sparklines) */}
      <section
        aria-label="আজকের পরিসংখ্যান"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 zavora-glass-stagger"
      >
        <div className="zavora-glass-card zavora-glass-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-300">আজকের অর্ডার</div>
              <div className="text-3xl font-extrabold mt-1 tracking-tight zavora-kpi-num-emerald">
                <AnimatedCounter value={counts.todayOrdersCount} />
              </div>
            </div>
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400/25 to-teal-500/20 border border-emerald-300/30 text-emerald-200 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <GlassSparkline
            values={salesTrendData.map((d) => d.orders)}
            stroke="#34d399"
            fillId="sparkOrdersFill"
          />
          <div className="text-[11px] text-slate-400">
            {counts.todayOrdersCount === 0 ? 'আজ এখনো নতুন অর্ডার আসেনি' : 'মোট নথিভুক্ত অর্ডার'}
          </div>
        </div>

        <div className="zavora-glass-card zavora-glass-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-300">আজকের আয়</div>
              <div className="text-3xl font-extrabold mt-1 tracking-tight zavora-kpi-num">
                <AnimatedCounter value={counts.todayRevenueBdt} formatter={(n) => formatBnMoney(n)} />
              </div>
            </div>
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400/25 to-indigo-500/25 border border-sky-300/30 text-sky-200 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <GlassSparkline
            values={salesTrendData.map((d) => d.revenue)}
            stroke="#38bdf8"
            fillId="sparkRevenueFill"
          />
          <div className="text-[11px] text-slate-400">বাতিল অর্ডার বাদে বাস্তব বিক্রি</div>
        </div>

        <div className="zavora-glass-card zavora-glass-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-300">আজ নতুন যোগদান</div>
              <div className="text-3xl font-extrabold mt-1 tracking-tight zavora-kpi-num-violet">
                <AnimatedCounter value={counts.newSellersToday} />{' '}
                <span className="text-slate-400 font-light text-2xl">/</span>{' '}
                <AnimatedCounter value={counts.newResellersToday} />
              </div>
            </div>
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-400/25 to-fuchsia-500/20 border border-violet-300/30 text-violet-200 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <GlassSparkline
            values={[
              Math.max(0, counts.totalSellers - counts.newSellersToday),
              counts.totalSellers,
              counts.totalResellers,
            ]}
            stroke="#a78bfa"
            fillId="sparkJoinFill"
          />
          <div className="text-[11px] text-slate-400">
            সেলার {counts.newSellersToday} · রিসেলার {counts.newResellersToday}
          </div>
        </div>

        <div className="zavora-glass-card zavora-glass-card-hover p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-300">অপেক্ষমাণ কাজ</div>
              <div className="text-3xl font-extrabold mt-1 tracking-tight zavora-kpi-num-amber">
                <AnimatedCounter value={counts.totalPendingActions} />
              </div>
            </div>
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400/25 to-orange-500/20 border border-amber-300/30 text-amber-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <GlassSparkline
            values={pendingQueueItems.map((q) => q.count)}
            stroke="#fbbf24"
            fillId="sparkPendingFill"
          />
          <div className="text-[11px] text-slate-400">
            {counts.totalPendingActions === 0 ? 'সব যাচাই সম্পন্ন' : 'অগ্রাধিকার ভিত্তিতে দেখুন'}
          </div>
        </div>
      </section>

      {/* 3. Main Command Split: Pending Action Queue (Left) + Real Sales Trend (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pending Action Queue */}
        <section
          aria-label="অপেক্ষমাণ কাজের তালিকা"
          data-testid="admin-pending-queue"
          className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">অপেক্ষমাণ কাজের তালিকা</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ক্লিক করে সরাসরি সংশ্লিষ্ট পেজে ব্যবস্থা নিন
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
              মোট {counts.totalPendingActions}টি
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {pendingQueueItems.map((item) => {
              const Icon = item.icon;
              const hasPending = item.count > 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigateTab(item.targetTab)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/6 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                        hasPending
                          ? 'bg-amber-500/18 border-amber-400/35 text-amber-300 shadow-[0_0_16px_-6px_rgba(251,191,36,0.65)]'
                          : 'bg-white/6 border-white/12 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {item.labelBn}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{item.hintBn}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums border ${
                        hasPending
                          ? 'bg-amber-500/18 border-amber-400/35 text-amber-200'
                          : 'bg-white/6 border-white/10 text-slate-400'
                      }`}
                    >
                      {item.count.toLocaleString('en-IN')}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:text-emerald-300 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>

          {counts.totalPendingActions === 0 && (
            <div className="px-5 py-3 bg-emerald-50/60 border-t border-emerald-100 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>বর্তমানে কোনো অপেক্ষমাণ আবেদন বা অনুরোধ নেই।</span>
            </div>
          )}
        </section>

        {/* Real 7 / 30-Day Sales Chart OR Honest Empty State */}
        <section
          aria-label="বিক্রির ধারা"
          className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">বিক্রির ধারা</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                বাতিল অর্ডার বাদে বাস্তব অর্ডারের দৈনিক হিসাব
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setChartDays(7)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  chartDays === 7
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ৭ দিন
              </button>
              <button
                type="button"
                onClick={() => setChartDays(30)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  chartDays === 30
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ৩০ দিন
              </button>
            </div>
          </div>

          {hasChartData ? (
            <div className="h-[268px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrendData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminSalesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.36} />
                      <stop offset="55%" stopColor="#38bdf8" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="adminSalesStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#34d399" />
                      <stop offset="50%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#a78bfa" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#cbd5e1' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#cbd5e1' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(8, 15, 34, 0.9)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      borderRadius: '14px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                    formatter={(value: any, name: any) =>
                      name === 'revenue'
                        ? [formatBnMoney(value), 'মোট বিক্রি']
                        : [String(value), 'অর্ডার সংখ্যা']
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="url(#adminSalesStroke)"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#adminSalesFill)"
                    isAnimationActive
                    animationDuration={900}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[240px] flex flex-col items-center justify-center text-center px-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 space-y-2.5">
              <TrendingUp className="w-7 h-7 text-slate-400" />
              <div className="text-sm font-semibold text-slate-800">
                গত {chartDays === 7 ? '৭' : '৩০'} দিনে কোনো বিক্রির তথ্য নেই
              </div>
              <p className="text-xs text-slate-500 max-w-sm">
                প্রথম বাস্তব অর্ডার আসার সাথে সাথে এখানে দৈনিক বিক্রির লেখচিত্র তৈরি হবে।
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('ORDERS')}
                className="mt-1 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                অর্ডার তালিকা দেখুন
              </button>
            </div>
          )}
        </section>
      </div>

      {/* 4. Platform Summary Strip (Clear separation: Sellers vs Resellers & Storefront vs Marketplace products) */}
      <section
        aria-label="প্ল্যাটফর্মের সারসংক্ষেপ"
        className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200"
      >
        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">প্ল্যাটফর্মের সারসংক্ষেপ</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('REPORTS')}
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>বিস্তারিত অ্যানালিটিক্স</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-200">
          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500">সেলার / রিসেলার / কাস্টমার</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {counts.totalSellers} / {counts.totalResellers} / {counts.totalCustomers}
            </div>
            <div className="text-[11px] text-slate-500">আলাদা ভূমিকা অনুযায়ী গণনা</div>
          </div>
          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500">সক্রিয় স্টোর</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {counts.activeStores.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500">মোট {allStores.length}টি স্টোরের মধ্যে</div>
          </div>
          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500">স্টোরফ্রন্টে প্রকাশিত পণ্য</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {counts.storefrontPublished.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500">নিজস্ব স্টোরে দৃশ্যমান</div>
          </div>
          <div className="p-4 space-y-1">
            <div className="text-xs text-slate-500">মার্কেটপ্লেসে অনুমোদিত পণ্য</div>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {counts.marketplaceApproved.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500">
              বাইরের ক্যাটালগ: {counts.externalCatalogCount.toLocaleString('en-IN')}টি
            </div>
          </div>
        </div>
      </section>

      {/* 5. Top Delivered Products & Top Sellers (Strictly from real delivered orders only) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">সেরা পণ্য</h2>
              <p className="text-xs text-slate-500 mt-0.5">শুধু ডেলিভার্ড অর্ডার অনুযায়ী</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('PRODUCTS')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              সব পণ্য
            </button>
          </div>
          {topProducts.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <ShoppingBag className="w-6 h-6 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                এখনো কোনো ডেলিভার্ড অর্ডার নেই
              </div>
              <p className="text-xs text-slate-500">
                অর্ডার ডেলিভারি সম্পন্ন হলে সবচেয়ে বেশি বিক্রিত পণ্যের তালিকা এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-5 py-2.5 font-semibold">পণ্য</th>
                    <th className="text-right px-4 py-2.5 font-semibold">পরিমাণ</th>
                    <th className="text-right px-5 py-2.5 font-semibold">বিক্রি</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topProducts.map((p) => (
                    <tr key={p.title} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900 truncate max-w-[220px]">
                        {p.title}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">{p.qty}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatBnMoney(p.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">শীর্ষ বিক্রেতা</h2>
              <p className="text-xs text-slate-500 mt-0.5">শুধু ডেলিভার্ড অর্ডার অনুযায়ী</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('RESELLERS')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              সব বিক্রেতা
            </button>
          </div>
          {topSellers.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Store className="w-6 h-6 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                এখনো কোনো বিক্রেতার ডেলিভার্ড বিক্রি নেই
              </div>
              <p className="text-xs text-slate-500">
                শূন্য বিক্রির তালিকা দেখানো হয় না—ডেলিভারি সম্পন্ন হলেই র‍্যাংকিং দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-5 py-2.5 font-semibold">বিক্রেতা / স্টোর</th>
                    <th className="text-right px-4 py-2.5 font-semibold">অর্ডার</th>
                    <th className="text-right px-5 py-2.5 font-semibold">বিক্রি</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topSellers.map((s) => (
                    <tr key={s.uid} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900 truncate max-w-[220px]">
                        {s.name}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {s.orders}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatBnMoney(s.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
