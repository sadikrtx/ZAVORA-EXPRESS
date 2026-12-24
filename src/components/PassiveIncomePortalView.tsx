import React, { useEffect, useState, useCallback } from 'react';
import {
  Copy,
  Check,
  Users,
  TrendingUp,
  Award,
  Share2,
  AlertTriangle,
  RefreshCw,
  Gift,
  ShoppingBag,
  Layers,
  ChevronRight,
  Lock,
} from 'lucide-react';
import {
  type PassiveIncomeChartConfig,
  type PassiveIncomeTeamMemberSafe,
} from '../utils/businessRules';

interface PassiveIncomeData {
  referralCode: string | null;
  referralCodeIssuedAt: string | null;
  sharePath: string | null;
  progress: {
    isActivated: boolean;
    deliveredCount: number;
    target: number;
    remaining: number;
    percent: number;
    statusTextBn: string;
  };
  team: {
    levels: Record<1 | 2 | 3 | 4, PassiveIncomeTeamMemberSafe[]>;
    levelCounts: Record<1 | 2 | 3 | 4, number>;
    totalTeamMembers: number;
    teamDeliveredOrdersToday: number;
    teamDeliveredOrdersMonth: number;
    teamDeliveredOrdersTotal: number;
  };
  stats: {
    commissionTodayBdt: number;
    commissionMonthBdt: number;
    commissionTotalBdt: number;
    teamDeliveredOrdersToday: number;
    teamDeliveredOrdersMonth: number;
    teamDeliveredOrdersTotal: number;
    totalTeamMembers: number;
  };
  recentCommissions: Array<{
    id: number;
    orderId: number;
    orderNumber: string;
    level: number;
    orderSubtotalBdt: number;
    bandLabel: string;
    amountBdt: number;
    status: string;
    statusLabelBn: string;
    cancelReason: string | null;
    createdAt: string;
  }>;
  chart: PassiveIncomeChartConfig;
  suspendReason: string | null;
  accountStatus: string;
}

interface PassiveIncomePortalViewProps {
  apiPrefix: '/api/reseller' | '/api/seller';
  token: string | null;
  onOpenWallet?: () => void;
  onOpenOrder?: (orderId: number, orderNumber: string) => void;
}

function formatDateBn(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  });
}

export const PassiveIncomePortalView: React.FC<PassiveIncomePortalViewProps> = ({
  apiPrefix,
  token,
  onOpenWallet,
}) => {
  const [data, setData] = useState<PassiveIncomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<1 | 2 | 3 | 4>(1);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${apiPrefix}/passive-income`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error || 'প্যাসিভ ইনকাম তথ্য লোড করা যায়নি।');
      } else {
        setData(json);
      }
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const shareUrl =
    data?.sharePath && typeof window !== 'undefined'
      ? `${window.location.origin}${data.sharePath}`
      : data?.sharePath || '';

  const copyText = async (value: string, key: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored cleanly without alert
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-36 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (errorMsg && !data) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-red-600 mx-auto" />
        <p className="text-sm font-semibold text-red-700">{errorMsg}</p>
        <button
          type="button"
          onClick={() => void fetchData()}
          className="px-4 h-11 rounded-xl bg-[#111827] text-white text-xs font-bold cursor-pointer"
        >
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }

  if (!data) return null;

  const currentMembers = data.team.levels[selectedLevel] || [];
  const fbShareHref = shareUrl
    ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
    : '#';
  const waShareText = data.referralCode
    ? `Zavora Express এ পার্টনার হিসেবে যোগ দিন! আমার রেফারেল কোড: ${data.referralCode} | লিংক: ${shareUrl}`
    : '';
  const waShareHref = waShareText ? `https://wa.me/?text=${encodeURIComponent(waShareText)}` : '#';

  return (
    <div data-testid="reseller-passive-income-view" className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">প্যাসিভ ইনকাম</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            রেফারেল কোড, ৪-লেভেল টিম ও ডেলিভারি-ভিত্তিক কমিশন আয়
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onOpenWallet && (
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-3.5 h-10 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ওয়ালেটে যান
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchData()}
            className="w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
            aria-label="রিফ্রেশ"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Fraud / Suspend Notice if present */}
      {data.suspendReason && (
        <div
          data-testid="passive-suspend-notice"
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs text-red-800 space-y-0.5">
            <div className="font-bold">অ্যাডমিন সতর্কতা / সাসপেন্ড কারণ</div>
            <p>{data.suspendReason}</p>
          </div>
        </div>
      )}

      {/* Referral Code Card OR Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        {data.progress.isActivated && data.referralCode ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-[#990000] flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">আপনার রেফারেল কোড ও লিংক</div>
                  <div className="text-[11px] text-emerald-700 font-semibold">
                    সক্রিয় • স্থায়ী কোড (কখনো পরিবর্তন হবে না)
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono text-slate-500">
                ডেলিভারি সম্পন্ন: {data.progress.deliveredCount}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Code Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500">রেফারেল কোড</div>
                  <div
                    data-testid="my-referral-code"
                    className="text-lg font-bold font-mono text-[#111827] tracking-wider"
                  >
                    {data.referralCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(data.referralCode!, 'code')}
                  className="px-3 h-11 rounded-xl bg-[#111827] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'code' ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
              </div>

              {/* Link Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500">শেয়ার লিংক</div>
                  <div
                    data-testid="my-referral-link"
                    className="text-xs font-mono text-slate-800 truncate"
                  >
                    {shareUrl}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(shareUrl, 'link')}
                  className="px-3 h-11 rounded-xl bg-[#990000] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'link' ? 'কপি হয়েছে' : 'লিংক কপি'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={fbShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl bg-[#1877F2] text-white text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-95"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Facebook এ শেয়ার করুন</span>
              </a>
              <a
                href={waShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl bg-[#16A34A] text-white text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-95"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>WhatsApp এ শেয়ার করুন</span>
              </a>
            </div>
          </>
        ) : (
          <div data-testid="referral-progress-card" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {data.progress.statusTextBn}
                  </div>
                  <div className="text-xs text-slate-500">
                    সফলভাবে 10টি অর্ডার ডেলিভারি হলেই আপনার স্থায়ী রেফারেল কোড ও লিংক চালু হবে।
                  </div>
                </div>
              </div>
              <span className="text-sm font-bold font-mono text-[#111827] shrink-0">
                {data.progress.deliveredCount}/{data.progress.target}
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-[#990000] transition-all duration-300 rounded-full"
                style={{ width: `${data.progress.percent}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500">
              সম্পন্ন: <span className="font-mono font-bold text-slate-700">{data.progress.deliveredCount}</span> | বাকি:{' '}
              <span className="font-mono font-bold text-[#990000]">{data.progress.remaining}</span>টি ডেলিভারি
            </div>
          </div>
        )}
      </div>

      {/* Commission Earned & Team Delivered Orders KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>মোট কমিশন আয়</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">আজকে</div>
              <div className="text-base sm:text-lg font-bold font-mono text-emerald-700 mt-0.5">
                ৳{data.stats.commissionTodayBdt}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">এই মাসে</div>
              <div className="text-base sm:text-lg font-bold font-mono text-emerald-700 mt-0.5">
                ৳{data.stats.commissionMonthBdt}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[11px] text-emerald-800">সর্বমোট</div>
              <div
                data-testid="passive-total-commission"
                className="text-base sm:text-lg font-bold font-mono text-emerald-800 mt-0.5"
              >
                ৳{data.stats.commissionTotalBdt}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShoppingBag className="w-4 h-4 text-[#111827]" />
            <span>টিমের ডেলিভারি অর্ডার</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">আজকে</div>
              <div className="text-base sm:text-lg font-bold font-mono text-slate-900 mt-0.5">
                {data.stats.teamDeliveredOrdersToday}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">এই মাসে</div>
              <div className="text-base sm:text-lg font-bold font-mono text-slate-900 mt-0.5">
                {data.stats.teamDeliveredOrdersMonth}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-100 border border-slate-300">
              <div className="text-[11px] text-slate-700">সর্বমোট</div>
              <div className="text-base sm:text-lg font-bold font-mono text-slate-900 mt-0.5">
                {data.stats.teamDeliveredOrdersTotal}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Level Team Tree */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#990000]" />
            <h2 className="text-sm font-bold text-slate-900">
              ৪-লেভেল টিম ({data.stats.totalTeamMembers} জন)
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            নিরাপত্তার কারণে সদস্যদের মোবাইল/ইমেইল দেখানো হয় না
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {([1, 2, 3, 4] as const).map((lvl) => {
            const active = selectedLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                data-testid={`team-level-tab-${lvl}`}
                onClick={() => setSelectedLevel(lvl)}
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  লেভেল {lvl}
                </div>
                <div className="text-base font-bold font-mono">
                  {data.team.levelCounts[lvl]} জন
                </div>
              </button>
            );
          })}
        </div>

        {currentMembers.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
            লেভেল {selectedLevel} এ এখনো কোনো টিম সদস্য যুক্ত হয়নি।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentMembers.map((member) => (
              <div
                key={member.uid}
                data-testid={`team-member-card-l${member.level}`}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-bold text-slate-900 truncate">{member.shopName}</div>
                  <div className="text-[11px] text-slate-500">
                    যোগদান: <span className="font-mono">{formatDateBn(member.joinedAt)}</span> •{' '}
                    {member.role === 'seller' ? 'Seller' : 'Reseller'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-500">ডেলিভারি</div>
                  <div className="text-sm font-bold font-mono text-emerald-700">
                    {member.deliveredOrdersCount}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Commission Rate Chart (Read-only for Partners) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#111827]" />
          <h2 className="text-sm font-bold text-slate-900">কমিশন চার্ট (ডেলিভারি অর্ডার মূল্য অনুযায়ী ফ্ল্যাট ৳)</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {(data.chart?.bands || []).map((band) => (
            <div key={band.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-bold font-mono text-slate-900">{band.labelBn}</div>
              <div className="space-y-1 text-[11px] text-slate-600">
                <div className="flex justify-between"><span>L1</span><span className="font-mono font-bold text-slate-900">৳{band.level1Bdt}</span></div>
                <div className="flex justify-between"><span>L2</span><span className="font-mono font-bold text-slate-900">৳{band.level2Bdt}</span></div>
                <div className="flex justify-between"><span>L3</span><span className="font-mono font-bold text-slate-900">৳{band.level3Bdt}</span></div>
                <div className="flex justify-between"><span>L4</span><span className="font-mono font-bold text-slate-900">৳{band.level4Bdt}</span></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Last 30 Days Per-Order Commissions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">গত ৩০ দিনের কমিশন তালিকা</h2>
          </div>
          <span className="text-xs font-mono text-slate-500">{data.recentCommissions.length} টি</span>
        </div>

        {data.recentCommissions.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
            গত ৩০ দিনে কোনো প্যাসিভ ইনকাম কমিশন রেকর্ড হয়নি।
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.recentCommissions.map((comm) => {
              const isCredited = comm.status === 'CREDITED';
              return (
                <div
                  key={comm.id}
                  data-testid={`passive-comm-row-${comm.orderNumber}`}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold font-mono text-slate-900">
                        #{comm.orderNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 text-[11px] font-semibold">
                        লেভেল {comm.level}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          isCredited
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {comm.statusLabelBn}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      মূল্য স্ল্যাব: <span className="font-mono">{comm.bandLabel}</span> • তারিখ:{' '}
                      <span className="font-mono">{formatDateBn(comm.createdAt)}</span>
                    </div>
                    {comm.cancelReason && (
                      <div className="text-[11px] text-red-700 font-semibold">
                        কারণ: {comm.cancelReason}
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-1">
                    <span
                      className={`text-base font-bold font-mono ${
                        isCredited ? 'text-emerald-700' : 'text-red-600 line-through'
                      }`}
                    >
                      {isCredited ? '+' : ''}৳{comm.amountBdt}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:block" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
