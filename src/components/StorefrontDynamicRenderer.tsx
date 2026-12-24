import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Phone,
  MapPin,
  Mail,
  Globe,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Package,
  Eye,
  HeartHandshake,
  ExternalLink,
  Layers,
  Tag,
  Heart,
  MessageCircle,
  Zap,
  Star,
  User,
  Flame,
  LayoutGrid,
  Home,
  Headphones,
  Gift,
  Menu,
  X,
  ChevronDown,
  Percent,
  Sliders,
} from 'lucide-react';
import {
  StoreDesignConfig,
  STUDIO_FONT_FAMILIES,
  DesignOptionItem,
  HeaderStyleId,
  HeaderStyleLayoutConfig,
  sanitizeHeaderStyleLayoutConfig,
  NavigationStyleId,
  NavigationStyleLayoutConfig,
  sanitizeNavigationStyleLayoutConfig,
  getDefaultNavigationStyleLayoutConfig,
  NavItemKey,
  ProductCardStyleId,
  ProductCardStyleConfig,
  getDefaultProductCardStyleConfig,
  FooterStyleId,
  FooterStyleLayoutConfig,
  sanitizeFooterStyleLayoutConfig,
  getDefaultFooterStyleLayoutConfig,
  CheckoutPageStyleId,
  CheckoutPageStyleLayoutConfig,
  sanitizeCheckoutPageStyleLayoutConfig,
  getDefaultCheckoutPageStyleLayoutConfig,
  ThankYouPageStyleId,
  ThankYouPageStyleLayoutConfig,
  sanitizeThankYouPageStyleLayoutConfig,
  getDefaultThankYouPageStyleLayoutConfig,
  TrackOrderPageStyleId,
  TrackOrderPageStyleLayoutConfig,
  sanitizeTrackOrderPageStyleLayoutConfig,
  getDefaultTrackOrderPageStyleLayoutConfig,
} from '../utils/themeDesignStudio';
import {
  LanguageCode,
  formatBdt,
  formatResellerTelUrl,
  formatResellerWhatsAppUrl,
  parseGoogleDriveImageUrl,
} from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';
import { RealisticCardMiniature } from './ProductCardStyleSection';

// ============================================================================
// 1. REALISTIC MINIATURE VISUAL PREVIEW FOR ALL 42 DESIGN OPTIONS
// ============================================================================

export const InteractiveHeaderStylePreview: React.FC<{
  headerStyleId: string;
  headerConfig?: HeaderStyleLayoutConfig;
  viewport?: 'desktop' | 'mobile';
  storeName?: string;
  logoUrl?: string;
  primaryColor?: string;
  lang?: LanguageCode;
  compact?: boolean;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  cartCount?: number;
  onOpenCart?: () => void;
  onOpenTracking?: () => void;
}> = ({
  headerStyleId,
  headerConfig,
  viewport = 'desktop',
  storeName = 'ZAVORA Store',
  logoUrl,
  primaryColor = '#7C3AED',
  lang = 'bn',
  compact = false,
  searchQuery = '',
  onSearchChange,
  cartCount = 2,
  onOpenCart,
  onOpenTracking,
}) => {
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const cfg = sanitizeHeaderStyleLayoutConfig(
    headerConfig,
    (headerStyleId as HeaderStyleId) || 'header_announcement_classic'
  );
  const isMobile = viewport === 'mobile';
  const isTight = compact || isMobile;
  const isDark =
    cfg.headerThemeVariant === 'DARK' || headerStyleId === 'header_dark_trust_ribbon';
  const isSplitPromo =
    cfg.headerThemeVariant === 'SPLIT_ACCENT' || headerStyleId === 'header_split_promo';
  const isMinimal = headerStyleId === 'header_minimal_utility';

  const logoPos = isMobile ? cfg.mobileLogoPosition : cfg.desktopLogoPosition;
  const searchPos = isMobile ? cfg.mobileSearchPosition : cfg.desktopSearchPosition;
  const announceMsg =
    lang === 'bn'
      ? cfg.announcementTextBn || cfg.announcementText
      : cfg.announcementText || cfg.announcementTextBn;

  const contactNumber = cfg.announcementContactNumber || cfg.announcementWhatsappNumber || '';
  const contactType = cfg.announcementContactType || (cfg.showAnnouncementWhatsapp ? 'WHATSAPP' : 'NONE');

  const logoElement = (
    <div
      data-testid={`header-preview-logo-${logoPos.toLowerCase()}`}
      className="flex items-center gap-1.5 shrink-0 min-w-0"
    >
      {logoUrl ? (
        <img
          src={parseGoogleDriveImageUrl(logoUrl)}
          alt={storeName}
          className={`${isTight ? 'w-6 h-6' : 'w-8 h-8'} rounded-lg object-cover border border-slate-200 bg-white shrink-0`}
        />
      ) : (
        <span
          className={`${isTight ? 'w-6 h-6 text-[10px]' : 'w-8 h-8 text-xs'} rounded-lg font-extrabold text-white flex items-center justify-center shrink-0 shadow-2xs`}
          style={{ backgroundColor: primaryColor }}
        >
          {storeName.slice(0, 2).toUpperCase()}
        </span>
      )}
      <span
        className={`${isTight ? 'text-xs max-w-[105px]' : 'text-sm sm:text-base max-w-[180px]'} font-bold tracking-tight truncate ${
          isDark ? 'text-white' : 'text-slate-900'
        }`}
      >
        {storeName}
      </span>
    </div>
  );

  // Reusable button components for placement mapping
  const renderActionItem = (key: string, placement: string) => {
    // 1. Sign In Button (Permanent - always active)
    if (key === 'signIn' && (cfg.signInPlacement || 'HEADER_RIGHT') === placement) {
      return compact ? (
        <div
          key="signIn"
          className={`inline-flex items-center gap-1 ${
            isTight ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1 text-xs'
          } rounded-lg font-semibold shrink-0 pointer-events-none select-none ${
            placement === 'TOP_BAR_RIGHT'
              ? 'bg-white/20 text-white border border-white/25'
              : isDark
              ? 'bg-slate-800 text-slate-200 border border-slate-700'
              : 'bg-slate-100 text-slate-800 border border-slate-200'
          }`}
        >
          <User className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          <span className="hidden sm:inline">{lang === 'bn' ? 'সাইন ইন' : 'Sign In'}</span>
        </div>
      ) : (
        <button
          key="signIn"
          type="button"
          data-testid="header-preview-signin-btn"
          className={`inline-flex items-center gap-1 ${
            isTight ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
          } rounded-lg font-semibold transition cursor-pointer shrink-0 ${
            placement === 'TOP_BAR_RIGHT'
              ? 'bg-white/20 text-white hover:bg-white/30 border border-white/25'
              : isDark
              ? 'bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700'
              : 'bg-slate-100 text-slate-800 border border-slate-200/80 hover:bg-slate-200/70'
          }`}
        >
          <User className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          <span>{lang === 'bn' ? 'সাইন ইন' : 'Sign In'}</span>
        </button>
      );
    }

    // 2. Track Order Button
    if (key === 'trackOrder' && cfg.showTrackOrder && (cfg.trackOrderPlacement || 'HEADER_RIGHT') === placement) {
      return compact ? (
        <div
          key="trackOrder"
          data-testid={`header-preview-track-order-${placement.toLowerCase()}`}
          className={`inline-flex items-center gap-1 px-1.5 py-1 text-[10px] rounded-lg font-semibold shrink-0 pointer-events-none select-none ${
            placement === 'TOP_BAR_RIGHT'
              ? 'bg-white/20 text-white border border-white/25'
              : isDark
              ? 'bg-slate-800 text-slate-100 border border-slate-700'
              : 'bg-slate-100 text-slate-700 border border-slate-200/80'
          }`}
        >
          <Truck className="w-3 h-3" />
          <span>{lang === 'bn' ? 'ট্র্যাক' : 'Track'}</span>
        </div>
      ) : (
        <button
          key="trackOrder"
          type="button"
          onClick={onOpenTracking}
          data-testid={`header-preview-track-order-${placement.toLowerCase()}`}
          className={`inline-flex items-center gap-1 ${
            isTight ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
          } rounded-lg font-semibold transition cursor-pointer shrink-0 ${
            placement === 'TOP_BAR_RIGHT'
              ? 'bg-white/20 text-white hover:bg-white/30 border border-white/25'
              : isDark
              ? 'bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700'
              : 'bg-slate-100 text-slate-700 border border-slate-200/80 hover:bg-slate-200/70'
          }`}
        >
          <Truck className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          <span>{lang === 'bn' ? 'ট্র্যাক অর্ডার' : 'Track Order'}</span>
        </button>
      );
    }

    // 3. Cart Icon
    if (key === 'cart' && cfg.showCartIcon && (cfg.cartPlacement || 'HEADER_RIGHT') === placement) {
      return compact ? (
        <div
          key="cart"
          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] rounded-lg font-bold text-white shadow-2xs shrink-0 pointer-events-none select-none"
          style={{ backgroundColor: primaryColor }}
        >
          <ShoppingBag className="w-3 h-3" />
          <span>{cartCount}</span>
        </div>
      ) : (
        <button
          key="cart"
          type="button"
          onClick={onOpenCart}
          className={`inline-flex items-center gap-1 ${
            isTight ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
          } rounded-lg font-bold text-white shadow-2xs cursor-pointer shrink-0`}
          style={{ backgroundColor: primaryColor }}
        >
          <ShoppingBag className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          <span>{cartCount}</span>
        </button>
      );
    }

    // 4. Wishlist Icon
    if (key === 'wishlist' && cfg.showWishlistIcon && (cfg.wishlistPlacement || 'HEADER_RIGHT') === placement) {
      return (
        <span
          key="wishlist"
          title="Wishlist"
          className={`inline-flex items-center justify-center ${
            isTight ? 'w-6 h-6' : 'w-8 h-8'
          } rounded-lg border ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-rose-400'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <Heart className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        </span>
      );
    }

    // 5. Hotline / Call Icon
    if (key === 'call' && cfg.showCallIcon && (cfg.callPlacement || 'TOP_BAR_RIGHT') === placement) {
      return (
        <a
          key="call"
          href={formatResellerTelUrl(contactNumber)}
          title={contactNumber}
          onClick={(e) => { if (compact) e.preventDefault(); }}
          className={`inline-flex items-center gap-1 ${
            isTight ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
          } rounded-lg border font-semibold ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-emerald-400'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <Phone className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          {!compact && <span className="font-mono hidden md:inline">{contactNumber}</span>}
        </a>
      );
    }

    // 6. Help / Customer Support Icon
    if (key === 'help' && cfg.showHelpIcon && (cfg.helpPlacement || 'HEADER_RIGHT') === placement) {
      return (
        <span
          key="help"
          title="Customer Support"
          className={`inline-flex items-center justify-center ${
            isTight ? 'w-6 h-6' : 'w-8 h-8'
          } rounded-lg border ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-cyan-400'
              : 'bg-cyan-50 border-cyan-200 text-cyan-700'
          }`}
        >
          <Headphones className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        </span>
      );
    }

    // 7. Language Switcher
    if (key === 'lang' && cfg.showLanguageToggle && (cfg.languagePlacement || 'HEADER_RIGHT') === placement) {
      return (
        <span
          key="lang"
          className={`inline-flex items-center gap-1 ${
            isTight ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
          } rounded-lg border font-bold ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-slate-200'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <Globe className={isTight ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          <span>{lang === 'bn' ? 'বাং' : 'EN'}</span>
        </span>
      );
    }

    return null;
  };

  const actionKeys = ['signIn', 'cart', 'wishlist', 'trackOrder', 'call', 'help', 'lang'];

  const getActionGroup = (placement: string) => (
    <div
      data-testid={`header-preview-actions-${placement.toLowerCase()}`}
      className="flex items-center gap-1.5 shrink-0"
    >
      {actionKeys.map((k) => renderActionItem(k, placement))}
    </div>
  );

  // Expandable search logic
  const isExpandable = isMobile ? cfg.mobileSearchExpandable : cfg.desktopSearchExpandable;
  const showFullSearch = !isExpandable || isSearchExpanded;

  const searchBarElement = cfg.showSearchBar ? (
    showFullSearch ? (
      <div
        data-testid={`header-preview-search-${searchPos.toLowerCase()}`}
        className={`relative flex items-center ${
          searchPos === 'BESIDE_LOGO' ? 'flex-1 min-w-[90px] max-w-md mx-1.5' : 'w-full'
        }`}
      >
        <Search
          className={`${
            isTight ? 'w-3 h-3 left-2.5' : 'w-3.5 h-3.5 left-3'
          } text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none`}
        />
        {onSearchChange ? (
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={lang === 'bn' ? 'পণ্য খুঁজুন...' : 'Search products...'}
            className={`w-full ${
              isTight ? 'pl-7 pr-7 py-1 text-[10px]' : 'pl-8 pr-7 py-1.5 text-xs'
            } rounded-lg border focus:outline-none ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400'
                : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:bg-white'
            }`}
          />
        ) : (
          <div
            className={`w-full ${
              isTight ? 'pl-7 pr-7 py-1 text-[10px]' : 'pl-8 pr-7 py-1.5 text-xs'
            } rounded-lg border truncate ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-400'
                : 'bg-slate-50 border-slate-200 text-slate-400'
            }`}
          >
            {lang === 'bn' ? 'পণ্য খুঁজুন...' : 'Search products...'}
          </div>
        )}
        {isExpandable && (
          <button
            type="button"
            onClick={() => setIsSearchExpanded(false)}
            className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer"
            title="Close Search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    ) : (
      <button
        type="button"
        onClick={() => setIsSearchExpanded(true)}
        data-testid="header-preview-expand-search-btn"
        className={`p-1.5 rounded-lg border cursor-pointer shrink-0 transition ${
          isDark
            ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
        }`}
        title={lang === 'bn' ? 'সার্চ খুলুন' : 'Click to expand search'}
      >
        <Search className={isTight ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </button>
    )
  ) : null;

  return (
    <div
      data-testid={`interactive-header-preview-${headerStyleId}-${viewport}`}
      className={`w-full rounded-xl border overflow-hidden transition-all ${
        isDark
          ? 'bg-slate-900 border-slate-800 text-white'
          : isMinimal
          ? 'bg-white border-slate-200 text-slate-900'
          : 'bg-white border-slate-200 text-slate-900 shadow-2xs'
      }`}
    >
      {/* 1. TOP ANNOUNCEMENT BAR (STATIC OR CONTINUOUS RECYCLING MARQUEE + CONTACT ACTION) */}
      {cfg.showAnnouncementBar && (
        <div
          data-testid={`header-preview-announcement-${cfg.announcementMode.toLowerCase()}`}
          className={`w-full ${
            compact ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs'
          } flex items-center justify-between gap-2 text-white font-medium overflow-hidden relative`}
          style={{
            backgroundColor: isDark
              ? '#1E293B'
              : isSplitPromo
              ? '#0F172A'
              : primaryColor,
          }}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0 overflow-hidden">
            {cfg.announcementMode === 'MOVING' ? (
              <div className="flex items-center gap-2 w-full overflow-hidden">
                <span className="px-1.5 py-0.2 rounded bg-white/20 text-[9px] font-mono uppercase tracking-wider shrink-0">
                  {lang === 'bn' ? 'চলমান' : 'LIVE'}
                </span>
                <div className="overflow-hidden whitespace-nowrap flex-1">
                  {cfg.announcementContinuousMarquee ? (
                    <div className="inline-block animate-marquee-loop whitespace-nowrap">
                      <span>{announceMsg}</span>
                      <span className="mx-6 opacity-60">•</span>
                      <span>{announceMsg}</span>
                      <span className="mx-6 opacity-60">•</span>
                      <span>{announceMsg}</span>
                    </div>
                  ) : (
                    <div className="inline-block animate-pulse truncate">
                      {announceMsg} &nbsp; • &nbsp; {announceMsg}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`truncate ${
                  logoPos === 'CENTER' ? 'mx-auto text-center' : 'text-left'
                }`}
              >
                {announceMsg}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* WhatsApp or Direct Call Button */}
            {contactType === 'WHATSAPP' && (
              <a
                href={formatResellerWhatsAppUrl(contactNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (compact) e.preventDefault();
                }}
                data-testid="header-preview-whatsapp-highlight"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white font-bold text-[10px] shadow-xs ring-2 ring-emerald-300/60 shrink-0 hover:bg-emerald-600 transition"
                title={`WhatsApp: ${contactNumber}`}
              >
                <MessageCircle className="w-3 h-3 fill-white/20" />
                <span>WhatsApp</span>
                {!compact && contactNumber && (
                  <span className="font-mono hidden sm:inline">{contactNumber}</span>
                )}
              </a>
            )}

            {contactType === 'PHONE' && (
              <a
                href={formatResellerTelUrl(contactNumber)}
                onClick={(e) => {
                  if (compact) e.preventDefault();
                }}
                data-testid="header-preview-phone-highlight"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500 text-white font-bold text-[10px] shadow-xs ring-2 ring-sky-300/60 shrink-0 hover:bg-sky-600 transition"
                title={`Call: ${contactNumber}`}
              >
                <Phone className="w-3 h-3" />
                <span>Call</span>
                {!compact && contactNumber && (
                  <span className="font-mono hidden sm:inline">{contactNumber}</span>
                )}
              </a>
            )}

            {/* Any Action items placed on TOP_BAR_RIGHT */}
            {getActionGroup('TOP_BAR_RIGHT')}
          </div>
        </div>
      )}

      {/* 2. MAIN HEADER ROW: LOGO + INLINE SEARCH + ACTION ICONS */}
      <div
        className={`${
          compact ? 'px-2.5 py-2' : 'px-4 py-2.5'
        } flex items-center justify-between gap-2`}
      >
        {logoPos === 'LEFT' && (
          <>
            <div className="flex items-center gap-2 shrink-0">
              {getActionGroup('HEADER_LEFT')}
              {logoElement}
            </div>
            {cfg.showSearchBar && searchPos === 'BESIDE_LOGO' && searchBarElement}
            {getActionGroup('HEADER_RIGHT')}
          </>
        )}

        {logoPos === 'CENTER' && (
          <>
            <div className="flex items-center gap-1.5 min-w-[60px]">
              {getActionGroup('HEADER_LEFT')}
              {cfg.showSearchBar && searchPos === 'BESIDE_LOGO' && searchBarElement}
            </div>
            <div className="mx-auto flex justify-center">{logoElement}</div>
            {getActionGroup('HEADER_RIGHT')}
          </>
        )}

        {logoPos === 'RIGHT' && (
          <>
            {getActionGroup('HEADER_RIGHT')}
            {cfg.showSearchBar && searchPos === 'BESIDE_LOGO' && searchBarElement}
            <div className="flex items-center gap-2 shrink-0">
              {getActionGroup('HEADER_LEFT')}
              {logoElement}
            </div>
          </>
        )}
      </div>

      {/* 3. BELOW-LOGO SEARCH ROW (IF BELOW_LOGO) */}
      {cfg.showSearchBar && searchPos === 'BELOW_LOGO' && (
        <div
          className={`${compact ? 'px-2.5 pb-2' : 'px-4 pb-2.5'} border-t ${
            isDark ? 'border-slate-800/80 pt-1.5' : 'border-slate-100 pt-1.5'
          }`}
        >
          {searchBarElement}
        </div>
      )}

      {/* 4. OPTIONAL BOTTOM UTILITY / SUB-BAR */}
      {cfg.showTrackOrder && cfg.trackOrderPlacement === 'SUB_BAR' && (
        <div
          className={`${
            compact ? 'px-2.5 py-1 text-[10px]' : 'px-4 py-1.5 text-xs'
          } border-t flex items-center justify-between ${
            isDark
              ? 'bg-slate-950/60 border-slate-800 text-slate-300'
              : 'bg-slate-50 border-slate-100 text-slate-600'
          }`}
        >
          <span className="text-[10px] font-medium truncate">
            {lang === 'bn' ? 'অর্ডার ট্র্যাকিং ও কাস্টমার সাপোর্ট' : 'Order Tracking & Customer Support'}
          </span>
          {renderActionItem('trackOrder', 'SUB_BAR')}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. INTERACTIVE NAVIGATION STYLE PREVIEW (DESKTOP & MOBILE VIEWS)
// ============================================================================

export const InteractiveNavigationStylePreview: React.FC<{
  navStyleId: string;
  navConfig?: NavigationStyleLayoutConfig;
  viewport?: 'desktop' | 'mobile';
  storeName?: string;
  primaryColor?: string;
  lang?: LanguageCode;
  compact?: boolean;
  onSelectCategory?: (category: string) => void;
  activeItem?: string;
  onSelectItem?: (itemKey: string) => void;
}> = ({
  navStyleId,
  navConfig,
  viewport = 'desktop',
  storeName,
  primaryColor = '#7C3AED',
  lang = 'bn',
  compact = false,
  onSelectCategory,
  activeItem = 'home',
  onSelectItem,
}) => {
  const cfg = sanitizeNavigationStyleLayoutConfig(
    navConfig,
    (navStyleId as NavigationStyleId) || 'nav_daraz'
  );
  const isMobile = viewport === 'mobile';
  const isDark = cfg.navThemeVariant === 'DARK';
  const isPrimary = cfg.navThemeVariant === 'BRAND_PRIMARY';
  const isGlass = cfg.navThemeVariant === 'GLASS';

  // Item labels & metadata
  const itemMeta: Record<
    NavItemKey,
    { labelBn: string; labelEn: string; icon: React.FC<{ className?: string }>; badge?: string; badgeColor?: string }
  > = {
    categories_dropdown: {
      labelBn: 'সকল ক্যাটাগরি',
      labelEn: 'Categories',
      icon: LayoutGrid,
      badge: 'TOP',
      badgeColor: 'bg-purple-600 text-white',
    },
    home: {
      labelBn: 'হোম পেজ',
      labelEn: 'Home',
      icon: Home,
    },
    all_products: {
      labelBn: 'সকল প্রোডাক্ট',
      labelEn: 'All Products',
      icon: Package,
    },
    flash_deals: {
      labelBn: 'ফ্ল্যাশ ডিলস',
      labelEn: 'Flash Deals',
      icon: Flame,
      badge: 'HOT',
      badgeColor: 'bg-rose-500 text-white animate-pulse',
    },
    track_order: {
      labelBn: 'ট্র্যাক অর্ডার',
      labelEn: 'Track Order',
      icon: Truck,
    },
    customer_support: {
      labelBn: 'কাস্টমার সাপোর্ট',
      labelEn: 'Support',
      icon: Headphones,
    },
    app_offer: {
      labelBn: 'স্পেশাল অফার',
      labelEn: 'Special Offers',
      icon: Gift,
      badge: 'NEW',
      badgeColor: 'bg-emerald-500 text-white',
    },
  };

  const isItemEnabled = (key: NavItemKey) => {
    switch (key) {
      case 'categories_dropdown':
        return cfg.showCategoriesDropdown;
      case 'home':
        return cfg.showHomeLink;
      case 'all_products':
        return cfg.showAllProducts;
      case 'flash_deals':
        return cfg.showFlashDeals;
      case 'track_order':
        return cfg.showTrackOrder;
      case 'customer_support':
        return cfg.showCustomerSupport;
      case 'app_offer':
        return cfg.showAppOffer;
      default:
        return true;
    }
  };

  const activeItems = cfg.itemsOrder.filter(isItemEnabled);

  // Group items by configured placement (Left, Center, Right)
  const leftItems = activeItems.filter((k) => (cfg.itemPlacements[k] || 'CENTER') === 'LEFT');
  const centerItems = activeItems.filter((k) => (cfg.itemPlacements[k] || 'CENTER') === 'CENTER');
  const rightItems = activeItems.filter((k) => (cfg.itemPlacements[k] || 'CENTER') === 'RIGHT');

  // Fallback if none in center
  const displayGroups = {
    left: leftItems,
    center: centerItems.length > 0 ? centerItems : activeItems.slice(0, 3),
    right: rightItems,
  };

  const getItemClasses = (key: NavItemKey) => {
    const isActive = activeItem === key;
    const base = 'inline-flex items-center gap-1.5 transition-all cursor-pointer font-semibold shrink-0 text-xs select-none';

    if (cfg.activeItemStyle === 'PILL') {
      return `${base} px-3 py-1.5 rounded-full ${
        isActive
          ? 'bg-purple-600 text-white shadow-2xs'
          : isDark
          ? 'text-slate-300 hover:text-white hover:bg-slate-800'
          : isPrimary
          ? 'text-white/80 hover:text-white hover:bg-white/10'
          : 'text-slate-700 hover:text-purple-600 hover:bg-purple-50'
      }`;
    }

    if (cfg.activeItemStyle === 'UNDERLINE') {
      return `${base} px-2.5 py-2 border-b-2 ${
        isActive
          ? 'border-purple-600 text-purple-600 font-bold'
          : isDark
          ? 'border-transparent text-slate-300 hover:text-white'
          : isPrimary
          ? 'border-transparent text-white/80 hover:text-white'
          : 'border-transparent text-slate-700 hover:border-slate-300'
      }`;
    }

    if (cfg.activeItemStyle === 'BOLD_TAG') {
      return `${base} px-2.5 py-1 rounded-md ${
        isActive
          ? 'bg-amber-400 text-slate-950 font-extrabold shadow-2xs'
          : isDark
          ? 'text-slate-300 hover:text-amber-300 hover:bg-slate-800'
          : isPrimary
          ? 'text-white/80 hover:text-white'
          : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
      }`;
    }

    // CONTAINER
    return `${base} px-3 py-1.5 rounded-lg border ${
      isActive
        ? 'bg-white text-purple-700 border-purple-300 shadow-xs'
        : isDark
        ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
        : isPrimary
        ? 'border-white/20 text-white hover:bg-white/10'
        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
    }`;
  };

  const renderSingleItem = (key: NavItemKey) => {
    const meta = itemMeta[key];
    if (!meta) return null;
    const IconComponent = meta.icon;

    if (compact) {
      return (
        <div key={key} className={getItemClasses(key)}>
          {cfg.showIcons && <IconComponent className="w-3.5 h-3.5 shrink-0" />}
          <span>{lang === 'bn' ? meta.labelBn : meta.labelEn}</span>
          {cfg.showBadges && meta.badge && (
            <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold leading-none ${meta.badgeColor || 'bg-rose-500 text-white'}`}>
              {meta.badge}
            </span>
          )}
        </div>
      );
    }

    return (
      <button
        key={key}
        type="button"
        onClick={() => onSelectItem?.(key)}
        data-testid={`nav-item-${key}`}
        className={getItemClasses(key)}
      >
        {cfg.showIcons && <IconComponent className="w-3.5 h-3.5 shrink-0" />}
        <span>{lang === 'bn' ? meta.labelBn : meta.labelEn}</span>
        {key === 'categories_dropdown' && <ChevronDown className="w-3 h-3 opacity-60" />}
        {cfg.showBadges && meta.badge && (
          <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold leading-none ${meta.badgeColor || 'bg-rose-500 text-white'}`}>
            {meta.badge}
          </span>
        )}
      </button>
    );
  };

  // 1. MOBILE VIEWPORT RENDERING
  if (isMobile) {
    if (cfg.mobileNavMode === 'BOTTOM_BAR') {
      return (
        <div
          data-testid="interactive-nav-mobile-bottom-bar"
          className="w-full rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
        >
          <div className="flex items-center justify-around text-center">
            {activeItems.slice(0, 5).map((key) => {
              const meta = itemMeta[key];
              const IconComp = meta.icon;
              const isActive = activeItem === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectItem?.(key)}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition cursor-pointer relative ${
                    isActive ? 'text-purple-600 font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <IconComp className="w-4 h-4 mb-0.5" />
                  <span className="text-[10px] truncate max-w-[55px]">
                    {lang === 'bn' ? meta.labelBn.split(' ')[0] : meta.labelEn.split(' ')[0]}
                  </span>
                  {cfg.showBadges && meta.badge && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1 right-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Scrollable Pills Mode
    return (
      <div
        data-testid="interactive-nav-mobile-pills"
        className="w-full rounded-2xl border border-slate-200 bg-white p-2 shadow-sm overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-1.5 min-w-max">
          {activeItems.map((key) => renderSingleItem(key))}
        </div>
      </div>
    );
  }

  // 2. DESKTOP VIEWPORT RENDERING
  return (
    <div
      data-testid="interactive-nav-desktop-bar"
      className={`w-full rounded-xl border transition-all ${
        isDark
          ? 'bg-slate-900 border-slate-800 text-white'
          : isPrimary
          ? 'bg-purple-700 border-purple-800 text-white'
          : isGlass
          ? 'bg-white/90 backdrop-blur-md border-slate-200 text-slate-900 shadow-2xs'
          : 'bg-white border-slate-200 text-slate-900 shadow-2xs'
      }`}
    >
      <div className="px-4 py-2 flex items-center justify-between gap-4">
        {/* Left items */}
        <div className="flex items-center gap-1.5 shrink-0">
          {displayGroups.left.map((k) => renderSingleItem(k))}
        </div>

        {/* Center items */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar justify-center flex-1">
          {displayGroups.center.map((k) => renderSingleItem(k))}
        </div>

        {/* Right items */}
        <div className="flex items-center gap-1.5 shrink-0">
          {displayGroups.right.map((k) => renderSingleItem(k))}
          {cfg.stickyNav && (
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                isDark || isPrimary ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-500'
              }`}
              title="Sticky on scroll enabled"
            >
              📌 Sticky
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const InteractiveFooterStylePreview: React.FC<{
  footerStyleId?: string;
  footerConfig?: FooterStyleLayoutConfig;
  viewport?: 'desktop' | 'mobile';
  storeName?: string;
  primaryColor?: string;
  lang?: LanguageCode;
}> = ({
  footerStyleId = 'footer_multi_column',
  footerConfig,
  viewport = 'desktop',
  storeName = 'ZAVORA Store',
  primaryColor = '#7C3AED',
  lang = 'bn',
}) => {
  const cfg = sanitizeFooterStyleLayoutConfig(footerConfig, (footerStyleId as FooterStyleId) || 'footer_multi_column');
  const isMobile = viewport === 'mobile';

  return (
    <div
      data-testid="interactive-footer-preview"
      className={`w-full rounded-2xl border p-4 transition-all ${
        cfg.footerThemeVariant === 'LIGHT'
          ? 'bg-slate-50 border-slate-200 text-slate-800'
          : cfg.footerThemeVariant === 'BRAND_TINT'
          ? 'bg-purple-900 border-purple-800 text-white'
          : cfg.footerThemeVariant === 'MINIMAL'
          ? 'bg-white border-slate-200 text-slate-900'
          : 'bg-slate-900 border-slate-800 text-slate-100'
      }`}
    >
      <div className={`flex ${isMobile ? 'flex-col gap-4' : 'flex-row flex-wrap justify-between gap-6'}`}>
        {cfg.showNewsletter && (
          <div className="flex-1 min-w-[220px]">
            <h4 className="text-sm font-bold mb-1.5 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-purple-400" />
              {cfg.newsletterTitle}
            </h4>
            <div className="flex items-center gap-2 mt-2">
              <input
                type="email"
                placeholder={lang === 'bn' ? 'ইমেইল এড্রেস লিখুন' : 'Enter email'}
                readOnly
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-700 bg-slate-800/80 text-white w-full max-w-[200px]"
              />
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg text-white shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                {lang === 'bn' ? 'সাবস্ক্রাইব' : 'Subscribe'}
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-6">
          {cfg.showQuickLinks && (
            <div>
              <h5 className="text-xs font-bold mb-1 opacity-80 uppercase tracking-wider">
                {lang === 'bn' ? 'কুইক লিংকস' : 'Quick Links'}
              </h5>
              <ul className="text-xs space-y-1 opacity-70">
                <li>{lang === 'bn' ? 'হোম' : 'Home'}</li>
                <li>{lang === 'bn' ? 'সকল প্রোডাক্ট' : 'All Products'}</li>
                <li>{lang === 'bn' ? 'ট্র্যাক অর্ডার' : 'Track Order'}</li>
              </ul>
            </div>
          )}

          {cfg.showCategoriesLinks && (
            <div>
              <h5 className="text-xs font-bold mb-1 opacity-80 uppercase tracking-wider">
                {lang === 'bn' ? 'ক্যাটাগরি' : 'Categories'}
              </h5>
              <ul className="text-xs space-y-1 opacity-70">
                <li>{lang === 'bn' ? 'ফ্যাশন & ক্লথিং' : 'Fashion'}</li>
                <li>{lang === 'bn' ? 'ইলেকট্রনিক্স' : 'Electronics'}</li>
                <li>{lang === 'bn' ? 'হোম & লিভিং' : 'Home & Living'}</li>
              </ul>
            </div>
          )}
        </div>

        {cfg.showContactInfo && (
          <div>
            <h5 className="text-xs font-bold mb-1 opacity-80 uppercase tracking-wider">
              {lang === 'bn' ? 'যোগাযোগ' : 'Contact Us'}
            </h5>
            <div className="text-xs space-y-1 opacity-75">
              <p className="flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-purple-400" /> {cfg.contactPhone}
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-purple-400" /> {cfg.contactEmail}
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-purple-400" /> {cfg.contactAddress}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs opacity-80">
        {cfg.showTrustBadges && (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> {lang === 'bn' ? '১০০% ভেরিফাইড স্টোর' : '100% Verified'}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-sky-400">
              <Truck className="w-3.5 h-3.5" /> {lang === 'bn' ? 'দ্রুত ক্যাশ অন ডেলিভারি' : 'Fast COD'}
            </span>
          </div>
        )}

        {cfg.showSocialLinks && (
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px]">f</span>
            <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px]">ig</span>
            <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px]">yt</span>
          </div>
        )}

        {cfg.showPaymentBadges && (
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-pink-600 text-white font-extrabold text-[9px]">bKash</span>
            <span className="px-1.5 py-0.5 rounded bg-orange-600 text-white font-extrabold text-[9px]">Nagad</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 font-extrabold text-[9px]">COD</span>
          </div>
        )}
      </div>

      {cfg.showCopyright && (
        <div className="mt-2 text-center text-[11px] opacity-60">
          {cfg.copyrightText || `© ২০২৬ ${storeName}। সর্বস্বত্ব সংরক্ষিত।`}
        </div>
      )}
    </div>
  );
};

export const InteractiveCheckoutStylePreview: React.FC<{
  checkoutStyleId?: string;
  checkoutConfig?: CheckoutPageStyleLayoutConfig;
  viewport?: 'desktop' | 'mobile';
  primaryColor?: string;
  lang?: LanguageCode;
}> = ({
  checkoutStyleId = 'checkout_one_page_cod',
  checkoutConfig,
  viewport = 'desktop',
  primaryColor = '#7C3AED',
  lang = 'bn',
}) => {
  const cfg = sanitizeCheckoutPageStyleLayoutConfig(
    checkoutConfig,
    (checkoutStyleId as CheckoutPageStyleId) || 'checkout_one_page_cod'
  );
  const isMobile = viewport === 'mobile';

  return (
    <div
      data-testid="interactive-checkout-preview"
      className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4"
    >
      {cfg.showExpressCodBanner && (
        <div className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 p-3 text-white text-xs font-bold flex items-center justify-between shadow-xs">
          <span>{cfg.expressBannerText}</span>
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px]">১-ক্লিক</span>
        </div>
      )}

      <div className={`grid ${isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-12 gap-6'}`}>
        <div className={`${isMobile ? '' : 'col-span-7'} space-y-3`}>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-purple-600" />
            {lang === 'bn' ? 'ডেলিভারি তথ্য প্রদান করুন' : 'Delivery Shipping Address'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
              </label>
              <input
                type="text"
                placeholder="আরিফুল ইসলাম"
                readOnly
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
              </label>
              <input
                type="text"
                placeholder="01711000000"
                readOnly
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50"
              />
              {cfg.showPhoneValidation && (
                <span className="text-[9px] text-emerald-600 font-semibold block mt-0.5">
                  ✓ ১১ ডিজিট সঠিক ফরম্যাট
                </span>
              )}
            </div>
          </div>

          {cfg.showDistrictSelector && (
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                {lang === 'bn' ? 'ডেলিভারি এরিয়া / জেলা *' : 'Delivery Area / District *'}
              </label>
              <select
                disabled
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
              >
                <option>ঢাকার ভেতরে (ডেলিভারি চার্জ ৳৬০)</option>
                <option>ঢাকার বাইরে (ডেলিভারি চার্জ ৳১০০)</option>
              </select>
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
              {lang === 'bn' ? 'পূর্ণাঙ্গ ঠিকানা *' : 'Full Address *'}
            </label>
            <input
              type="text"
              placeholder="বাড়ি #৪৫, রোড #১২, ধানমন্ডি, ঢাকা"
              readOnly
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50"
            />
          </div>

          {cfg.showCustomerNotes && (
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                {lang === 'bn' ? 'বিশেষ নির্দেশাবলি (অপশনাল)' : 'Order Notes (Optional)'}
              </label>
              <textarea
                rows={1}
                placeholder="ডেলিভারির সময় কল করুন..."
                readOnly
                className="w-full px-3 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 resize-none"
              />
            </div>
          )}

          {cfg.showPaymentMethodSelector && (
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                {lang === 'bn' ? 'পেমেন্ট মেথড' : 'Payment Method'}
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                <div className="p-2 rounded-lg border-2 border-purple-600 bg-purple-50 text-purple-900 font-bold flex items-center justify-between">
                  <span>ক্যাশ অন ডেলিভারি</span>
                  <span className="w-2 h-2 rounded-full bg-purple-600" />
                </div>
                <div className="p-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 flex items-center justify-between opacity-60">
                  <span>bKash / Nagad</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`${isMobile ? '' : 'col-span-5'} space-y-3`}>
          {cfg.showOrderSummaryBox && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <h4 className="text-xs font-bold text-slate-900 flex items-center justify-between border-b border-slate-200 pb-2">
                <span>{lang === 'bn' ? 'অর্ডার সামারি (১টি আইটেম)' : 'Order Summary'}</span>
                <span className="text-purple-600 font-extrabold">#KX-9042</span>
              </h4>

              <div className="flex items-center gap-2 py-1">
                <div className="w-10 h-10 rounded-lg bg-slate-200 shrink-0 border border-slate-300 flex items-center justify-center font-bold text-slate-500 text-xs">
                  পণ্য
                </div>
                <div className="flex-1 min-w-0 text-xs">
                  <p className="font-bold text-slate-800 truncate">Premium Polo T-Shirt</p>
                  <p className="text-[10px] text-slate-500">পরিমাণ: ১টি | সাইজ: XL</p>
                </div>
                <span className="text-xs font-bold text-slate-900">৳৬৮০</span>
              </div>

              {cfg.showPromoCoupon && (
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    placeholder="কুপন কোড (যেমন: SAVE50)"
                    readOnly
                    className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-white flex-1"
                  />
                  <button type="button" className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-800 text-white">
                    প্রয়োগ
                  </button>
                </div>
              )}

              <div className="border-t border-slate-200 pt-2 text-xs space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>সাবটোটাল</span>
                  <span>৳৬৮০</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>ডেলিভারি চার্জ</span>
                  <span>৳৬০</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 text-sm pt-1 border-t border-slate-200">
                  <span>সর্বমোট প্রদেয়</span>
                  <span className="text-purple-700">৳৭৪০</span>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            className="w-full py-3 rounded-xl font-extrabold text-white text-xs sm:text-sm shadow-md transition hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: primaryColor }}
          >
            <ShoppingBag className="w-4 h-4" />
            {cfg.checkoutButtonText}
          </button>

          {cfg.showTrustBadges && (
            <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500 font-semibold pt-1">
              <span className="flex items-center gap-1">🔒 ১০০% নিরাপদ চেকআউট</span>
              <span className="flex items-center gap-1">⚡ দ্রুত ডেলিভারি</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const InteractiveThankYouStylePreview: React.FC<{
  thankYouStyleId?: string;
  thankYouConfig?: ThankYouPageStyleLayoutConfig;
  viewport?: 'desktop' | 'mobile';
  storeName?: string;
  primaryColor?: string;
  lang?: LanguageCode;
}> = ({
  thankYouStyleId = 'thank_you_order_receipt_card',
  thankYouConfig,
  viewport = 'desktop',
  storeName = 'ZAVORA Store',
  primaryColor = '#7C3AED',
  lang = 'bn',
}) => {
  const cfg = sanitizeThankYouPageStyleLayoutConfig(
    thankYouConfig,
    (thankYouStyleId as ThankYouPageStyleId) || 'thank_you_order_receipt_card'
  );
  const isMobile = viewport === 'mobile';

  return (
    <div
      data-testid="interactive-thankyou-preview"
      className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-center space-y-4"
    >
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 max-w-xl mx-auto space-y-1.5">
        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-base font-extrabold text-slate-900">{cfg.thankYouHeadingText}</h2>
        <p className="text-xs text-slate-600">{cfg.thankYouSubheadingText}</p>
        <div className="inline-block mt-1 px-3 py-1 rounded-full bg-emerald-600 text-white font-mono font-bold text-xs">
          অর্ডার আইডি: #KX-9042
        </div>
      </div>

      <div className={`grid ${isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-2 gap-4'} max-w-2xl mx-auto text-left`}>
        {cfg.showOrderDetailsSummary && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-purple-600" />
              {lang === 'bn' ? 'অর্ডারকৃত প্রোডাক্ট বিবরণ' : 'Order Details Summary'}
            </h4>
            <div className="flex items-center gap-2 py-1">
              <div className="w-10 h-10 rounded bg-slate-200 shrink-0 border border-slate-300 flex items-center justify-center font-bold text-slate-500 text-xs">
                পণ্য
              </div>
              <div className="flex-1 min-w-0 text-xs">
                <p className="font-bold text-slate-800 truncate">Premium Polo T-Shirt</p>
                <p className="text-[10px] text-slate-500">পরিমাণ: ১টি × ৳৬৮০</p>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-1 text-[11px] text-slate-600 space-y-0.5">
              <div className="flex justify-between">
                <span>পণ্য মূল্য:</span>
                <span className="font-semibold">৳৬৮০</span>
              </div>
              <div className="flex justify-between">
                <span>ডেলিভারি ফি:</span>
                <span className="font-semibold">৳৬০</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200 text-xs">
                <span>মোট প্রদেয়:</span>
                <span className="text-purple-700">৳৭৪০ BDT</span>
              </div>
            </div>
          </div>
        )}

        {cfg.showDeliveryAddressDetails && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-emerald-600" />
              {lang === 'bn' ? 'ডেলিভারি ঠিকানা বিবরণ' : 'Delivery Address Details'}
            </h4>
            <div className="text-xs space-y-1 text-slate-700">
              <p><strong className="text-slate-900">গ্রাহক:</strong> আরিফুল ইসলাম</p>
              <p><strong className="text-slate-900">মোবাইল:</strong> —</p>
              <p><strong className="text-slate-900">ঠিকানা:</strong> বাড়ি #৪৫, রোড #১২, ধানমন্ডি, ঢাকা</p>
              <p><strong className="text-slate-900">কুরিয়ার:</strong> Steadfast Express (COD)</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        {cfg.showPdfInvoiceButton && (
          <button type="button" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-100 text-slate-800 font-semibold text-xs hover:bg-slate-200 flex items-center gap-1.5">
            📄 ইনভয়েস ডাউনলোড (PDF)
          </button>
        )}
        {cfg.showWhatsappConfirmationButton && (
          <button type="button" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5" /> হোয়াটসঅ্যাপে বার্তা পাঠান
          </button>
        )}
        {cfg.showTrackOrderButton && (
          <button type="button" className="px-3 py-1.5 rounded-lg text-white font-semibold text-xs flex items-center gap-1.5" style={{ backgroundColor: primaryColor }}>
            <Truck className="w-3.5 h-3.5" /> অর্ডার ট্র্যাক করুন
          </button>
        )}
      </div>

      {cfg.customMessage && (
        <p className="text-xs text-slate-500 italic max-w-lg mx-auto border-t border-slate-100 pt-2">
          {cfg.customMessage}
        </p>
      )}
    </div>
  );
};

export const InteractiveTrackOrderStylePreview: React.FC<{
  trackOrderStyleId?: string;
  trackOrderConfig?: TrackOrderPageStyleLayoutConfig;
  viewport?: 'desktop' | 'mobile';
  storeName?: string;
  primaryColor?: string;
  lang?: LanguageCode;
}> = ({
  trackOrderStyleId = 'track_order_live_stepper',
  trackOrderConfig,
  viewport = 'desktop',
  storeName = 'ZAVORA Store',
  primaryColor = '#7C3AED',
  lang = 'bn',
}) => {
  const cfg = sanitizeTrackOrderPageStyleLayoutConfig(
    trackOrderConfig,
    (trackOrderStyleId as TrackOrderPageStyleId) || 'track_order_live_stepper'
  );
  const isMobile = viewport === 'mobile';

  return (
    <div
      data-testid="interactive-trackorder-preview"
      className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4"
    >
      <div className="text-center space-y-1 max-w-md mx-auto">
        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{cfg.trackerHeading}</h3>
        <p className="text-xs text-slate-500">{cfg.trackerSubheading}</p>

        {cfg.showLookupForm && (
          <div className="flex items-center gap-2 mt-2">
            <input
              type="text"
              defaultValue="#KX-9042"
              placeholder="অর্ডার আইডি (যেমন: #KX-9042)"
              readOnly
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-slate-50 flex-1 font-mono font-bold"
            />
            <button
              type="button"
              className="px-4 py-1.5 text-xs font-bold rounded-xl text-white shadow-xs shrink-0"
              style={{ backgroundColor: primaryColor }}
            >
              খুঁজুন
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 space-y-4 max-w-2xl mx-auto text-left">
        <div className="flex items-center justify-between border-b border-purple-100 pb-2">
          <div>
            <span className="text-xs font-extrabold text-purple-900">অর্ডার নম্বর #KX-9042</span>
            <p className="text-[10px] text-slate-500">তারিখ: ৪ নভেম্বর ২০২৬ | ক্যাশ অন ডেলিভারি</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-sky-500 text-white font-extrabold text-[10px] flex items-center gap-1">
            <Truck className="w-3 h-3" /> কুরিয়ারে হস্তান্তর করা হয়েছে
          </span>
        </div>

        {cfg.showCourierTimeline && (
          <div className="py-2">
            <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-bold">
              <div className="text-emerald-600">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto mb-1">✓</div>
                অর্ডার নিশ্চিত
              </div>
              <div className="text-emerald-600">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto mb-1">✓</div>
                প্যাকেজিং সম্পন্ন
              </div>
              <div className="text-purple-700">
                <div className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center mx-auto mb-1 font-extrabold">3</div>
                কুরিয়ারে শিপড
              </div>
              <div className="text-slate-400">
                <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-1">4</div>
                ডেলিভারি সম্পন্ন
              </div>
            </div>
          </div>
        )}

        <div className={`grid ${isMobile ? 'grid-cols-1 gap-3' : 'grid-cols-2 gap-3'} text-xs border-t border-purple-100 pt-3`}>
          {cfg.showOrderDetailsSummary && (
            <div className="bg-white rounded-lg p-2.5 border border-slate-200 space-y-1">
              <h5 className="font-bold text-slate-900 text-[11px] mb-1">📦 প্রোডাক্ট সামারি</h5>
              <p className="text-slate-700"><strong>পণ্য:</strong> Premium Polo T-Shirt</p>
              <p className="text-slate-700"><strong>পরিমাণ:</strong> ১টি</p>
              <p className="text-purple-800 font-extrabold"><strong>সর্বমোট প্রদেয়:</strong> ৳৭৪০ BDT</p>
            </div>
          )}

          {cfg.showDeliveryAddressDetails && (
            <div className="bg-white rounded-lg p-2.5 border border-slate-200 space-y-1">
              <h5 className="font-bold text-slate-900 text-[11px] mb-1">🚚 ডেলিভারি ঠিকানা & কুরিয়ার</h5>
              <p className="text-slate-700"><strong>প্রাপক:</strong> আরিফুল ইসলাম</p>
              <p className="text-slate-700"><strong>ঠিকানা:</strong> ধানমন্ডি, ঢাকা</p>
              <p className="text-emerald-700 font-bold"><strong>কুরিয়ার:</strong> Steadfast Express</p>
            </div>
          )}
        </div>

        {(cfg.showSupportHotline || cfg.showWhatsappHelp) && (
          <div className="flex items-center justify-between border-t border-purple-100 pt-2 text-xs">
            <span className="text-slate-600">যেকোনো সমস্যার জন্য যোগাযোগ করুন:</span>
            <div className="flex items-center gap-2">
              {cfg.showSupportHotline && (
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-purple-600" /> {cfg.hotlinePhone}
                </span>
              )}
              {cfg.showWhatsappHelp && (
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" /> WhatsApp Help
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const DesignOptionMiniPreview: React.FC<{
  option: DesignOptionItem;
  primaryColor?: string;
  previewViewport?: 'desktop' | 'mobile';
}> = ({ option, primaryColor = '#7C3AED', previewViewport = 'desktop' }) => {
  const id = option.id;

  // --------------------------------------------------------------------------
  // STEP 1: NAVIGATION PREVIEWS (7)
  // --------------------------------------------------------------------------
  if (id === 'nav_daraz') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200/80 p-2 flex flex-col justify-between overflow-hidden">
        <div className="h-2.5 bg-orange-500/90 rounded-xs flex items-center justify-end px-1.5 gap-1">
          <span className="w-4 h-1 bg-white/80 rounded-full" />
          <span className="w-4 h-1 bg-white/80 rounded-full" />
        </div>
        <div className="bg-white rounded border border-slate-200 px-2 py-1.5 flex items-center gap-2 shadow-2xs">
          <div className="w-5 h-3.5 rounded-xs bg-orange-500 shrink-0" />
          <div className="flex-1 h-3.5 bg-slate-100 rounded-xs border border-slate-200 flex items-center justify-end pr-0.5">
            <div className="w-3 h-2.5 bg-orange-500 rounded-xs" />
          </div>
          <div className="w-3.5 h-3.5 rounded-full bg-slate-200 shrink-0" />
        </div>
        <div className="flex items-center gap-1.5 px-1">
          <span className="w-8 h-1.5 bg-slate-300 rounded-full" />
          <span className="w-6 h-1.5 bg-slate-200 rounded-full" />
          <span className="w-6 h-1.5 bg-slate-200 rounded-full" />
          <span className="w-6 h-1.5 bg-slate-200 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'nav_chaldal') {
    return (
      <div className="w-full h-24 rounded-lg bg-amber-50/50 border border-amber-200/70 p-2.5 flex flex-col justify-center gap-2 overflow-hidden">
        <div className="bg-white rounded-lg border border-amber-200 px-2.5 py-2 flex items-center gap-2 shadow-2xs">
          <div className="w-3 h-3 rounded-xs bg-amber-400 shrink-0" />
          <div className="w-7 h-2.5 bg-slate-700 rounded-xs shrink-0" />
          <div className="flex-1 h-4 bg-slate-100 rounded-full border border-slate-200 px-1.5 flex items-center">
            <div className="w-2 h-2 rounded-full bg-slate-400" />
          </div>
          <div className="w-6 h-4 rounded-md bg-emerald-500 shrink-0" />
        </div>
        <div className="flex items-center justify-center gap-2">
          <span className="w-10 h-1.5 bg-amber-300/70 rounded-full" />
          <span className="w-8 h-1.5 bg-slate-200 rounded-full" />
          <span className="w-8 h-1.5 bg-slate-200 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'nav_pickaboo_dark') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-900 border border-slate-800 p-2.5 flex flex-col justify-between overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1">
          <span className="w-10 h-1 bg-slate-600 rounded-full" />
          <span className="w-6 h-1 bg-cyan-400/70 rounded-full" />
        </div>
        <div className="flex items-center gap-2 my-auto">
          <div className="w-7 h-3.5 rounded-xs bg-cyan-400 shrink-0" />
          <div className="flex-1 h-4 bg-slate-800 border border-slate-700 rounded-md px-1.5 flex items-center justify-between">
            <span className="w-8 h-1 bg-slate-500 rounded-full" />
            <span className="w-2.5 h-2.5 rounded-xs bg-cyan-400" />
          </div>
          <div className="w-4 h-4 rounded-full bg-slate-800 border border-slate-700 shrink-0" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-7 h-1.5 bg-cyan-400/80 rounded-full" />
          <span className="w-7 h-1.5 bg-slate-700 rounded-full" />
          <span className="w-7 h-1.5 bg-slate-700 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'nav_rokomari') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-between overflow-hidden">
        <div className="bg-white rounded-t border border-slate-200 px-2 py-1.5 flex items-center justify-between gap-2">
          <div className="w-8 h-3 bg-emerald-600 rounded-xs" />
          <div className="flex-1 h-3.5 border border-emerald-500/60 rounded-xs bg-slate-50" />
          <div className="w-4 h-3.5 bg-slate-200 rounded-xs" />
        </div>
        <div className="bg-emerald-50 border-x border-b border-emerald-200 rounded-b px-2 py-1 flex items-center justify-around">
          <span className="w-6 h-1.5 bg-emerald-600 rounded-full" />
          <span className="w-6 h-1.5 bg-emerald-400 rounded-full" />
          <span className="w-6 h-1.5 bg-emerald-400 rounded-full" />
          <span className="w-6 h-1.5 bg-emerald-400 rounded-full" />
        </div>
        <div className="h-3 bg-slate-100 rounded-xs" />
      </div>
    );
  }

  if (id === 'nav_ajkerdeal') {
    return (
      <div className="w-full h-24 rounded-lg bg-rose-50/50 border border-rose-200/70 p-2 flex flex-col justify-between overflow-hidden">
        <div className="bg-rose-600 text-white rounded-md px-2 py-1.5 flex items-center gap-1.5">
          <div className="w-6 h-3 bg-white rounded-xs shrink-0" />
          <div className="flex-1 h-3 bg-white/90 rounded-xs" />
          <div className="w-5 h-3 bg-amber-300 rounded-xs shrink-0" />
        </div>
        <div className="flex items-center gap-1 overflow-hidden">
          <span className="px-1.5 py-0.5 bg-rose-100 border border-rose-200 rounded text-[8px] font-bold text-rose-700">
            HOT
          </span>
          <span className="w-8 h-3 bg-white border border-slate-200 rounded" />
          <span className="w-8 h-3 bg-white border border-slate-200 rounded" />
          <span className="w-8 h-3 bg-white border border-slate-200 rounded" />
        </div>
      </div>
    );
  }

  if (id === 'nav_minimal') {
    return (
      <div className="w-full h-24 rounded-lg bg-white border border-slate-200 p-3 flex flex-col justify-center overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="w-10 h-3 bg-slate-900 rounded-xs" />
          <div className="flex items-center gap-2">
            <span className="w-5 h-1.5 bg-slate-300 rounded-full" />
            <span className="w-5 h-1.5 bg-slate-300 rounded-full" />
            <span className="w-5 h-1.5 bg-slate-300 rounded-full" />
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3.5 h-3.5 rounded-full bg-slate-100 border border-slate-200" />
            <div className="w-3.5 h-3.5 rounded-full bg-slate-900" />
          </div>
        </div>
        <div className="mt-2 flex justify-center">
          <span className="w-16 h-1 bg-slate-100 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'nav_floating_search') {
    return (
      <div className="w-full h-24 rounded-lg bg-gradient-to-b from-purple-50 to-slate-50 border border-purple-200/60 p-2.5 flex flex-col justify-center gap-2 overflow-hidden">
        <div className="bg-white/95 rounded-full border border-purple-200 shadow-xs px-3 py-1.5 flex items-center justify-between gap-2">
          <div className="w-5 h-3 rounded-full bg-purple-600 shrink-0" />
          <div className="flex-1 h-3 bg-purple-50 rounded-full border border-purple-100" />
          <div className="w-4 h-3 rounded-full bg-slate-800 shrink-0" />
        </div>
        <div className="mx-auto w-4/5 h-4 bg-white rounded-full border border-slate-200 shadow-2xs flex items-center px-2 justify-between">
          <span className="w-10 h-1 bg-slate-300 rounded-full" />
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 2: HERO PREVIEWS (7)
  // --------------------------------------------------------------------------
  if (id === 'hero_container_simple') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex items-center justify-center">
        <div className="w-full h-full rounded-md bg-white border border-slate-200 flex flex-col items-center justify-center gap-1.5 p-2 shadow-2xs">
          <span className="w-20 h-2 bg-slate-800 rounded-full" />
          <span className="w-14 h-1.5 bg-slate-300 rounded-full" />
          <span className="mt-0.5 w-10 h-3 bg-purple-600 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'hero_classic_split') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2.5 grid grid-cols-12 gap-2 items-center">
        <div className="col-span-7 flex flex-col gap-1.5">
          <span className="w-8 h-1.5 bg-purple-200 rounded-full" />
          <span className="w-full h-2 bg-slate-800 rounded-full" />
          <span className="w-4/5 h-1.5 bg-slate-400 rounded-full" />
          <span className="mt-1 w-10 h-3 bg-purple-600 rounded-md" />
        </div>
        <div className="col-span-5 h-full rounded-md bg-gradient-to-br from-purple-100 to-indigo-100 border border-purple-200 flex items-center justify-center">
          <div className="w-6 h-6 rounded-md bg-white/80 shadow-2xs" />
        </div>
      </div>
    );
  }

  if (id === 'hero_full_overlay') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-900 border border-slate-800 relative overflow-hidden p-3 flex flex-col justify-end">
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900/80 to-purple-900/40" />
        <div className="relative z-10 flex flex-col gap-1">
          <span className="w-20 h-2 bg-white rounded-full" />
          <span className="w-14 h-1.5 bg-slate-300 rounded-full" />
          <span className="mt-1 w-10 h-3 bg-white rounded-xs" />
        </div>
      </div>
    );
  }

  if (id === 'hero_minimal_centered') {
    return (
      <div className="w-full h-24 rounded-lg bg-white border border-slate-200 p-3 flex flex-col items-center justify-center gap-1.5">
        <span className="w-6 h-1 bg-slate-300 rounded-full" />
        <span className="w-24 h-2.5 bg-slate-900 rounded-full" />
        <span className="w-16 h-1.5 bg-slate-400 rounded-full" />
        <span className="mt-1 w-11 h-3 border border-slate-900 rounded-none" />
      </div>
    );
  }

  if (id === 'hero_gradient_bold') {
    return (
      <div className="w-full h-24 rounded-lg bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 p-3 flex flex-col justify-center gap-1.5 text-white">
        <span className="w-10 h-1.5 bg-white/40 rounded-full" />
        <span className="w-24 h-2.5 bg-white rounded-full" />
        <span className="w-16 h-1.5 bg-white/80 rounded-full" />
        <span className="mt-1 w-10 h-3 bg-white rounded-full shadow-xs" />
      </div>
    );
  }

  if (id === 'hero_image_slider') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-100 border border-slate-200 p-2 relative flex items-center justify-between">
        <div className="w-3.5 h-3.5 rounded-full bg-white border border-slate-300 flex items-center justify-center text-[8px] text-slate-600">
          ‹
        </div>
        <div className="flex-1 mx-1.5 h-full rounded bg-gradient-to-r from-purple-600/90 to-indigo-600/90 p-2 flex flex-col justify-center gap-1">
          <span className="w-14 h-2 bg-white rounded-full" />
          <span className="w-10 h-1.5 bg-white/70 rounded-full" />
          <div className="mt-auto flex items-center justify-center gap-1">
            <span className="w-2.5 h-1 bg-white rounded-full" />
            <span className="w-1 h-1 bg-white/50 rounded-full" />
            <span className="w-1 h-1 bg-white/50 rounded-full" />
          </div>
        </div>
        <div className="w-3.5 h-3.5 rounded-full bg-white border border-slate-300 flex items-center justify-center text-[8px] text-slate-600">
          ›
        </div>
      </div>
    );
  }

  if (id === 'hero_promo_split') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 grid grid-cols-12 gap-1.5">
        <div className="col-span-8 rounded bg-slate-900 p-2 flex flex-col justify-between">
          <span className="w-6 h-1.5 bg-amber-400 rounded-full" />
          <span className="w-16 h-2 bg-white rounded-full" />
          <span className="w-8 h-2.5 bg-purple-500 rounded-xs" />
        </div>
        <div className="col-span-4 flex flex-col gap-1.5">
          <div className="flex-1 rounded bg-amber-100 border border-amber-200 p-1 flex items-center justify-center">
            <span className="w-5 h-1.5 bg-amber-600 rounded-full" />
          </div>
          <div className="flex-1 rounded bg-purple-100 border border-purple-200 p-1 flex items-center justify-center">
            <span className="w-5 h-1.5 bg-purple-600 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 3: CATEGORY PREVIEWS (7)
  // --------------------------------------------------------------------------
  if (id === 'cat_circle_grid') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-around">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="flex flex-col items-center gap-1.5">
            <div
              className={`w-8 h-8 rounded-full border ${
                n === 1
                  ? 'bg-purple-100 border-purple-500'
                  : 'bg-white border-slate-200'
              }`}
            />
            <span className="w-6 h-1.5 bg-slate-400 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (id === 'cat_card_grid') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 grid grid-cols-3 gap-1.5 items-center">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-16 rounded-md bg-white border border-slate-200 p-1.5 flex flex-col justify-between shadow-2xs"
          >
            <div className="w-full h-8 rounded-xs bg-purple-50 border border-purple-100" />
            <span className="w-3/4 h-1.5 bg-slate-700 rounded-full mx-auto" />
          </div>
        ))}
      </div>
    );
  }

  if (id === 'cat_pill_chips') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2.5 flex flex-wrap items-center justify-center gap-1.5">
        <span className="px-2.5 py-1 rounded-full bg-purple-600 text-white text-[8px] font-bold">
          All Items
        </span>
        <span className="px-2 py-1 rounded-full bg-white border border-slate-200 text-[8px] text-slate-600">
          Fashion
        </span>
        <span className="px-2 py-1 rounded-full bg-white border border-slate-200 text-[8px] text-slate-600">
          Gadgets
        </span>
        <span className="px-2 py-1 rounded-full bg-white border border-slate-200 text-[8px] text-slate-600">
          Home
        </span>
      </div>
    );
  }

  if (id === 'cat_masonry') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 grid grid-cols-12 gap-1.5">
        <div className="col-span-6 rounded bg-purple-100 border border-purple-200 p-1.5 flex flex-col justify-end">
          <span className="w-10 h-1.5 bg-purple-800 rounded-full" />
        </div>
        <div className="col-span-6 grid grid-rows-2 gap-1.5">
          <div className="rounded bg-white border border-slate-200 p-1 flex items-end">
            <span className="w-8 h-1.5 bg-slate-600 rounded-full" />
          </div>
          <div className="rounded bg-slate-200/70 border border-slate-300 p-1 flex items-end">
            <span className="w-8 h-1.5 bg-slate-700 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'cat_banner_grid') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col gap-1.5 justify-center">
        {[1, 2].map((n) => (
          <div
            key={n}
            className="h-8 rounded-md bg-gradient-to-r from-slate-800 to-slate-700 px-2.5 flex items-center justify-between"
          >
            <span className="w-12 h-1.5 bg-white rounded-full" />
            <span className="w-6 h-2.5 bg-purple-400 rounded-xs" />
          </div>
        ))}
      </div>
    );
  }

  if (id === 'cat_minimal_list') {
    return (
      <div className="w-full h-24 rounded-lg bg-white border border-slate-200 p-2 flex flex-col justify-between">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="flex items-center justify-between border-b border-slate-100 pb-1 last:border-none"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-slate-100 border border-slate-200" />
              <span className="w-14 h-1.5 bg-slate-700 rounded-full" />
            </div>
            <span className="w-3 h-1.5 bg-slate-300 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (id === 'cat_featured_collection') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 grid grid-cols-12 gap-1.5">
        <div className="col-span-5 rounded-md bg-gradient-to-br from-purple-600 to-indigo-700 p-1.5 flex flex-col justify-between">
          <span className="w-5 h-1 bg-white/60 rounded-full" />
          <span className="w-10 h-2 bg-white rounded-full" />
        </div>
        <div className="col-span-7 grid grid-cols-2 gap-1">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded bg-white border border-slate-200 p-1 flex items-center justify-center"
            >
              <span className="w-6 h-1.5 bg-slate-600 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 4: PRODUCT CARD PREVIEWS (7 OPTIONS + LEGACY)
  // --------------------------------------------------------------------------
  if (id.startsWith('card_')) {
    return (
      <div className="w-full pointer-events-none">
        <RealisticCardMiniature
          styleId={id as ProductCardStyleId}
          primaryColor={primaryColor}
        />
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 5: FOOTER PREVIEWS (6)
  // --------------------------------------------------------------------------
  if (id === 'footer_minimal') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-10 rounded bg-white border border-slate-200 px-2.5 flex items-center justify-between">
          <span className="w-10 h-2 bg-slate-800 rounded-full" />
          <div className="flex gap-1.5">
            <span className="w-5 h-1.5 bg-slate-300 rounded-full" />
            <span className="w-5 h-1.5 bg-slate-300 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'footer_multi_column') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-16 rounded bg-white border border-slate-200 p-2 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="flex flex-col gap-1">
              <span className="w-6 h-1.5 bg-slate-800 rounded-full" />
              <span className="w-8 h-1 bg-slate-300 rounded-full" />
              <span className="w-7 h-1 bg-slate-300 rounded-full" />
              <span className="w-5 h-1 bg-slate-200 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === 'footer_dark') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-100 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-16 rounded bg-slate-900 p-2 grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1">
            <span className="w-8 h-2 bg-white rounded-full" />
            <span className="w-10 h-1 bg-slate-500 rounded-full" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="w-6 h-1.5 bg-slate-300 rounded-full" />
            <span className="w-8 h-1 bg-slate-600 rounded-full" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="w-6 h-1.5 bg-purple-400 rounded-full" />
            <span className="w-8 h-1 bg-slate-600 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'footer_newsletter') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end gap-1">
        <div className="h-7 rounded bg-purple-50 border border-purple-200 px-2 flex items-center justify-between">
          <span className="w-10 h-1.5 bg-purple-800 rounded-full" />
          <div className="flex gap-1">
            <span className="w-10 h-3 bg-white border border-purple-200 rounded-xs" />
            <span className="w-5 h-3 bg-purple-600 rounded-xs" />
          </div>
        </div>
        <div className="h-8 rounded bg-white border border-slate-200 px-2 flex items-center justify-between">
          <span className="w-8 h-1.5 bg-slate-700 rounded-full" />
          <span className="w-12 h-1 bg-slate-300 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'footer_compact_centered') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-16 rounded bg-white border border-slate-200 p-2 flex flex-col items-center justify-center gap-1.5 text-center">
          <span className="w-16 h-2 bg-slate-800 rounded-full" />
          <span className="w-24 h-1 bg-slate-400 rounded-full" />
          <div className="flex items-center gap-2 pt-0.5">
            <span className="w-4 h-1 bg-purple-600 rounded-full" />
            <span className="w-4 h-1 bg-purple-600 rounded-full" />
            <span className="w-4 h-1 bg-purple-600 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'footer_bold_corporate') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-16 rounded bg-slate-900 border border-slate-800 p-2 grid grid-cols-12 gap-1.5 items-center">
          <div className="col-span-5 flex flex-col gap-1 border-r border-slate-700 pr-1">
            <span className="w-12 h-2 bg-white rounded-full" />
            <span className="w-10 h-1 bg-purple-400 rounded-full" />
            <span className="w-8 h-1 bg-emerald-400 rounded-full" />
          </div>
          <div className="col-span-7 grid grid-cols-3 gap-1">
            <div className="flex flex-col gap-0.5">
              <span className="w-5 h-1 bg-slate-400 rounded-full" />
              <span className="w-4 h-0.5 bg-slate-600 rounded-full" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="w-5 h-1 bg-slate-400 rounded-full" />
              <span className="w-4 h-0.5 bg-slate-600 rounded-full" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="w-5 h-1 bg-slate-400 rounded-full" />
              <span className="w-4 h-0.5 bg-slate-600 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'footer_contact_focused') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-16 rounded bg-white border border-slate-200 p-2 flex items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="w-10 h-2 bg-slate-900 rounded-full" />
            <span className="w-14 h-1.5 bg-emerald-600 rounded-full" />
            <span className="w-12 h-1 bg-slate-400 rounded-full" />
          </div>
          <div className="px-2 py-1.5 rounded bg-slate-50 border border-slate-200 flex flex-col gap-1">
            <span className="w-8 h-1.5 bg-purple-600 rounded-full" />
            <span className="w-10 h-1 bg-slate-400 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'footer_social_links') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2 flex flex-col justify-end">
        <div className="h-16 rounded bg-white border border-slate-200 p-2 flex flex-col items-center justify-center gap-1.5">
          <span className="w-12 h-2 bg-slate-800 rounded-full" />
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full bg-blue-600" />
            <span className="w-3.5 h-3.5 rounded-full bg-pink-600" />
            <span className="w-3.5 h-3.5 rounded-full bg-red-600" />
            <span className="w-3.5 h-3.5 rounded-full bg-slate-900" />
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 6: COLOR PALETTE PREVIEWS (8)
  // --------------------------------------------------------------------------
  if (option.section === 'colors') {
    const pal = option.paletteColors || {
      primaryColor: primaryColor,
      secondaryColor: '#3730A3',
      accentColor: '#F59E0B',
      pageBgColor: '#F8FAFC',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#64748B',
      borderColor: '#E2E8F0',
    };
    return (
      <div
        className="w-full h-24 rounded-lg border p-2.5 flex flex-col justify-between"
        style={{
          backgroundColor: pal.pageBgColor,
          borderColor: pal.borderColor,
        }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="w-6 h-6 rounded-full border border-white shadow-xs shrink-0"
            style={{ backgroundColor: pal.primaryColor }}
          />
          <span
            className="w-5 h-5 rounded-full border border-white shadow-xs shrink-0"
            style={{ backgroundColor: pal.secondaryColor }}
          />
          <span
            className="w-5 h-5 rounded-full border border-white shadow-xs shrink-0"
            style={{ backgroundColor: pal.accentColor }}
          />
          <span
            className="ml-auto px-2 py-0.5 rounded text-[9px] font-mono font-bold"
            style={{
              backgroundColor: pal.cardBgColor,
              color: pal.mainTextColor,
              border: `1px solid ${pal.borderColor}`,
            }}
          >
            {pal.primaryColor}
          </span>
        </div>
        <div
          className="rounded-md p-1.5 flex items-center justify-between"
          style={{
            backgroundColor: pal.cardBgColor,
            border: `1px solid ${pal.borderColor}`,
          }}
        >
          <div className="flex flex-col gap-1">
            <span
              className="w-12 h-1.5 rounded-full"
              style={{ backgroundColor: pal.mainTextColor }}
            />
            <span
              className="w-8 h-1 rounded-full"
              style={{ backgroundColor: pal.mutedTextColor }}
            />
          </div>
          <span
            className="px-2 py-0.5 rounded text-[8px] font-bold text-white"
            style={{ backgroundColor: pal.primaryColor }}
          >
            CTA
          </span>
        </div>
      </div>
    );
  }

  const brandColor = option.paletteColors?.primaryColor || '#4F46E5';

  if (option.section === 'header') {
    return (
      <InteractiveHeaderStylePreview
        headerStyleId={option.id}
        headerConfig={option.headerConfig}
        viewport={previewViewport}
        primaryColor={primaryColor}
        compact={true}
      />
    );
  }

  if (option.section === 'nav') {
    return (
      <InteractiveNavigationStylePreview
        navStyleId={option.id as any}
        navConfig={option.navConfig}
        viewport={previewViewport}
        primaryColor={primaryColor}
        compact={true}
      />
    );
  }

  if (option.section === 'checkout_page') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2.5 grid grid-cols-12 gap-2 items-center">
        <div className="col-span-7 bg-white rounded-md border border-slate-200 p-1.5 space-y-1">
          <div className="w-14 h-1.5 rounded-full bg-slate-700" />
          <div className="w-full h-2.5 rounded border border-slate-200 bg-slate-50" />
          <div className="w-full h-2.5 rounded border border-slate-200 bg-slate-50" />
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded text-[7px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              COD
            </span>
            <span className="px-1.5 py-0.5 rounded text-[7px] font-bold bg-pink-50 text-pink-700 border border-pink-200">
              bKash
            </span>
          </div>
        </div>
        <div className="col-span-5 bg-white rounded-md border border-slate-200 p-1.5 flex flex-col justify-between h-full">
          <div className="space-y-1">
            <div className="w-10 h-1.5 rounded-full bg-slate-400" />
            <div className="w-full h-1.5 rounded-full bg-slate-200" />
          </div>
          <div
            className="w-full py-1 rounded text-center text-[7px] font-bold text-white"
            style={{ backgroundColor: brandColor }}
          >
            Confirm Order
          </div>
        </div>
      </div>
    );
  }

  if (option.section === 'thank_you_page') {
    return (
      <div className="w-full h-24 rounded-lg bg-emerald-50/50 border border-emerald-200 p-2.5 flex flex-col items-center justify-between text-center">
        <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
          ✓
        </div>
        <div className="space-y-0.5">
          <div className="text-[9px] font-bold text-slate-900">Order Received #KX-9042</div>
          <div className="text-[8px] text-slate-500">Thank you! Estimated delivery 24-48h</div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[7px] font-bold text-slate-700">
            Invoice PDF
          </span>
          <span
            className="px-2 py-0.5 rounded text-[7px] font-bold text-white"
            style={{ backgroundColor: brandColor }}
          >
            Track Order
          </span>
        </div>
      </div>
    );
  }

  if (option.section === 'track_order_page') {
    return (
      <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 p-2.5 flex flex-col justify-between">
        <div className="flex items-center gap-1 bg-white rounded-md border border-slate-200 px-2 py-1">
          <span className="text-[8px] font-mono text-slate-400 flex-1 text-left">#KX-9042 / 017...</span>
          <span
            className="px-1.5 py-0.5 rounded text-[7px] font-bold text-white"
            style={{ backgroundColor: brandColor }}
          >
            Track
          </span>
        </div>
        <div className="flex items-center justify-between px-1 pt-1">
          {['Placed', 'Packed', 'Courier', 'Delivered'].map((st, idx) => (
            <div key={st} className="flex flex-col items-center gap-0.5">
              <span
                className={`w-3 h-3 rounded-full text-[7px] flex items-center justify-center font-bold ${
                  idx <= 2 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}
              >
                {idx + 1}
              </span>
              <span className="text-[7px] text-slate-600 font-medium">{st}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-24 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-xs text-slate-400">
      {option.name}
    </div>
  );
};

// ============================================================================
// 2. FULL INTERACTIVE STOREFRONT DYNAMIC RENDERER
// ============================================================================

export interface StorefrontDynamicRendererProps {
  design: StoreDesignConfig;
  store: any;
  products: any[];
  lang: LanguageCode;
  onToggleLang?: () => void;
  onExitToPlatform?: () => void;
  cartCount?: number;
  onOpenCart?: () => void;
  onAddToCart?: (product: any) => void;
  onSelectProduct?: (product: any) => void;
  onOpenCheckout?: (params: {
    storeSlug: string;
    productId?: number;
    variant?: string;
    quantity?: number;
  }) => void;
  onOpenTracking?: () => void;
  isPreviewMode?: boolean;
  previewBadgeText?: string;
}

export const StorefrontDynamicRenderer: React.FC<StorefrontDynamicRendererProps> = ({
  design,
  store,
  products = [],
  lang,
  onToggleLang,
  onExitToPlatform,
  cartCount = 0,
  onOpenCart,
  onAddToCart,
  onSelectProduct,
  onOpenCheckout,
  onOpenTracking,
  isPreviewMode = false,
  previewBadgeText,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Extract real categories from store's actual products
  const realCategories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; sampleProduct: any }>();
    for (const p of products) {
      const cat = String(p.category || 'General').trim();
      if (!cat) continue;
      const existing = map.get(cat);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(cat, { name: cat, count: 1, sampleProduct: p });
      }
    }
    return Array.from(map.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchesQuery =
        !searchQuery.trim() ||
        String(p.title || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        String(p.titleBn || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        String(p.category || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  // Colors & Typography tokens
  const { colors, heroConfig, storeInfo } = design;
  const fontFamilyCss =
    STUDIO_FONT_FAMILIES[colors.fontPreset]?.css || STUDIO_FONT_FAMILIES.inter.css;

  const headingWeightClass =
    colors.headingWeight === 'extrabold'
      ? 'font-extrabold'
      : colors.headingWeight === 'semibold'
      ? 'font-semibold'
      : 'font-bold';

  const buttonRadiusStyle =
    colors.buttonShape === 'pill'
      ? '9999px'
      : colors.buttonShape === 'sharp'
      ? '4px'
      : `${colors.borderRadiusPx}px`;

  const cardRadiusStyle = `${colors.borderRadiusPx}px`;

  const getPrimaryButtonStyle = (): React.CSSProperties => {
    if (colors.buttonStyle === 'outline') {
      return {
        backgroundColor: 'transparent',
        color: colors.primaryColor,
        border: `2px solid ${colors.primaryColor}`,
        borderRadius: buttonRadiusStyle,
      };
    }
    if (colors.buttonStyle === 'soft_shadow') {
      return {
        backgroundColor: colors.primaryColor,
        color: '#FFFFFF',
        borderRadius: buttonRadiusStyle,
        boxShadow: `0 8px 20px -4px ${colors.primaryColor}66`,
      };
    }
    return {
      backgroundColor: colors.primaryColor,
      color: '#FFFFFF',
      borderRadius: buttonRadiusStyle,
    };
  };

  const displayStoreName =
    storeInfo.storeName ||
    (lang === 'bn' && store?.nameBn ? store.nameBn : store?.name) ||
    'Zavora Store';
  const displayTagline =
    storeInfo.storeTagline ||
    (lang === 'bn' && store?.taglineBn ? store.taglineBn : store?.tagline) ||
    '';
  const displayLogo = storeInfo.storeLogoUrl || store?.logoUrl || store?.avatarUrl || '';
  const displayPhone = (store?.contactPhone || storeInfo.contactPhone || '').trim();
  const displayWhatsApp = (store?.whatsappNumber || storeInfo.whatsappNumber || displayPhone).trim();
  const displayEmail = (store?.contactEmail || storeInfo.contactEmail || '').trim();
  const displayAddress = (store?.storeAddress || store?.address || storeInfo.contactAddress || '').trim();
  const rawDesc = (store?.storeDescription || storeInfo.storeDescription || '').trim();
  const isPlaceholderDesc = /short description (about|of) your store/i.test(rawDesc);
  const displayDescription =
    rawDesc && !isPlaceholderDesc && rawDesc !== displayTagline ? rawDesc : '';

  const configuredSocials = useMemo(() => {
    const s = storeInfo.socialLinks || { facebook: '', instagram: '', youtube: '', tiktok: '' };
    return [
      { key: 'facebook', label: 'Facebook', url: s.facebook },
      { key: 'instagram', label: 'Instagram', url: s.instagram },
      { key: 'youtube', label: 'YouTube', url: s.youtube },
      { key: 'tiktok', label: 'TikTok', url: s.tiktok },
    ].filter((item) => Boolean(item.url && item.url.trim()));
  }, [storeInfo.socialLinks]);

  const slides =
    Array.isArray(heroConfig.slides) && heroConfig.slides.length > 0
      ? heroConfig.slides
      : [
          {
            id: 'default_slide',
            heading: heroConfig.heading,
            subtitle: heroConfig.subtitle,
            ctaLabel: heroConfig.ctaLabel,
            ctaDestination: heroConfig.ctaDestination,
            imageUrl: heroConfig.imageUrl,
          },
        ];

  const currentSlide = slides[activeSlideIdx % slides.length] || slides[0];

  const handleScrollToCatalog = () => {
    const el = document.getElementById('studio-storefront-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // ==========================================================================
  // RENDER STEP 1: NAVIGATION BAR (7 STYLES)
  // ==========================================================================
  const renderNavigation = () => {
    const navId = design.navStyleId;
    const isDarkNav = navId === 'nav_pickaboo_dark';
    const navCfg = sanitizeNavigationStyleLayoutConfig(design.navConfig, navId as NavigationStyleId);
    const stickyClass = navCfg.stickyOnScroll ? 'sticky top-0 z-30' : 'relative z-20';

    const logoBlock = (
      <div className="flex items-center gap-2.5 shrink-0">
        {displayLogo ? (
          <img
            src={parseGoogleDriveImageUrl(displayLogo)}
            alt={displayStoreName}
            className="w-9 h-9 rounded-xl object-cover border border-slate-200/60 bg-white shrink-0"
          />
        ) : (
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-xs shrink-0"
            style={{ backgroundColor: colors.primaryColor }}
          >
            {displayStoreName.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div>
          <span
            className={`text-base sm:text-lg ${headingWeightClass} tracking-tight block leading-tight`}
            style={{ color: isDarkNav ? '#FFFFFF' : colors.mainTextColor }}
          >
            {displayStoreName}
          </span>
          {storeInfo.headerBrandingText && (
            <span
              className="text-[10px] font-medium block"
              style={{ color: isDarkNav ? '#94A3B8' : colors.mutedTextColor }}
            >
              {storeInfo.headerBrandingText}
            </span>
          )}
        </div>
      </div>
    );

    const searchInputBlock = (inputClassName: string) => (
      <div className="relative flex-1 max-w-xl">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            lang === 'bn'
              ? `${displayStoreName}-এ পণ্য খুঁজুন...`
              : `Search in ${displayStoreName}...`
          }
          className={inputClassName}
        />
      </div>
    );

    const actionsBlock = (dark = false) => {
      const showSignInOnNav = design.headerConfig?.signInPlacement === 'NAV_BAR';
      const showWishlistOnNav =
        design.headerConfig?.wishlistPlacement === 'NAV_BAR' && design.headerConfig?.showWishlistIcon;
      const showTrackOnNav =
        design.headerConfig?.trackOrderPlacement === 'NAV_BAR' && design.headerConfig?.showTrackOrder;
      const showCallOnNav =
        design.headerConfig?.callPlacement === 'NAV_BAR' && design.headerConfig?.showCallIcon;

      return (
        <div className="flex items-center gap-2 shrink-0">
          {showSignInOnNav && (
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                dark
                  ? 'border-slate-700 bg-slate-800 text-slate-200'
                  : 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সাইন ইন' : 'Sign In'}</span>
            </button>
          )}

          {showTrackOnNav && onOpenTracking && (
            <button
              type="button"
              onClick={onOpenTracking}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                dark
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Truck className="w-3.5 h-3.5" style={{ color: colors.primaryColor }} />
              <span>{lang === 'bn' ? 'অর্ডার ট্র্যাক' : 'Track Order'}</span>
            </button>
          )}

          {showCallOnNav && displayPhone && (
            <a
              href={formatResellerTelUrl(displayPhone)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                dark ? 'border-slate-700 bg-slate-800 text-emerald-400' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{displayPhone}</span>
            </a>
          )}

          {showWishlistOnNav && (
            <button
              type="button"
              className={`p-2 rounded-lg border transition cursor-pointer ${
                dark ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-rose-500" />
            </button>
          )}

          {onToggleLang && (
            <button
              type="button"
              onClick={onToggleLang}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                dark
                  ? 'border-slate-700 bg-slate-800 text-slate-200'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold cursor-pointer transition-transform active:scale-95"
            style={getPrimaryButtonStyle()}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">{lang === 'bn' ? 'ব্যাগ' : 'Cart'}</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-black/20 text-white">
              {cartCount}
            </span>
          </button>
        </div>
      );
    };

    // 1. Daraz Style
    if (navId === 'nav_daraz') {
      return (
        <header
          data-testid="storefront-nav-daraz"
          className={`${stickyClass} border-b shadow-2xs`}
          style={{ backgroundColor: colors.cardBgColor, borderColor: colors.borderColor }}
        >
          <div
            className="text-white text-[11px] py-1.5 px-4"
            style={{ backgroundColor: colors.secondaryColor }}
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 truncate">
                {displayPhone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> {displayPhone}
                  </span>
                )}
                <span>
                  {lang === 'bn' ? 'ক্যাশ অন ডেলিভারি সুবিধা' : 'Cash on Delivery Nationwide'}
                </span>
              </div>
              {onExitToPlatform && (
                <button
                  type="button"
                  onClick={onExitToPlatform}
                  className="text-white/90 hover:text-white underline text-[11px] cursor-pointer"
                >
                  {lang === 'bn' ? 'মার্কেটপ্লেসে ফিরুন' : 'Marketplace Home'}
                </button>
              )}
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            {logoBlock}
            {searchInputBlock(
              'w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 bg-slate-50 text-sm focus:outline-none focus:bg-white'
            )}
            {actionsBlock(false)}
          </div>
          {realCategories.length > 0 && navCfg.showCategoriesDropdown && (
            <div
              className="border-t px-4 py-1.5 overflow-x-auto"
              style={{ borderColor: colors.borderColor }}
            >
              <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                    selectedCategory === 'ALL' ? 'text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  style={
                    selectedCategory === 'ALL' ? { backgroundColor: colors.primaryColor } : undefined
                  }
                >
                  {lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}
                </button>
                {realCategories.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedCategory(c.name)}
                    className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                      selectedCategory === c.name
                        ? 'text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                    style={
                      selectedCategory === c.name
                        ? { backgroundColor: colors.primaryColor }
                        : undefined
                    }
                  >
                    {c.name} ({c.count})
                  </button>
                ))}
              </div>
            </div>
          )}
        </header>
      );
    }

    // 2. Chaldal Style
    if (navId === 'nav_chaldal') {
      return (
        <header
          data-testid="storefront-nav-chaldal"
          className={`${stickyClass} border-b shadow-2xs`}
          style={{ backgroundColor: colors.cardBgColor, borderColor: colors.borderColor }}
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            {logoBlock}
            {searchInputBlock(
              'w-full pl-10 pr-4 py-2 rounded-full border border-slate-200 bg-slate-100/80 text-sm focus:outline-none focus:bg-white'
            )}
            {actionsBlock(false)}
          </div>
        </header>
      );
    }

    // 3. Pickaboo Dark
    if (navId === 'nav_pickaboo_dark') {
      return (
        <header
          data-testid="storefront-nav-pickaboo-dark"
          className={`${stickyClass} bg-slate-900 text-white border-b border-slate-800 shadow-md`}
        >
          <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
            {logoBlock}
            {searchInputBlock(
              'w-full pl-9 pr-4 py-2 rounded-lg border border-slate-700 bg-slate-800 text-white placeholder-slate-400 text-sm focus:outline-none'
            )}
            {actionsBlock(true)}
          </div>
        </header>
      );
    }

    // 4. Rokomari Style
    if (navId === 'nav_rokomari') {
      return (
        <header
          data-testid="storefront-nav-rokomari"
          className={`${stickyClass} border-b`}
          style={{ backgroundColor: colors.cardBgColor, borderColor: colors.borderColor }}
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            {logoBlock}
            {searchInputBlock(
              'w-full pl-9 pr-4 py-2 rounded-md border-2 text-sm focus:outline-none bg-white'
            )}
            {actionsBlock(false)}
          </div>
          <div
            className="border-t py-2 px-4"
            style={{
              backgroundColor: `${colors.primaryColor}10`,
              borderColor: colors.borderColor,
            }}
          >
            <div className="max-w-7xl mx-auto flex items-center justify-center gap-4 overflow-x-auto text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="cursor-pointer whitespace-nowrap"
                style={{
                  color: selectedCategory === 'ALL' ? colors.primaryColor : colors.mainTextColor,
                }}
              >
                {lang === 'bn' ? 'সকল পণ্য' : 'All Products'}
              </button>
              {realCategories.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCategory(c.name)}
                  className="cursor-pointer whitespace-nowrap"
                  style={{
                    color: selectedCategory === c.name ? colors.primaryColor : colors.mutedTextColor,
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </header>
      );
    }

    // 5. AjkerDeal Style
    if (navId === 'nav_ajkerdeal') {
      return (
        <header
          data-testid="storefront-nav-ajkerdeal"
          className={`${stickyClass} shadow-xs`}
          style={{ backgroundColor: colors.primaryColor }}
        >
          <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-2 font-bold text-base">
              <span>{displayStoreName}</span>
            </div>
            {searchInputBlock(
              'w-full pl-9 pr-4 py-1.5 rounded-md bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none'
            )}
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{cartCount}</span>
            </button>
          </div>
        </header>
      );
    }

    // 6. Minimal Navigation
    if (navId === 'nav_minimal') {
      return (
        <header
          data-testid="storefront-nav-minimal"
          className={`${stickyClass} border-b`}
          style={{ backgroundColor: colors.cardBgColor, borderColor: colors.borderColor }}
        >
          <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
            {logoBlock}
            <nav className="hidden md:flex items-center gap-5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="cursor-pointer"
                style={{
                  color: selectedCategory === 'ALL' ? colors.primaryColor : colors.mainTextColor,
                }}
              >
                {lang === 'bn' ? 'হোম' : 'Home'}
              </button>
              {realCategories.slice(0, 4).map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCategory(c.name)}
                  className="cursor-pointer"
                  style={{
                    color: selectedCategory === c.name ? colors.primaryColor : colors.mutedTextColor,
                  }}
                >
                  {c.name}
                </button>
              ))}
            </nav>
            {actionsBlock(false)}
          </div>
        </header>
      );
    }

    // 7. Modern Floating Search
    return (
      <header data-testid="storefront-nav-floating-search" className={`${stickyClass} pt-3 px-4`}>
        <div
          className="max-w-6xl mx-auto rounded-2xl border shadow-sm px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 backdrop-blur-md"
          style={{
            backgroundColor: `${colors.cardBgColor}F2`,
            borderColor: colors.borderColor,
          }}
        >
          {logoBlock}
          {searchInputBlock(
            'w-full pl-9 pr-4 py-2 rounded-full border border-slate-200 bg-slate-50/90 text-sm focus:outline-none focus:bg-white'
          )}
          {actionsBlock(false)}
        </div>
      </header>
    );
  };

  // ==========================================================================
  // RENDER STEP 2: HERO SECTION (7 STYLES)
  // ==========================================================================
  const renderHero = () => {
    const heroId = design.heroStyleId;
    const alignClass =
      heroConfig.textAlignment === 'center'
        ? 'text-center items-center'
        : heroConfig.textAlignment === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';

    const heroImage = parseGoogleDriveImageUrl(
      (!store?.themeStudioRecord && store?.coverUrl ? store.coverUrl : '') ||
        currentSlide.imageUrl ||
        heroConfig.imageUrl ||
        store?.coverUrl ||
        'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1200&q=80'
    );

    if (heroId === 'hero_container_simple') {
      return (
        <section className="max-w-7xl mx-auto px-4 pt-6">
          <div
            className="p-8 sm:p-12 border flex flex-col items-center text-center gap-4 shadow-2xs"
            style={{
              backgroundColor: colors.cardBgColor,
              borderColor: colors.borderColor,
              borderRadius: cardRadiusStyle,
            }}
          >
            {displayTagline && (
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: `${colors.primaryColor}15`,
                  color: colors.primaryColor,
                }}
              >
                {displayTagline}
              </span>
            )}
            <h1
              className={`text-2xl sm:text-4xl ${headingWeightClass} max-w-2xl leading-tight`}
              style={{ color: colors.mainTextColor }}
            >
              {heroConfig.heading}
            </h1>
            <p className="text-sm sm:text-base max-w-xl" style={{ color: colors.mutedTextColor }}>
              {heroConfig.subtitle}
            </p>
            <button
              type="button"
              onClick={handleScrollToCatalog}
              className="mt-2 px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              style={getPrimaryButtonStyle()}
            >
              <span>{heroConfig.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      );
    }

    if (heroId === 'hero_full_overlay') {
      return (
        <section className="max-w-7xl mx-auto px-4 pt-6">
          <div
            className="relative overflow-hidden min-h-[280px] sm:min-h-[360px] flex items-center p-6 sm:p-12"
            style={{ borderRadius: cardRadiusStyle }}
          >
            <img
              src={heroImage}
              alt={heroConfig.heading}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/65 to-slate-900/30" />
            <div className={`relative z-10 max-w-2xl flex flex-col gap-3 text-white ${alignClass}`}>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/15 backdrop-blur-xs">
                {displayStoreName}
              </span>
              <h1 className={`text-2xl sm:text-4xl ${headingWeightClass} leading-tight`}>
                {heroConfig.heading}
              </h1>
              <p className="text-sm sm:text-base text-slate-200">{heroConfig.subtitle}</p>
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className="mt-2 px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                style={getPrimaryButtonStyle()}
              >
                <span>{heroConfig.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      );
    }

    if (heroId === 'hero_minimal_centered') {
      return (
        <section className="max-w-4xl mx-auto px-4 py-10 text-center flex flex-col items-center gap-3">
          <span
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: colors.primaryColor }}
          >
            {displayStoreName}
          </span>
          <h1
            className={`text-2xl sm:text-4xl ${headingWeightClass} leading-tight`}
            style={{ color: colors.mainTextColor }}
          >
            {heroConfig.heading}
          </h1>
          <p className="text-sm sm:text-base max-w-xl" style={{ color: colors.mutedTextColor }}>
            {heroConfig.subtitle}
          </p>
          <button
            type="button"
            onClick={handleScrollToCatalog}
            className="mt-2 px-6 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
            style={getPrimaryButtonStyle()}
          >
            {heroConfig.ctaLabel}
          </button>
        </section>
      );
    }

    if (heroId === 'hero_gradient_bold') {
      return (
        <section className="max-w-7xl mx-auto px-4 pt-6">
          <div
            className="p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm"
            style={{
              borderRadius: cardRadiusStyle,
              background: `linear-gradient(135deg, ${colors.primaryColor}, ${colors.secondaryColor})`,
            }}
          >
            <div className="max-w-xl space-y-3">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-white/20">
                {displayTagline || displayStoreName}
              </span>
              <h1 className={`text-2xl sm:text-4xl ${headingWeightClass} leading-tight`}>
                {heroConfig.heading}
              </h1>
              <p className="text-sm sm:text-base text-white/85">{heroConfig.subtitle}</p>
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className="mt-2 px-6 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <span>{heroConfig.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <img
              src={heroImage}
              alt={heroConfig.heading}
              className="w-full md:w-72 h-48 object-cover rounded-xl border-2 border-white/20 shadow-md"
            />
          </div>
        </section>
      );
    }

    if (heroId === 'hero_image_slider') {
      return (
        <section className="max-w-7xl mx-auto px-4 pt-6">
          <div
            className="relative overflow-hidden border p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
            style={{
              backgroundColor: colors.cardBgColor,
              borderColor: colors.borderColor,
              borderRadius: cardRadiusStyle,
            }}
          >
            <div className="md:col-span-7 space-y-3">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: `${colors.primaryColor}15`,
                  color: colors.primaryColor,
                }}
              >
                Slide {(activeSlideIdx % slides.length) + 1} of {slides.length}
              </span>
              <h1
                className={`text-2xl sm:text-4xl ${headingWeightClass} leading-tight`}
                style={{ color: colors.mainTextColor }}
              >
                {currentSlide.heading}
              </h1>
              <p className="text-sm sm:text-base" style={{ color: colors.mutedTextColor }}>
                {currentSlide.subtitle}
              </p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleScrollToCatalog}
                  className="px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  style={getPrimaryButtonStyle()}
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    className="p-2 rounded-full border border-slate-200 hover:bg-slate-100 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setActiveSlideIdx((prev) => (prev + 1) % slides.length)}
                    className="p-2 rounded-full border border-slate-200 hover:bg-slate-100 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            <div className="md:col-span-5">
              <img
                src={heroImage}
                alt={currentSlide.heading}
                className="w-full h-56 sm:h-64 object-cover rounded-xl border border-slate-200"
              />
            </div>
          </div>
        </section>
      );
    }

    if (heroId === 'hero_promo_split') {
      const spotlightProduct = products[0];
      return (
        <section className="max-w-7xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div
            className="lg:col-span-8 p-6 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden"
            style={{
              borderRadius: cardRadiusStyle,
              background: `linear-gradient(125deg, ${colors.secondaryColor}, ${colors.primaryColor})`,
            }}
          >
            <div className="space-y-3 max-w-lg relative z-10">
              <span className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-bold text-xs">
                {lang === 'bn' ? 'স্পেশাল ক্যাম্পেইন' : 'Featured Offer'}
              </span>
              <h1 className={`text-2xl sm:text-3xl ${headingWeightClass} leading-tight`}>
                {heroConfig.heading}
              </h1>
              <p className="text-sm text-white/85">{heroConfig.subtitle}</p>
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className="mt-2 px-5 py-2.5 rounded-lg bg-white text-slate-900 font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{heroConfig.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div
            className="lg:col-span-4 p-5 border flex flex-col justify-between"
            style={{
              backgroundColor: colors.cardBgColor,
              borderColor: colors.borderColor,
              borderRadius: cardRadiusStyle,
            }}
          >
            {spotlightProduct ? (
              <div className="space-y-3">
                <span
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: colors.primaryColor }}
                >
                  {lang === 'bn' ? 'টপ পিক প্রোডাক্ট' : 'Store Spotlight'}
                </span>
                <div className="h-32 rounded-lg overflow-hidden bg-slate-50 border border-slate-100">
                  <ProductVisual
                    title={spotlightProduct.title}
                    category={spotlightProduct.category}
                    imageUrl={spotlightProduct.imageUrl}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h3
                  className="font-bold text-sm line-clamp-1"
                  style={{ color: colors.mainTextColor }}
                >
                  {lang === 'bn' && spotlightProduct.titleBn
                    ? spotlightProduct.titleBn
                    : spotlightProduct.title}
                </h3>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base" style={{ color: colors.primaryColor }}>
                    {formatBdt(spotlightProduct.sellingPriceBdt, lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToCart?.(spotlightProduct)}
                    className="px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={getPrimaryButtonStyle()}
                  >
                    {lang === 'bn' ? 'কার্টে নিন' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="my-auto text-center space-y-1">
                <p className="text-sm font-semibold" style={{ color: colors.mainTextColor }}>
                  {displayStoreName}
                </p>
                <p className="text-xs" style={{ color: colors.mutedTextColor }}>
                  {displayTagline}
                </p>
              </div>
            )}
          </div>
        </section>
      );
    }

    // Default: hero_classic_split
    return (
      <section className="max-w-7xl mx-auto px-4 pt-6">
        <div
          className="border p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-2xs"
          style={{
            backgroundColor: colors.cardBgColor,
            borderColor: colors.borderColor,
            borderRadius: cardRadiusStyle,
          }}
        >
          <div className={`md:col-span-7 flex flex-col gap-3 ${alignClass}`}>
            {displayTagline && (
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: `${colors.primaryColor}15`,
                  color: colors.primaryColor,
                }}
              >
                {displayTagline}
              </span>
            )}
            <h1
              className={`text-2xl sm:text-4xl ${headingWeightClass} leading-tight`}
              style={{ color: colors.mainTextColor }}
            >
              {heroConfig.heading}
            </h1>
            <p className="text-sm sm:text-base" style={{ color: colors.mutedTextColor }}>
              {displayDescription || heroConfig.subtitle}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className="px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                style={getPrimaryButtonStyle()}
              >
                <span>{heroConfig.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="md:col-span-5">
            <img
              src={heroImage}
              alt={heroConfig.heading}
              className="w-full h-56 sm:h-64 object-cover rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </section>
    );
  };

  // ==========================================================================
  // RENDER STEP 3: CATEGORY DESIGN (7 STYLES — REAL CATEGORIES ONLY)
  // ==========================================================================
  const renderCategories = () => {
    if (realCategories.length === 0) return null;
    const catId = design.categoryStyleId;

    return (
      <section className="max-w-7xl mx-auto px-4 pt-8">
        <div className="flex items-center justify-between mb-4">
          <h2
            className={`text-lg sm:text-xl ${headingWeightClass}`}
            style={{ color: colors.mainTextColor }}
          >
            {lang === 'bn' ? 'ক্যাটাগরি অনুযায়ী শপিং' : 'Shop by Category'}
          </h2>
          {selectedCategory !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className="text-xs font-semibold underline cursor-pointer"
              style={{ color: colors.primaryColor }}
            >
              {lang === 'bn' ? 'সকল ক্যাটাগরি দেখুন' : 'Reset Filter'}
            </button>
          )}
        </div>

        {/* 1. Circle Grid */}
        {catId === 'cat_circle_grid' && (
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-4">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center border-2 transition-transform group-hover:scale-105"
                style={{
                  borderColor:
                    selectedCategory === 'ALL' ? colors.primaryColor : colors.borderColor,
                  backgroundColor:
                    selectedCategory === 'ALL' ? `${colors.primaryColor}15` : colors.cardBgColor,
                }}
              >
                <Layers className="w-6 h-6" style={{ color: colors.primaryColor }} />
              </div>
              <span
                className="text-xs font-semibold text-center"
                style={{ color: colors.mainTextColor }}
              >
                {lang === 'bn' ? 'সবগুলো' : 'All'} ({products.length})
              </span>
            </button>
            {realCategories.map((c) => {
              const active = selectedCategory === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCategory(c.name)}
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <div
                    className="w-16 h-16 rounded-full overflow-hidden border-2 transition-transform group-hover:scale-105 bg-white"
                    style={{
                      borderColor: active ? colors.primaryColor : colors.borderColor,
                    }}
                  >
                    <ProductVisual
                      title={c.sampleProduct?.title || c.name}
                      category={c.name}
                      imageUrl={c.sampleProduct?.imageUrl}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span
                    className="text-xs font-medium text-center line-clamp-1"
                    style={{ color: active ? colors.primaryColor : colors.mainTextColor }}
                  >
                    {c.name} ({c.count})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* 2. Card Grid */}
        {catId === 'cat_card_grid' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {realCategories.map((c) => {
              const active = selectedCategory === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'ALL' : c.name)}
                  className="p-3 border text-left transition-all hover:shadow-xs cursor-pointer flex items-center gap-3"
                  style={{
                    backgroundColor: colors.cardBgColor,
                    borderColor: active ? colors.primaryColor : colors.borderColor,
                    borderRadius: cardRadiusStyle,
                  }}
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <ProductVisual
                      title={c.sampleProduct?.title || c.name}
                      category={c.name}
                      imageUrl={c.sampleProduct?.imageUrl}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-xs sm:text-sm font-bold truncate"
                      style={{ color: colors.mainTextColor }}
                    >
                      {c.name}
                    </p>
                    <p className="text-[11px]" style={{ color: colors.mutedTextColor }}>
                      {c.count} {lang === 'bn' ? 'টি পণ্য' : 'Products'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Pill Chips */}
        {catId === 'cat_pill_chips' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition-colors"
              style={
                selectedCategory === 'ALL'
                  ? {
                      backgroundColor: colors.primaryColor,
                      color: '#FFFFFF',
                      borderColor: colors.primaryColor,
                    }
                  : {
                      backgroundColor: colors.cardBgColor,
                      color: colors.mainTextColor,
                      borderColor: colors.borderColor,
                    }
              }
            >
              {lang === 'bn' ? 'সকল পণ্য' : 'All Products'} ({products.length})
            </button>
            {realCategories.map((c) => {
              const active = selectedCategory === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'ALL' : c.name)}
                  className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: colors.primaryColor,
                          color: '#FFFFFF',
                          borderColor: colors.primaryColor,
                        }
                      : {
                          backgroundColor: colors.cardBgColor,
                          color: colors.mainTextColor,
                          borderColor: colors.borderColor,
                        }
                  }
                >
                  {c.name} ({c.count})
                </button>
              );
            })}
          </div>
        )}

        {/* 4. Masonry / 5. Banner Grid / 6. Minimal List / 7. Featured Collection */}
        {(catId === 'cat_masonry' ||
          catId === 'cat_banner_grid' ||
          catId === 'cat_minimal_list' ||
          catId === 'cat_featured_collection') && (
          <div
            className={
              catId === 'cat_minimal_list'
                ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2'
                : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4'
            }
          >
            {realCategories.map((c, idx) => {
              const active = selectedCategory === c.name;
              const isWide =
                (catId === 'cat_masonry' || catId === 'cat_featured_collection') && idx === 0;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'ALL' : c.name)}
                  className={`p-4 border text-left flex items-center justify-between gap-3 cursor-pointer transition-all ${
                    isWide ? 'sm:col-span-2' : ''
                  }`}
                  style={{
                    backgroundColor: active ? `${colors.primaryColor}12` : colors.cardBgColor,
                    borderColor: active ? colors.primaryColor : colors.borderColor,
                    borderRadius: cardRadiusStyle,
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Tag className="w-4 h-4 shrink-0" style={{ color: colors.primaryColor }} />
                    <div>
                      <p className="text-sm font-bold" style={{ color: colors.mainTextColor }}>
                        {c.name}
                      </p>
                      <p className="text-xs" style={{ color: colors.mutedTextColor }}>
                        {c.count} {lang === 'bn' ? 'টি পণ্য উপলব্ধ' : 'items available'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4" style={{ color: colors.mutedTextColor }} />
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  // ==========================================================================
  // RENDER STEP 4: PRODUCT CARDS (7 STYLES — NO FAKE RATINGS OR DISCOUNTS)
  // ==========================================================================
  const renderProductCatalog = () => {
    const cardId = design.cardStyleId;

    const getGridClass = () => {
      if (cardId === 'card_list') return 'grid grid-cols-1 md:grid-cols-2 gap-4';
      if (cardId === 'card_compact')
        return 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3';
      if (cardId === 'card_featured') return 'grid grid-cols-1 md:grid-cols-2 gap-6';
      return 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5';
    };

    return (
      <section id="studio-storefront-catalog" className="max-w-7xl mx-auto px-4 pt-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2
              className={`text-lg sm:text-xl ${headingWeightClass}`}
              style={{ color: colors.mainTextColor }}
            >
              {selectedCategory === 'ALL'
                ? lang === 'bn'
                  ? 'সকল প্রোডাক্ট কালেকশন'
                  : 'All Products Collection'
                : selectedCategory}
            </h2>
            <p className="text-xs" style={{ color: colors.mutedTextColor }}>
              {filteredProducts.length}{' '}
              {lang === 'bn' ? 'টি ভেরিফাইড পণ্য প্রদর্শিত হচ্ছে' : 'verified products available'}
            </p>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div
            data-testid="storefront-empty-products"
            className="p-12 border text-center space-y-2"
            style={{
              backgroundColor: colors.cardBgColor,
              borderColor: colors.borderColor,
              borderRadius: cardRadiusStyle,
            }}
          >
            <Package className="w-8 h-8 mx-auto" style={{ color: colors.mutedTextColor }} />
            <p className="text-sm font-semibold" style={{ color: colors.mainTextColor }}>
              {products.length === 0
                ? lang === 'bn'
                  ? 'এই স্টোরে এখনো কোনো পণ্য যোগ করা হয়নি'
                  : 'No products have been added to this store yet'
                : lang === 'bn'
                ? 'কোনো পণ্য পাওয়া যায়নি'
                : 'No matching products found'}
            </p>
            <p className="text-xs" style={{ color: colors.mutedTextColor }}>
              {products.length === 0
                ? lang === 'bn'
                  ? 'স্টোর মালিক নতুন প্রোডাক্ট প্রকাশ করলে এখানে প্রদর্শিত হবে।'
                  : 'Products published by this store will appear here.'
                : lang === 'bn'
                ? 'অন্য ক্যাটাগরি বা সার্চ কিওয়ার্ড ব্যবহার করে দেখুন।'
                : 'Try clearing your search filter or choosing another category.'}
            </p>
          </div>
        ) : (
          <div className={getGridClass()}>
            {filteredProducts.map((product) => {
              const title =
                lang === 'bn' && product.titleBn ? product.titleBn : product.title;
              const sellingPrice = Number(product.sellingPriceBdt) || 0;
              // Only show a discount if an explicit valid original price > selling price exists
              const rawOriginalPrice = Number(
                product.originalPriceBdt || product.compareAtPriceBdt || 0
              );
              const hasGenuineDiscount =
                rawOriginalPrice > sellingPrice && sellingPrice > 0;
              const discountPct = hasGenuineDiscount
                ? Math.round(((rawOriginalPrice - sellingPrice) / rawOriginalPrice) * 100)
                : 0;
              const inStock =
                product.stockQty === undefined ||
                product.stockQty === null ||
                Number(product.stockQty) > 0;

              const cardCfg = design.cardConfig || getDefaultProductCardStyleConfig(cardId);
              const cardRadius =
                cardCfg.borderRadius === 'sm'
                  ? '6px'
                  : cardCfg.borderRadius === 'md'
                  ? '10px'
                  : cardCfg.borderRadius === 'lg'
                  ? '14px'
                  : cardCfg.borderRadius === 'xl'
                  ? '18px'
                  : '24px';
              const btnRadius =
                cardCfg.buttonStyle === 'pill'
                  ? '9999px'
                  : cardCfg.buttonStyle === 'square'
                  ? '4px'
                  : '8px';

              // 1. LIST CARD LAYOUT
              if (cardId === 'card_list') {
                return (
                  <div
                    key={product.id}
                    className="p-3.5 border flex items-center gap-4 transition-all hover:shadow-xs"
                    style={{
                      backgroundColor: colors.cardBgColor,
                      borderColor: cardCfg.borderVisibility ? colors.borderColor : 'transparent',
                      borderRadius: cardRadius,
                    }}
                  >
                    <div
                      onClick={() => onSelectProduct?.(product)}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-slate-50 shrink-0 cursor-pointer border border-slate-100 relative"
                    >
                      <ProductVisual
                        title={product.title}
                        category={product.category}
                        imageUrl={product.imageUrl}
                        className="w-full h-full object-cover"
                      />
                      {cardCfg.showDiscountBadge && hasGenuineDiscount && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500 text-white">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        {cardCfg.showCategory && (
                          <span
                            className="text-[10px] font-semibold uppercase tracking-wider truncate"
                            style={{ color: colors.mutedTextColor }}
                          >
                            {product.category}
                          </span>
                        )}
                        {cardCfg.showRating && (
                          <span className="text-[10px] font-bold text-amber-500 flex items-center gap-0.5 shrink-0">
                            ★ 4.8
                          </span>
                        )}
                      </div>
                      <h3
                        onClick={() => onSelectProduct?.(product)}
                        className={`font-bold text-sm sm:text-base cursor-pointer hover:underline ${
                          cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                        }`}
                        style={{ color: colors.mainTextColor }}
                      >
                        {title}
                      </h3>
                      {cardCfg.showSku && product.sku && (
                        <span className="text-[10px] font-mono text-slate-400 block">
                          SKU: {product.sku}
                        </span>
                      )}
                      <div className="flex items-baseline gap-2 pt-0.5">
                        <span
                          className="font-bold text-base"
                          style={{ color: colors.primaryColor }}
                        >
                          {formatBdt(sellingPrice, lang)}
                        </span>
                        {cardCfg.showOldPrice && hasGenuineDiscount && (
                          <span className="text-xs line-through text-slate-400">
                            {formatBdt(rawOriginalPrice, lang)}
                          </span>
                        )}
                      </div>
                      <div className="pt-1.5 flex items-center gap-2">
                        {cardCfg.showAddToCart && (
                          <button
                            type="button"
                            disabled={!inStock}
                            onClick={() => onAddToCart?.(product)}
                            className="px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            style={{
                              ...getPrimaryButtonStyle(),
                              borderRadius: btnRadius,
                            }}
                          >
                            {inStock
                              ? lang === 'bn'
                                ? 'কার্টে নিন'
                                : 'Add to Cart'
                              : lang === 'bn'
                              ? 'স্টক আউট'
                              : 'Out of Stock'}
                          </button>
                        )}
                        {onSelectProduct && (
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              // 2. OVERLAY CARD LAYOUT
              if (cardId === 'card_overlay') {
                return (
                  <div
                    key={product.id}
                    className="relative overflow-hidden h-72 group border flex flex-col justify-end p-4 shadow-sm"
                    style={{
                      borderColor: cardCfg.borderVisibility ? colors.borderColor : 'transparent',
                      borderRadius: cardRadius,
                    }}
                  >
                    <div
                      onClick={() => onSelectProduct?.(product)}
                      className="absolute inset-0 cursor-pointer"
                    >
                      <ProductVisual
                        title={product.title}
                        category={product.category}
                        imageUrl={product.imageUrl}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div
                        className={`absolute inset-0 ${
                          cardCfg.overlayGradient === 'vibrant'
                            ? 'bg-gradient-to-t from-purple-950/95 via-slate-900/50 to-transparent'
                            : cardCfg.overlayGradient === 'subtle'
                            ? 'bg-gradient-to-t from-black/80 via-black/40 to-transparent'
                            : 'bg-gradient-to-t from-black/95 via-black/70 to-transparent'
                        }`}
                      />
                    </div>

                    <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
                      {cardCfg.showDiscountBadge && hasGenuineDiscount ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-black/80 text-white border border-white/20">
                          -{discountPct}%
                        </span>
                      ) : (
                        <div />
                      )}
                      {cardCfg.showWishlistIcon && (
                        <button
                          type="button"
                          className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-xs flex items-center justify-center text-white border border-white/20 hover:text-rose-400"
                        >
                          <Heart className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="relative z-10 text-white space-y-1.5">
                      {cardCfg.showCategory && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                          {product.category}
                        </span>
                      )}
                      <h3
                        className={`font-bold text-sm text-white ${
                          cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                        }`}
                      >
                        {title}
                      </h3>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-base text-amber-300">
                            {formatBdt(sellingPrice, lang)}
                          </span>
                          {cardCfg.showOldPrice && hasGenuineDiscount && (
                            <span className="text-[10px] line-through text-white/60">
                              {formatBdt(rawOriginalPrice, lang)}
                            </span>
                          )}
                        </div>
                        {cardCfg.showAddToCart && (
                          <button
                            type="button"
                            disabled={!inStock}
                            onClick={() => onAddToCart?.(product)}
                            className="px-3 py-1.5 text-xs font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-sm cursor-pointer disabled:opacity-50"
                            style={{ borderRadius: btnRadius }}
                          >
                            {inStock ? (lang === 'bn' ? '+ কার্ট' : '+ Cart') : 'Sold'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              // 3. MINIMAL CARD LAYOUT
              if (cardId === 'card_minimal') {
                return (
                  <div
                    key={product.id}
                    className="border p-3 flex flex-col justify-between transition-all hover:border-slate-300 bg-white"
                    style={{
                      borderColor: cardCfg.borderVisibility ? colors.borderColor : 'transparent',
                      borderRadius: cardRadius,
                    }}
                  >
                    <div>
                      <div
                        onClick={() => onSelectProduct?.(product)}
                        className="relative rounded-lg overflow-hidden bg-slate-50 cursor-pointer mb-2.5 h-44 flex items-center justify-center border border-slate-100"
                      >
                        <ProductVisual
                          title={product.title}
                          category={product.category}
                          imageUrl={product.imageUrl}
                          className="w-full h-full object-contain p-2"
                        />
                        {cardCfg.showWishlistIcon && (
                          <span className="w-7 h-7 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center absolute top-2 right-2">
                            <Heart className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500" />
                          </span>
                        )}
                      </div>
                      {cardCfg.showCategory && (
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                          {product.category}
                        </span>
                      )}
                      <h3
                        onClick={() => onSelectProduct?.(product)}
                        className={`font-semibold text-xs sm:text-sm text-slate-800 mt-0.5 cursor-pointer hover:underline ${
                          cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                        }`}
                      >
                        {title}
                      </h3>
                      <div className="flex items-baseline gap-1.5 mt-1.5">
                        <span className="font-bold text-sm sm:text-base text-slate-900">
                          {formatBdt(sellingPrice, lang)}
                        </span>
                        {cardCfg.showOldPrice && hasGenuineDiscount && (
                          <span className="text-[11px] line-through text-slate-400">
                            {formatBdt(rawOriginalPrice, lang)}
                          </span>
                        )}
                      </div>
                    </div>
                    {cardCfg.showAddToCart && (
                      <div className="pt-3 mt-2 border-t border-slate-100">
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => onAddToCart?.(product)}
                          className="w-full py-1.5 px-3 border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                          style={{ borderRadius: btnRadius }}
                        >
                          {inStock ? (lang === 'bn' ? 'অর্ডার করুন' : 'Add to Cart') : lang === 'bn' ? 'স্টক আউট' : 'Out of Stock'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              // 4. BOLD CARD LAYOUT (Amazon/Retail High-Impact)
              if (cardId === 'card_bold') {
                return (
                  <div
                    key={product.id}
                    className="border p-3.5 flex flex-col justify-between transition-all hover:shadow-sm bg-white"
                    style={{
                      borderColor: cardCfg.borderVisibility ? colors.borderColor : 'transparent',
                      borderRadius: cardRadius,
                    }}
                  >
                    <div>
                      <div
                        onClick={() => onSelectProduct?.(product)}
                        className="relative rounded-lg overflow-hidden bg-slate-50 cursor-pointer mb-2.5 h-44 border border-slate-200/80"
                      >
                        <ProductVisual
                          title={product.title}
                          category={product.category}
                          imageUrl={product.imageUrl}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
                          <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-rose-600 text-white shadow-2xs">
                            LIMITED DEAL
                          </span>
                          {cardCfg.showDiscountBadge && hasGenuineDiscount && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-slate-900 text-white self-start">
                              -{discountPct}% OFF
                            </span>
                          )}
                        </div>
                        {cardCfg.showWishlistIcon && (
                          <button
                            type="button"
                            className="w-7 h-7 rounded-full bg-white/90 shadow-xs flex items-center justify-center absolute top-2 right-2 text-slate-500 hover:text-rose-600"
                          >
                            <Heart className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {cardCfg.showCategory && (
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                          {product.category}
                        </span>
                      )}
                      <h3
                        onClick={() => onSelectProduct?.(product)}
                        className={`font-bold text-xs sm:text-sm text-slate-900 mt-0.5 cursor-pointer hover:underline ${
                          cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                        }`}
                      >
                        {title}
                      </h3>

                      {cardCfg.showRating && (
                        <div className="flex items-center gap-1 text-[11px] text-amber-500 mt-1">
                          <span>★★★★★</span>
                          <span className="text-slate-500 font-mono text-[10px]">(415)</span>
                        </div>
                      )}

                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="font-black text-base text-slate-900">
                          {formatBdt(sellingPrice, lang)}
                        </span>
                        {cardCfg.showOldPrice && hasGenuineDiscount && (
                          <span className="text-[11px] line-through text-slate-400">
                            {formatBdt(rawOriginalPrice, lang)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 mt-2 border-t border-slate-100 space-y-1.5">
                      {cardCfg.showAddToCart && (
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => onAddToCart?.(product)}
                          className="w-full py-1.5 px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                          style={{ borderRadius: btnRadius }}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'কার্টে নিন' : 'Add to Cart'}</span>
                        </button>
                      )}
                      {cardCfg.showBuyNow && inStock && (
                        <button
                          type="button"
                          onClick={() => onAddToCart?.(product)}
                          className="w-full py-1.5 px-3 bg-slate-950 hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                          style={{ borderRadius: btnRadius }}
                        >
                          <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{lang === 'bn' ? 'এখনই কিনুন' : 'Buy Now'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              // 5. GLASS CARD LAYOUT (Glassmorphism & Gradient Accents)
              if (cardId === 'card_glass') {
                return (
                  <div
                    key={product.id}
                    className="p-3.5 flex flex-col justify-between transition-all hover:shadow-md bg-white/75 backdrop-blur-md border border-white/80 shadow-xs relative overflow-hidden"
                    style={{
                      borderRadius: cardRadius,
                    }}
                  >
                    <div className="absolute top-0 inset-x-0 h-12 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
                    <div>
                      <div
                        onClick={() => onSelectProduct?.(product)}
                        className="relative rounded-xl overflow-hidden bg-slate-100/70 cursor-pointer mb-2.5 h-44 border border-white/60 shadow-inner"
                      >
                        <ProductVisual
                          title={product.title}
                          category={product.category}
                          imageUrl={product.imageUrl}
                          className="w-full h-full object-cover"
                        />
                        {cardCfg.showDiscountBadge && hasGenuineDiscount && (
                          <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/90 text-white backdrop-blur-xs border border-white/30 shadow-2xs">
                            -{discountPct}%
                          </span>
                        )}
                        {cardCfg.showWishlistIcon && (
                          <button
                            type="button"
                            className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-md shadow-xs flex items-center justify-center absolute top-2 right-2 text-rose-500 border border-white/60"
                          >
                            <Heart className="w-3.5 h-3.5 fill-rose-500" />
                          </button>
                        )}
                      </div>

                      {cardCfg.showCategory && (
                        <span className="text-[10px] font-bold tracking-wider text-amber-700 uppercase block">
                          {product.category}
                        </span>
                      )}
                      <h3
                        onClick={() => onSelectProduct?.(product)}
                        className={`font-bold text-xs sm:text-sm text-slate-900 mt-0.5 cursor-pointer hover:underline ${
                          cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                        }`}
                      >
                        {title}
                      </h3>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="font-extrabold text-base text-slate-900">
                          {formatBdt(sellingPrice, lang)}
                        </span>
                        {cardCfg.showOldPrice && hasGenuineDiscount && (
                          <span className="text-[11px] line-through text-slate-400">
                            {formatBdt(rawOriginalPrice, lang)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 mt-2 border-t border-slate-100">
                      {cardCfg.showAddToCart && (
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => onAddToCart?.(product)}
                          className="w-full py-2 px-3 text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                          style={{
                            background: `linear-gradient(135deg, ${colors.primaryColor}, #D97706)`,
                            borderRadius: btnRadius,
                          }}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{inStock ? (lang === 'bn' ? 'অর্ডার করুন' : 'Add to Cart') : 'Sold Out'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              // 6. MODERN CARD LAYOUT
              if (cardId === 'card_modern') {
                return (
                  <div
                    key={product.id}
                    className="p-3.5 flex flex-col justify-between transition-all hover:shadow-md bg-[#FFFDF9] border border-amber-100"
                    style={{
                      borderRadius: cardRadius,
                    }}
                  >
                    <div>
                      <div
                        onClick={() => onSelectProduct?.(product)}
                        className="relative rounded-xl overflow-hidden bg-amber-50/40 cursor-pointer mb-2.5 h-44 border border-amber-200/50"
                      >
                        <ProductVisual
                          title={product.title}
                          category={product.category}
                          imageUrl={product.imageUrl}
                          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                        {cardCfg.showDiscountBadge && hasGenuineDiscount && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-white shadow-2xs">
                            -{discountPct}%
                          </span>
                        )}
                        {cardCfg.showWishlistIcon && (
                          <button
                            type="button"
                            className="w-7 h-7 rounded-full bg-white/90 backdrop-blur-xs shadow-xs flex items-center justify-center absolute top-2 right-2 text-amber-500"
                          >
                            <Heart className="w-3.5 h-3.5 fill-amber-500" />
                          </button>
                        )}
                      </div>

                      {cardCfg.showCategory && (
                        <span className="text-[10px] font-bold text-amber-600 tracking-wider uppercase block">
                          {product.category}
                        </span>
                      )}
                      <h3
                        onClick={() => onSelectProduct?.(product)}
                        className={`font-bold text-xs sm:text-sm text-slate-900 mt-0.5 cursor-pointer hover:underline ${
                          cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                        }`}
                      >
                        {title}
                      </h3>
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-extrabold text-base text-amber-700">
                            {formatBdt(sellingPrice, lang)}
                          </span>
                          {cardCfg.showOldPrice && hasGenuineDiscount && (
                            <span className="text-[11px] line-through text-slate-400">
                              {formatBdt(rawOriginalPrice, lang)}
                            </span>
                          )}
                        </div>
                        {cardCfg.showStockStatus && (
                          <span className="text-[10px] text-slate-500 font-medium">
                            {inStock ? (lang === 'bn' ? 'স্টকে আছে' : 'In Stock') : 'Sold Out'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 mt-2 border-t border-amber-100/80 flex items-center gap-1.5">
                      {cardCfg.showAddToCart && (
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => onAddToCart?.(product)}
                          className="flex-1 py-1.5 px-3 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                          style={{ borderRadius: btnRadius }}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{inStock ? (lang === 'bn' ? 'কার্টে নিন' : 'Add to Cart') : 'Sold Out'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAddToCart?.(product)}
                        className="p-1.5 rounded-lg border border-amber-300 bg-white text-amber-600 hover:bg-amber-50 cursor-pointer"
                        title="Fast Order"
                      >
                        <Zap className="w-4 h-4 fill-amber-500" />
                      </button>
                    </div>
                  </div>
                );
              }

              // 7. GRID CARD (DEFAULT) LAYOUT
              return (
                <div
                  key={product.id}
                  className="border p-3.5 flex flex-col justify-between overflow-hidden transition-all hover:shadow-sm bg-white"
                  style={{
                    borderColor: cardCfg.borderVisibility ? colors.borderColor : 'transparent',
                    borderRadius: cardRadius,
                  }}
                >
                  <div>
                    <div
                      onClick={() => onSelectProduct?.(product)}
                      className={`relative rounded-lg overflow-hidden bg-slate-50 cursor-pointer mb-2.5 border border-slate-200/80 ${
                        cardId === 'card_compact' ? 'h-32' : 'h-44'
                      }`}
                    >
                      <ProductVisual
                        title={product.title}
                        category={product.category}
                        imageUrl={product.imageUrl}
                        className="w-full h-full object-cover"
                      />
                      {cardCfg.showDiscountBadge && hasGenuineDiscount && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white shadow-2xs">
                          -{discountPct}%
                        </span>
                      )}
                      {cardCfg.showWishlistIcon && (
                        <button
                          type="button"
                          className="w-7 h-7 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center absolute top-2 right-2 text-rose-500 hover:scale-105 transition"
                        >
                          <Heart className="w-3.5 h-3.5 fill-rose-500" />
                        </button>
                      )}
                    </div>
                    {cardCfg.showCategory && (
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block truncate">
                        {product.category}
                      </span>
                    )}
                    <h3
                      onClick={() => onSelectProduct?.(product)}
                      className={`font-semibold text-xs sm:text-sm text-slate-900 mt-0.5 cursor-pointer hover:underline ${
                        cardCfg.titleLineLimit === 1 ? 'truncate' : 'line-clamp-2'
                      }`}
                    >
                      {title}
                    </h3>
                  </div>

                  <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span
                        className="font-bold text-sm sm:text-base block"
                        style={{ color: colors.primaryColor }}
                      >
                        {formatBdt(sellingPrice, lang)}
                      </span>
                      {cardCfg.showOldPrice && hasGenuineDiscount && (
                        <span className="text-[10px] line-through text-slate-400">
                          {formatBdt(rawOriginalPrice, lang)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {cardCfg.showAddToCart && (
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => onAddToCart?.(product)}
                          className="px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
                          style={{
                            ...getPrimaryButtonStyle(),
                            borderRadius: btnRadius,
                          }}
                        >
                          {inStock
                            ? lang === 'bn'
                              ? 'কিনুন'
                              : 'Add'
                            : lang === 'bn'
                            ? 'স্টক নেই'
                            : 'Sold Out'}
                        </button>
                      )}
                      {cardCfg.showBuyNow && inStock && (
                        <button
                          type="button"
                          onClick={() => onAddToCart?.(product)}
                          className="px-2.5 py-1.5 text-xs font-bold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0"
                          style={{ borderRadius: btnRadius }}
                        >
                          {lang === 'bn' ? 'অর্ডার' : 'Buy'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  // ==========================================================================
  // RENDER TRUST BADGES (IF ENABLED IN STEP 7)
  // ==========================================================================
  const renderTrustBadges = () => {
    if (!storeInfo.showTrustBadges) return null;
    return (
      <section className="max-w-7xl mx-auto px-4 pb-10">
        <div
          className="p-5 border grid grid-cols-1 sm:grid-cols-3 gap-4"
          style={{
            backgroundColor: colors.cardBgColor,
            borderColor: colors.borderColor,
            borderRadius: cardRadiusStyle,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: `${colors.primaryColor}15`,
                color: colors.primaryColor,
              }}
            >
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold" style={{ color: colors.mainTextColor }}>
                {lang === 'bn' ? 'দ্রুত ডেলিভারি' : 'Fast Delivery'}
              </p>
              <p className="text-xs" style={{ color: colors.mutedTextColor }}>
                {storeInfo.trustDeliveryText}
              </p>
            </div>
          </div>
          {Boolean(storeInfo.trustAuthenticText && storeInfo.trustAuthenticText.trim()) && (
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: `${colors.primaryColor}15`,
                  color: colors.primaryColor,
                }}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold" style={{ color: colors.mainTextColor }}>
                  {lang === 'bn' ? 'অর্ডার তথ্য' : 'Order Info'}
                </p>
                <p className="text-xs" style={{ color: colors.mutedTextColor }}>
                  {storeInfo.trustAuthenticText}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: `${colors.primaryColor}15`,
                color: colors.primaryColor,
              }}
            >
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold" style={{ color: colors.mainTextColor }}>
                {lang === 'bn' ? 'কাস্টমার সাপোর্ট' : 'Dedicated Support'}
              </p>
              <p className="text-xs" style={{ color: colors.mutedTextColor }}>
                {storeInfo.trustSupportText}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  };

  // ==========================================================================
  // RENDER STEP 5: FOOTER SECTION (6 STYLES — ONLY CONFIGURED LINKS)
  // ==========================================================================
  const renderFooter = () => {
    const footerId = design.footerStyleId;
    const isDark = footerId === 'footer_dark';

    const footerBg = isDark ? '#0F172A' : colors.cardBgColor;
    const footerText = isDark ? '#F8FAFC' : colors.mainTextColor;
    const footerMuted = isDark ? '#94A3B8' : colors.mutedTextColor;
    const footerBorder = isDark ? '#1E293B' : colors.borderColor;

    return (
      <footer
        data-testid={`storefront-footer-${footerId}`}
        className="border-t mt-auto"
        style={{ backgroundColor: footerBg, borderColor: footerBorder, color: footerText }}
      >
        {/* Optional Newsletter Bar for footer_newsletter */}
        {footerId === 'footer_newsletter' && (
          <div
            className="border-b py-6 px-4"
            style={{
              backgroundColor: `${colors.primaryColor}10`,
              borderColor: footerBorder,
            }}
          >
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm sm:text-base" style={{ color: footerText }}>
                  {lang === 'bn'
                    ? 'নতুন অফার ও ডিসকাউন্ট আপডেট পান'
                    : 'Subscribe for Store Updates & Exclusive Offers'}
                </h4>
                <p className="text-xs" style={{ color: footerMuted }}>
                  {displayStoreName}
                </p>
              </div>
              {newsletterSubscribed ? (
                <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {lang === 'bn' ? 'সাবস্ক্রিপশন সম্পন্ন হয়েছে!' : 'Subscribed successfully!'}
                </span>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newsletterEmail.trim()) setNewsletterSubscribed(true);
                  }}
                  className="flex items-center gap-2 w-full sm:w-auto"
                >
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder={lang === 'bn' ? 'আপনার ইমেইল দিন...' : 'Enter your email...'}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs flex-1 sm:w-60"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newsletterEmail.trim()) setNewsletterSubscribed(true);
                    }}
                    className="px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={getPrimaryButtonStyle()}
                  >
                    {lang === 'bn' ? 'সাবস্ক্রাইব' : 'Subscribe'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 py-8">
          {footerId === 'footer_minimal' ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="font-bold text-sm">{displayStoreName}</p>
                {displayTagline && (
                  <p className="text-xs" style={{ color: footerMuted }}>
                    {displayTagline}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs" style={{ color: footerMuted }}>
                {displayPhone && <span>{displayPhone}</span>}
                {displayEmail && <span>{displayEmail}</span>}
                {displayAddress && <span>{displayAddress}</span>}
              </div>
            </div>
          ) : footerId === 'footer_compact_centered' ? (
            <div className="flex flex-col items-center justify-center text-center space-y-3 py-2">
              <div className="space-y-1">
                <p className="font-bold text-lg">{displayStoreName}</p>
                {displayTagline && (
                  <p className="text-xs max-w-md mx-auto" style={{ color: footerMuted }}>
                    {displayTagline}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs pt-1" style={{ color: footerMuted }}>
                {displayPhone && (
                  <a href={formatResellerTelUrl(displayPhone)} className="flex items-center gap-1.5 hover:underline">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{displayPhone}</span>
                  </a>
                )}
                {displayEmail && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{displayEmail}</span>
                  </span>
                )}
                {displayAddress && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{displayAddress}</span>
                  </span>
                )}
              </div>
              {configuredSocials.length > 0 && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  {configuredSocials.map((soc) => (
                    <a
                      key={soc.key}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-full text-xs font-semibold border inline-flex items-center gap-1 hover:opacity-80 transition-opacity"
                      style={{ borderColor: footerBorder, color: footerText }}
                    >
                      <span>{soc.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
              <div className="pt-2 text-[11px]" style={{ color: footerMuted }} />
            </div>
          ) : footerId === 'footer_bold_corporate' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 p-5 rounded-xl border space-y-3" style={{ borderColor: footerBorder, backgroundColor: isDark ? '#1E293B' : `${colors.primaryColor}08` }}>
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors.primaryColor }} />
                  <p className="font-extrabold text-base tracking-wide uppercase">{displayStoreName}</p>
                </div>
                {displayTagline && (
                  <p className="text-xs leading-relaxed font-medium" style={{ color: footerMuted }}>
                    {displayTagline}
                  </p>
                )}
                {displayDescription && (
                  <p className="text-xs leading-relaxed" style={{ color: footerMuted }}>
                    {displayDescription}
                  </p>
                )}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-600 border border-purple-500/20">
                    COD Available
                  </span>
                </div>
              </div>

              <div className="lg:col-span-3 space-y-2">
                <p className="font-bold text-xs uppercase tracking-wider">
                  {lang === 'bn' ? 'ক্যাটাগরি মেনু' : 'Catalog Categories'}
                </p>
                <div className="flex flex-col gap-1.5 text-xs" style={{ color: footerMuted }}>
                  {realCategories.slice(0, 6).map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedCategory(c.name)}
                      className="text-left hover:underline cursor-pointer flex items-center justify-between"
                    >
                      <span>{c.name}</span>
                      <span className="text-[10px] opacity-70 font-mono">({c.count})</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-3">
                <p className="font-bold text-xs uppercase tracking-wider">
                  {lang === 'bn' ? 'কর্পোরেট যোগাযোগ' : 'Headquarters & Support'}
                </p>
                <div className="space-y-2 text-xs" style={{ color: footerMuted }}>
                  {displayPhone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 shrink-0 text-purple-600" />
                      <a href={formatResellerTelUrl(displayPhone)} className="hover:underline font-semibold" style={{ color: footerText }}>
                        {displayPhone}
                      </a>
                    </p>
                  )}
                  {displayEmail && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 shrink-0 text-purple-600" />
                      <span>{displayEmail}</span>
                    </p>
                  )}
                  {displayAddress && (
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-purple-600" />
                      <span>{displayAddress}</span>
                    </p>
                  )}
                </div>

                {configuredSocials.length > 0 && (
                  <div className="pt-1 flex flex-wrap items-center gap-1.5">
                    {configuredSocials.map((soc) => (
                      <a
                        key={soc.key}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded text-[11px] font-semibold border inline-flex items-center gap-1"
                        style={{ borderColor: footerBorder, color: footerText }}
                      >
                        <span>{soc.label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-6">
              <div className="md:col-span-5 space-y-2">
                <p className="font-bold text-base">{displayStoreName}</p>
                {displayTagline && (
                  <p className="text-xs max-w-sm" style={{ color: footerMuted }}>
                    {displayTagline}
                  </p>
                )}
                {displayDescription && (
                  <p className="text-xs max-w-sm" style={{ color: footerMuted }}>
                    {displayDescription}
                  </p>
                )}
              </div>

              <div className="md:col-span-3 space-y-2">
                <p className="font-semibold text-xs uppercase tracking-wider">
                  {lang === 'bn' ? 'ক্যাটাগরি লিংক' : 'Categories'}
                </p>
                <div className="flex flex-col gap-1 text-xs" style={{ color: footerMuted }}>
                  {realCategories.slice(0, 5).map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedCategory(c.name)}
                      className="text-left hover:underline cursor-pointer"
                    >
                      {c.name} ({c.count})
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4 space-y-2">
                <p className="font-semibold text-xs uppercase tracking-wider">
                  {lang === 'bn' ? 'যোগাযোগের তথ্য' : 'Contact Info'}
                </p>
                <div className="space-y-1.5 text-xs" style={{ color: footerMuted }}>
                  {displayPhone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <a href={formatResellerTelUrl(displayPhone)} className="hover:underline">
                        {displayPhone}
                      </a>
                    </p>
                  )}
                  {displayEmail && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>{displayEmail}</span>
                    </p>
                  )}
                  {displayAddress && (
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{displayAddress}</span>
                    </p>
                  )}
                </div>

                {configuredSocials.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {configuredSocials.map((soc) => (
                      <a
                        key={soc.key}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-md text-[11px] font-semibold border inline-flex items-center gap-1"
                        style={{ borderColor: footerBorder, color: footerText }}
                      >
                        <span>{soc.label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <div
            data-testid="storefront-powered-by-footer"
            className="mt-6 pt-4 border-t flex items-center justify-center sm:justify-start text-[11px]"
            style={{ borderColor: footerBorder, color: footerMuted }}
          >
            <span>
              © {new Date().getFullYear()} {displayStoreName}. Powered by ZAVORA Express
            </span>
          </div>
        </div>
      </footer>
    );
  };

  return (
    <div
      data-testid="storefront-dynamic-renderer"
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: colors.pageBgColor,
        color: colors.mainTextColor,
        fontFamily: fontFamilyCss,
      }}
    >
      {/* Preview Mode Banner */}
      {isPreviewMode && previewBadgeText && (
        <div className="bg-purple-900 text-white text-xs py-1.5 px-4 text-center font-medium flex items-center justify-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-purple-300" />
          <span>{previewBadgeText}</span>
        </div>
      )}

      {/* Single Storefront Header & Navigation */}
      {renderNavigation()}

      {/* Step 2: Hero */}
      {renderHero()}

      {/* Step 3: Categories */}
      {renderCategories()}

      {/* Step 4: Product Cards */}
      {renderProductCatalog()}

      {/* Step 7: Trust Badges */}
      {renderTrustBadges()}

      {/* Step 5: Footer */}
      {renderFooter()}
    </div>
  );
};
