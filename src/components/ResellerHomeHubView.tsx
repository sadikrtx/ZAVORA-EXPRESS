import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Store,
  ClipboardList,
  Clock,
  BarChart3,
  Wallet,
  TrendingUp,
  BookOpen,
  GraduationCap,
  MessageSquare,
  Megaphone,
  PhoneCall,
  Globe,
  ChevronLeft,
  ChevronRight,
  Printer,
  Smartphone,
  Briefcase,
} from 'lucide-react';
import {
  ResellerHomeConfigPayload,
  RESELLER_HOME_DEFAULT_CONFIG,
  sanitizeSafeHttpUrl,
  WalletSummarySnapshot,
  formatBdt,
} from '../utils/businessRules';

interface ResellerHomeHubViewProps {
  config: ResellerHomeConfigPayload | null;
  walletSummary?: WalletSummarySnapshot | null;
  onNavigateTab: (tabKey: string) => void;
}

export const ResellerHomeHubView: React.FC<ResellerHomeHubViewProps> = ({
  config,
  walletSummary,
  onNavigateTab,
}) => {
  const effective = config || RESELLER_HOME_DEFAULT_CONFIG;
  const banners =
    Array.isArray(effective.heroBanners) && effective.heroBanners.length > 0
      ? effective.heroBanners
      : RESELLER_HOME_DEFAULT_CONFIG.heroBanners;

  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const activeBanner = banners[slideIdx % banners.length];

  const socialLinks = [
    { label: 'কল সেন্টার', url: sanitizeSafeHttpUrl(effective.callCenterUrl), icon: PhoneCall, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Facebook', url: sanitizeSafeHttpUrl(effective.facebookUrl), icon: Globe, color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'YouTube', url: sanitizeSafeHttpUrl(effective.youtubeUrl), icon: Globe, color: 'bg-rose-50 text-rose-700 border-rose-200' },
    { label: 'Telegram', url: sanitizeSafeHttpUrl(effective.telegramUrl), icon: Globe, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  ];

  // Service tiles wired to real Prompt 12 & core pages (no dead tiles)
  const serviceTiles = [
    { label: 'সকল প্রোডাক্ট', tab: 'allProducts', icon: ShoppingBag, bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    { label: 'নতুন প্রোডাক্ট', tab: 'newPost', icon: Sparkles, bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    { label: 'আমার স্টোর', tab: 'myStore', icon: Store, bg: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
    { label: 'অর্ডার লিস্ট', tab: 'orders', icon: ClipboardList, bg: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'অ্যাক্টিভ অর্ডার', tab: 'activeOrders', icon: Clock, bg: 'bg-orange-50 text-orange-700 border-orange-200' },
    { label: 'সেলস ড্যাশবোর্ড', tab: 'salesDashboard', icon: BarChart3, bg: 'bg-slate-100 text-slate-800 border-slate-200' },
    { label: 'ওয়ালেট', tab: 'wallet', icon: Wallet, bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'প্যাসিভ ইনকাম', tab: 'passiveIncome', icon: TrendingUp, bg: 'bg-purple-50 text-purple-700 border-purple-200' },
    { label: 'সেলস গাইডলাইন', tab: 'guidelines', icon: BookOpen, bg: 'bg-teal-50 text-teal-700 border-teal-200' },
    { label: 'লার্নিং', tab: 'learning', icon: GraduationCap, bg: 'bg-pink-50 text-pink-700 border-pink-200' },
    { label: 'কাস্টমাইজ প্রিন্ট', tab: 'customPrint', icon: Printer, bg: 'bg-amber-50 text-amber-800 border-amber-200' },
    { label: 'মোবাইল রিচার্জ', tab: 'utilityRecharge', icon: Smartphone, bg: 'bg-sky-50 text-sky-700 border-sky-200' },
    { label: 'ফ্রিল্যান্সিং', tab: 'freelance', icon: Briefcase, bg: 'bg-violet-50 text-violet-700 border-violet-200' },
    { label: 'সাপোর্ট', tab: 'support', icon: MessageSquare, bg: 'bg-rose-50 text-rose-700 border-rose-200' },
  ];

  return (
    <div data-testid="reseller-home-hub-view" className="space-y-4 sm:space-y-5">
      {/* Hero Slider */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-r from-[#111827] via-[#1E293B] to-[#990000] text-white min-h-[168px] sm:min-h-[210px] flex items-center">
        {activeBanner?.imageUrl && (
          <img
            src={activeBanner.imageUrl}
            alt={activeBanner.title}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="relative z-10 p-5 sm:p-8 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold">
            Zavora Express
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold leading-tight">
            {activeBanner?.title || 'Zavora Express রিসেলার হাবে স্বাগতম'}
          </h1>
          {activeBanner?.subtitle && (
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {activeBanner.subtitle}
            </p>
          )}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigateTab('allProducts')}
              className="px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold cursor-pointer"
            >
              সকল প্রোডাক্ট দেখুন
            </button>
          </div>
        </div>

        {banners.length > 1 && (
          <>
            <button
              type="button"
              aria-label="আগের স্লাইড"
              onClick={() => setSlideIdx((p) => (p - 1 + banners.length) % banners.length)}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="পরের স্লাইড"
              onClick={() => setSlideIdx((p) => (p + 1) % banners.length)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
              {banners.map((b, i) => (
                <button
                  key={b.id || i}
                  type="button"
                  aria-label={`স্লাইড ${i + 1}`}
                  onClick={() => setSlideIdx(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === slideIdx % banners.length ? 'w-6 bg-white' : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Admin Notice Bar */}
      {effective.noticeText && (
        <div
          data-testid="reseller-home-notice-bar"
          className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-amber-900"
        >
          <Megaphone className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{effective.noticeText}</span>
        </div>
      )}

      {/* Call Center & Social Links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {socialLinks.map((lnk) => {
          const Icon = lnk.icon;
          if (lnk.url) {
            return (
              <a
                key={lnk.label}
                href={lnk.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition hover:opacity-90 ${lnk.color}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {lnk.label}
              </a>
            );
          }
          return (
            <button
              key={lnk.label}
              type="button"
              onClick={() => onNavigateTab('support')}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition hover:opacity-90 ${lnk.color}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {lnk.label}
            </button>
          );
        })}
      </div>

      {/* 5 Ledger-Derived Wallet Summary Metrics (Exact Sync With Wallet Home & Admin) */}
      {walletSummary && (
        <div
          data-testid="home-wallet-summary-card"
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#990000]" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900">ওয়ালেট সারসংক্ষেপ</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('wallet')}
              className="px-3 py-1.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-bold cursor-pointer"
            >
              ওয়ালেট ও উত্তোলন →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">বর্তমান ব্যালেন্স</div>
              <div className="text-sm sm:text-base font-extrabold font-mono text-slate-900 mt-0.5">
                {formatBdt(walletSummary.currentBalanceBdt, 'bn')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[11px] text-emerald-800 font-semibold">উত্তোলনযোগ্য ব্যালেন্স</div>
              <div className="text-sm sm:text-base font-extrabold font-mono text-emerald-700 mt-0.5">
                {formatBdt(walletSummary.withdrawableBalanceBdt, 'bn')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-[11px] text-amber-800 font-semibold">অপেক্ষমাণ লাভ</div>
              <div className="text-sm sm:text-base font-extrabold font-mono text-amber-700 mt-0.5">
                {formatBdt(walletSummary.pendingProfitBdt, 'bn')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">মোট লাভ</div>
              <div className="text-sm sm:text-base font-extrabold font-mono text-indigo-700 mt-0.5">
                {formatBdt(walletSummary.totalProfitBdt, 'bn')}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">মোট উত্তোলন</div>
              <div className="text-sm sm:text-base font-extrabold font-mono text-slate-900 mt-0.5">
                {formatBdt(walletSummary.totalWithdrawnBdt, 'bn')}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exact 11 Service Tiles (No demo numbers, no search/top-selling tiles) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">সার্ভিস মেনু</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {serviceTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                data-testid={`reseller-home-tile-${tile.label}`}
                onClick={() => onNavigateTab(tile.tab)}
                className="p-3 sm:p-4 rounded-2xl border border-slate-200 hover:border-[#990000]/40 bg-slate-50/60 hover:bg-white transition flex flex-col items-center justify-center text-center gap-2 cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center ${tile.bg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 leading-tight">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Campaign Banner Area */}
      {(effective.campaignBannerTitle || effective.campaignBannerImageUrl) && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col sm:flex-row items-center gap-4 p-4 sm:p-5">
          {effective.campaignBannerImageUrl && (
            <img
              src={effective.campaignBannerImageUrl}
              alt={effective.campaignBannerTitle || 'Campaign'}
              className="w-full sm:w-44 h-28 object-cover rounded-xl shrink-0"
            />
          )}
          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="text-xs font-bold text-[#990000]">ক্যাম্পেইন</div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              {effective.campaignBannerTitle}
            </h3>
            {effective.campaignBannerSubtitle && (
              <p className="text-xs text-slate-600">{effective.campaignBannerSubtitle}</p>
            )}
          </div>
          {effective.campaignBannerLinkUrl ? (
            <a
              href={sanitizeSafeHttpUrl(effective.campaignBannerLinkUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-bold shrink-0"
            >
              বিস্তারিত দেখুন
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateTab('allProducts')}
              className="px-4 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              প্রোডাক্ট দেখুন
            </button>
          )}
        </div>
      )}
    </div>
  );
};
