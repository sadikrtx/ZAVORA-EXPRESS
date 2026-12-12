import React, { useState, useEffect, useMemo } from 'react';
import {
  Phone,
  ShoppingCart,
  CheckCircle2,
  ArrowRight,
  Check,
  Star,
  Sparkles,
  MessageCircle,
  ShieldCheck,
  Truck,
  Package,
  AlertCircle,
  Edit3,
  Image as ImageIcon,
  Clock,
} from 'lucide-react';
import {
  LandingPageTemplate01Config,
  LandingPageSectionId,
  LandingPageCtaConfig,
  LandingPageImageConfig,
  SelectableProductCardItem,
  calculateTemplate01OrderTotals,
  calculateAnnouncementCountdown,
  toBanglaDigits,
} from '../utils/landingPageTemplate01';

export interface LandingPageOrderFormPayload {
  customerName: string;
  customerPhone: string;
  alternativePhone?: string;
  district?: string;
  thanaArea?: string;
  customerAddress: string;
  deliveryArea: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA';
  paymentMethod: 'COD' | 'BKASH' | 'NAGAD';
  quantity: number;
  unitPrice: number;
  subtotalAmount: number;
  discountAmount: number;
  deliveryCharge: number;
  totalAmount: number;
  productId: string;
  productName: string;
  selectedItems: Array<{
    cardId: string;
    productId: string;
    name: string;
    variantLabel: string;
    unitPrice: number;
    quantity: number;
  }>;
  notes?: string;
}

interface LandingPageTemplate01RendererProps {
  config: LandingPageTemplate01Config;
  products?: Array<any>;
  viewMode?: 'MOBILE' | 'TABLET' | 'DESKTOP';
  isEditorPreview?: boolean;
  selectedSectionId?: LandingPageSectionId | null;
  onSelectSection?: (sectionId: LandingPageSectionId) => void;
  onOrderSubmit?: (payload: LandingPageOrderFormPayload) => Promise<void> | void;
  onOpenCheckoutModal?: () => void;
  onOpenProductDetails?: () => void;
  storeName?: string;
  storeLogo?: string;
}

export const LandingPageTemplate01Renderer: React.FC<LandingPageTemplate01RendererProps> = ({
  config,
  products = [],
  viewMode = 'DESKTOP',
  isEditorPreview = false,
  selectedSectionId = null,
  onSelectSection,
  onOrderSubmit,
  onOpenCheckoutModal,
  onOpenProductDetails,
  storeName,
}) => {
  // Showcase active image index (when multiple product showcase images are provided)
  const [activeShowcaseImgIdx, setActiveShowcaseImgIdx] = useState(0);

  // Live ticking state for Promotional Announcement Bar Countdown Timer
  const [timerStartMs, setTimerStartMs] = useState<number>(() => Date.now());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const freshNow = Date.now();
    setTimerStartMs(freshNow);
    setNowMs(freshNow);
  }, [
    config.announcementBar?.timerMode,
    config.announcementBar?.timerDays,
    config.announcementBar?.timerHours,
    config.announcementBar?.timerMinutes,
    config.announcementBar?.timerTargetIso,
  ]);

  useEffect(() => {
    if (!config.announcementBar?.enabled || !config.announcementBar?.showCountdownTimer) {
      return;
    }
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [config.announcementBar?.enabled, config.announcementBar?.showCountdownTimer]);

  // Product Selection State (connected to Section 5 "Your Products" & Section 6 Order Form)
  const enabledProductCards = useMemo(
    () =>
      (config.productSelectionSection?.productCards || []).filter(
        (c) => c.enabled !== false
      ),
    [config.productSelectionSection?.productCards]
  );

  const [selectedCardIds, setSelectedCardIds] = useState<string[]>(() => {
    const firstId = enabledProductCards[0]?.id;
    return firstId ? [firstId] : [];
  });

  const [cardQuantities, setCardQuantities] = useState<Record<string, number>>({});

  // Sync selectedCardIds if productCards list changes
  useEffect(() => {
    if (enabledProductCards.length === 0) return;
    setSelectedCardIds((prev) => {
      const valid = prev.filter((id) => enabledProductCards.some((c) => c.id === id));
      return valid.length > 0 ? valid : [enabledProductCards[0].id];
    });
  }, [enabledProductCards]);

  const getCardQty = (cardId: string) => Math.max(1, cardQuantities[cardId] || 1);

  const handleSelectProductCard = (card: SelectableProductCardItem) => {
    const mode = config.productSelectionSection?.selectionMode || 'SINGLE';
    if (mode === 'SINGLE') {
      setSelectedCardIds([card.id]);
    } else {
      setSelectedCardIds((prev) => {
        if (prev.includes(card.id)) {
          if (prev.length <= 1) return prev; // keep at least 1 selected
          return prev.filter((id) => id !== card.id);
        }
        return [...prev, card.id];
      });
    }
  };

  const handleCardQtyDelta = (cardId: string, delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCardQuantities((prev) => ({
      ...prev,
      [cardId]: Math.max(1, (prev[cardId] || 1) + delta),
    }));
  };

  // Order Form Customer Input State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [alternativePhone, setAlternativePhone] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [thanaArea, setThanaArea] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'INSIDE_DHAKA' | 'OUTSIDE_DHAKA'>('INSIDE_DHAKA');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BKASH' | 'NAGAD'>('COD');
  const [notes, setNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  const [isClientMobile, setIsClientMobile] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return false;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsClientMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobileLayout =
    viewMode === 'MOBILE' ||
    (!isEditorPreview && isClientMobile) ||
    (viewMode !== 'DESKTOP' && isClientMobile);

  // Calculate Order Summary Dynamically from Selected Product Cards & Delivery Offer Rules
  const selectedItemsForCalculation = useMemo(() => {
    if (enabledProductCards.length > 0) {
      const chosen = enabledProductCards.filter((c) => selectedCardIds.includes(c.id));
      const activeList = chosen.length > 0 ? chosen : [enabledProductCards[0]];
      return activeList.map((card) => ({
        card,
        quantity: getCardQty(card.id),
      }));
    }
    // Fallback if no product cards exist
    const fallbackCard: SelectableProductCardItem = {
      id: 'fallback-default',
      enabled: true,
      linkedMarketplaceProductId: config.connectedProductId,
      name: config.connectedProductName || 'গরুর কিমার ঝালমুড়ি মসলা - ১ কেজি',
      variantLabel: '১ কেজি',
      price: config.priceBanner.discountedPrice || config.connectedProductPrice || 1190,
      originalPrice: config.priceBanner.originalPrice || 1400,
      thumbnailUrl: config.connectedProductImage || config.heroImage.image.desktopUrl,
      freeDeliveryEligible: true,
    };
    return [{ card: fallbackCard, quantity: getCardQty('fallback-default') }];
  }, [
    enabledProductCards,
    selectedCardIds,
    cardQuantities,
    config.connectedProductId,
    config.connectedProductName,
    config.connectedProductPrice,
    config.connectedProductImage,
    config.priceBanner.discountedPrice,
    config.priceBanner.originalPrice,
    config.heroImage.image.desktopUrl,
  ]);

  const effectiveDeliveryRules = useMemo(() => {
    const selRules = config.productSelectionSection?.deliveryRules;
    return {
      insideDhakaCharge:
        selRules?.insideDhakaCharge ?? config.orderFormSection?.insideDhakaCharge ?? 70,
      outsideDhakaCharge:
        selRules?.outsideDhakaCharge ?? config.orderFormSection?.outsideDhakaCharge ?? 130,
      enableFreeDeliveryOnEligibleItem: selRules?.enableFreeDeliveryOnEligibleItem ?? true,
      freeDeliveryMinQuantity: selRules?.freeDeliveryMinQuantity ?? 0,
      freeDeliveryMinAmountBdt: selRules?.freeDeliveryMinAmountBdt ?? 0,
      promotionalDiscountBdt: selRules?.promotionalDiscountBdt ?? 0,
    };
  }, [config.productSelectionSection?.deliveryRules, config.orderFormSection]);

  const orderTotals = useMemo(
    () =>
      calculateTemplate01OrderTotals({
        selectedItems: selectedItemsForCalculation,
        deliveryArea,
        deliveryRules: effectiveDeliveryRules,
      }),
    [selectedItemsForCalculation, deliveryArea, effectiveDeliveryRules]
  );

  const getResponsiveImageUrl = (img: LandingPageImageConfig): string => {
    if (isMobileLayout && img.mobileUrl && img.mobileUrl.trim().length > 0) {
      return img.mobileUrl;
    }
    return img.desktopUrl;
  };

  const getAspectRatioClass = (ratio: LandingPageImageConfig['aspectRatio']): string => {
    switch (ratio) {
      case '1:1':
        return 'aspect-square';
      case '4:3':
        return 'aspect-[4/3]';
      case '3:4':
        return 'aspect-[3/4]';
      case '16:9':
        return 'aspect-video';
      default:
        return '';
    }
  };

  const handleCtaTrigger = (cta: LandingPageCtaConfig, e: React.MouseEvent) => {
    if (isEditorPreview) {
      e.preventDefault();
      return;
    }
    if (cta.destination === 'SCROLL_TO_ORDER') {
      e.preventDefault();
      const target =
        document.getElementById('lp-template01-order-header') ||
        document.getElementById('lp-template01-product-selection') ||
        document.getElementById('lp-template01-order-form');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (cta.destination === 'GO_TO_CHECKOUT') {
      e.preventDefault();
      if (onOpenCheckoutModal) {
        onOpenCheckoutModal();
      } else {
        const el = document.getElementById('lp-template01-order-form');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (cta.destination === 'OPEN_PRODUCT_DETAILS') {
      e.preventDefault();
      if (onOpenProductDetails) {
        onOpenProductDetails();
      }
    }
  };

  const renderCtaButton = (cta: LandingPageCtaConfig, testId: string) => {
    const shadowClass =
      cta.shadowIntensity === 'lg'
        ? 'shadow-[0_6px_18px_rgba(0,0,0,0.28)]'
        : cta.shadowIntensity === 'md'
          ? 'shadow-md'
          : cta.shadowIntensity === 'sm'
            ? 'shadow-sm'
            : '';

    const content = (
      <button
        type="button"
        data-testid={testId}
        onClick={(e) => handleCtaTrigger(cta, e)}
        style={{
          backgroundColor: cta.backgroundColor,
          color: cta.textColor,
          borderColor: cta.borderColor || '#FFFFFF',
          borderRadius: `${cta.borderRadiusPx}px`,
        }}
        className={`inline-flex items-center justify-center w-full sm:w-auto max-w-full px-5 sm:px-8 py-3 font-bold text-sm sm:text-base md:text-lg border-[2.5px] transition-transform active:scale-95 hover:brightness-105 cursor-pointer text-center break-words ${shadowClass}`}
      >
        <span>{cta.label}</span>
      </button>
    );

    if (!isEditorPreview && cta.destination === 'EXTERNAL_URL' && cta.externalUrl) {
      return (
        <a
          href={cta.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            backgroundColor: cta.backgroundColor,
            color: cta.textColor,
            borderColor: cta.borderColor || '#FFFFFF',
            borderRadius: `${cta.borderRadiusPx}px`,
          }}
          className={`inline-flex items-center justify-center w-full sm:w-auto max-w-full px-5 sm:px-8 py-3 font-bold text-sm sm:text-base md:text-lg border-[2.5px] transition-transform active:scale-95 hover:brightness-105 text-center break-words ${shadowClass}`}
        >
          <span>{cta.label}</span>
        </a>
      );
    }

    return content;
  };

  const renderBenefitIcon = (iconType: 'ARROW_RIGHT' | 'CHECK' | 'STAR' | 'SPARKLE') => {
    switch (iconType) {
      case 'CHECK':
        return <Check className="w-4 h-4 stroke-[3]" />;
      case 'STAR':
        return <Star className="w-4 h-4 fill-current" />;
      case 'SPARKLE':
        return <Sparkles className="w-4 h-4" />;
      case 'ARROW_RIGHT':
      default:
        return <ArrowRight className="w-4 h-4 stroke-[3]" />;
    }
  };

  const renderSectionWrapper = (
    sectionId: LandingPageSectionId,
    _label: string,
    children: React.ReactNode
  ) => {
    if (sectionId !== 'orderFormSection' && config.sectionVisibility?.[sectionId] === false) {
      return null;
    }

    return (
      <div
        key={sectionId}
        data-testid={`lp-section-${sectionId}`}
        onClick={(e) => {
          if (isEditorPreview && onSelectSection) {
            e.stopPropagation();
            onSelectSection(sectionId);
          }
        }}
        className="relative"
      >
        {children}
      </div>
    );
  };

  // Individual Section Renderers
  const renderSection = (sectionId: LandingPageSectionId) => {
    switch (sectionId) {
      case 'announcementBar': {
        const bar = config.announcementBar;
        if (!bar?.enabled) return null;

        const showText = bar.showAnnouncementText !== false;
        const showTimer = Boolean(bar.showCountdownTimer);
        if (!showText && !showTimer && !isEditorPreview) return null;

        const showDays = bar.showTimerDays !== false;
        const countdown = calculateAnnouncementCountdown({
          timerMode: bar.timerMode || 'DURATION',
          showTimerDays: showDays,
          timerDays: bar.timerDays ?? 3,
          timerHours: bar.timerHours ?? 5,
          timerMinutes: bar.timerMinutes ?? 45,
          timerSeconds: bar.timerSeconds ?? 0,
          timerTargetIso: bar.timerTargetIso,
          referenceStartMs: timerStartMs,
          nowMs,
        });
        const isBn = (bar.timerNumberLanguage || 'BN') === 'BN';
        const formatted = isBn ? countdown.formattedBn : countdown.formattedEn;
        const unitLabels = isBn
          ? { days: 'দিন', hours: 'ঘণ্টা', minutes: 'মিনিট', seconds: 'সেকেন্ড' }
          : { days: 'Days', hours: 'Hours', minutes: 'Min', seconds: 'Sec' };
        const boxBg = bar.timerBoxBgColor || '#8B0015';
        const boxText = bar.timerBoxTextColor || '#FACC15';

        const visibleUnits = showDays
          ? [
              { val: formatted.days, label: unitLabels.days, key: 'd' },
              { val: formatted.hours, label: unitLabels.hours, key: 'h' },
              { val: formatted.minutes, label: unitLabels.minutes, key: 'm' },
              { val: formatted.seconds, label: unitLabels.seconds, key: 's' },
            ]
          : [
              { val: formatted.hours, label: unitLabels.hours, key: 'h' },
              { val: formatted.minutes, label: unitLabels.minutes, key: 'm' },
              { val: formatted.seconds, label: unitLabels.seconds, key: 's' },
            ];

        return renderSectionWrapper(
          'announcementBar',
          '1. Announcement Bar',
          <div
            style={{ backgroundColor: bar.backgroundColor }}
            className="w-full py-3 px-4 text-center shadow-sm space-y-2"
          >
            {showText && (
              <p
                data-testid="lp-announcement-promo-text"
                className="text-sm sm:text-base md:text-lg font-extrabold leading-snug tracking-tight"
              >
                <span style={{ color: bar.textColor }}>{bar.text} </span>
                {bar.highlightedText && (
                  <span style={{ color: bar.highlightColor }}>{bar.highlightedText}</span>
                )}
              </p>
            )}

            {showTimer && (
              <div className="space-y-1">
                <div
                  data-testid="lp-announcement-countdown-timer"
                  className="flex flex-wrap items-center justify-center gap-2 pt-0.5"
                >
                  {bar.timerPrefixText && !countdown.isExpired && (
                    <span
                      style={{ color: bar.textColor }}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold opacity-95"
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{bar.timerPrefixText}</span>
                    </span>
                  )}

                  {countdown.isExpired ? (
                    <span
                      style={{ backgroundColor: boxBg, color: boxText }}
                      className="px-3 py-1 rounded-lg text-xs sm:text-sm font-extrabold border border-white/20"
                    >
                      {bar.timerExpiredText ||
                        (isBn ? 'অফারটির সময় শেষ হয়েছে!' : 'Offer has expired!')}
                    </span>
                  ) : (
                    <div className="inline-flex items-center gap-1 sm:gap-1.5">
                      {visibleUnits.map((unit, idx) => (
                        <React.Fragment key={unit.key}>
                          <div
                            data-testid={`lp-timer-unit-${unit.key}`}
                            style={{ backgroundColor: boxBg, color: boxText }}
                            className="min-w-[46px] sm:min-w-[54px] px-2 py-1 rounded-lg border border-white/20 shadow-xs flex flex-col items-center justify-center leading-tight"
                          >
                            <span className="text-xs sm:text-sm font-black tracking-tight tabular-nums">
                              {unit.val}
                            </span>
                            <span
                              style={{ color: bar.textColor }}
                              className="text-[9px] sm:text-[10px] font-bold opacity-90"
                            >
                              {unit.label}
                            </span>
                          </div>
                          {idx < visibleUnits.length - 1 && (
                            <span
                              style={{ color: bar.highlightColor || '#FACC15' }}
                              className="text-xs sm:text-sm font-black select-none"
                            >
                              :
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                {bar.timerSubtitleText && (
                  <p
                    data-testid="lp-announcement-timer-subtitle"
                    style={{ color: bar.textColor }}
                    className="text-[11px] sm:text-xs font-semibold opacity-90"
                  >
                    {bar.timerSubtitleText}
                  </p>
                )}
              </div>
            )}

            {!showText && !showTimer && isEditorPreview && (
              <p
                style={{ color: bar.textColor }}
                className="text-xs font-semibold opacity-75 italic"
              >
                {isBn
                  ? 'অ্যানাউন্সমেন্ট টেক্সট ও টাইমার উভয়ই বন্ধ আছে'
                  : 'Announcement text and timer are both disabled'}
              </p>
            )}
          </div>
        );
      }

      case 'mainHeadline': {
        const hl = config.mainHeadline;
        if (!hl?.enabled) return null;
        const sizeClass =
          hl.fontSizeScale === 'xl'
            ? isMobileLayout
              ? 'text-2xl leading-[1.35]'
              : 'text-2xl sm:text-3xl md:text-4xl leading-[1.3]'
            : hl.fontSizeScale === 'lg'
              ? 'text-xl sm:text-2xl md:text-3xl leading-[1.35]'
              : 'text-lg sm:text-xl md:text-2xl leading-[1.4]';
        const alignClass =
          hl.alignment === 'left'
            ? 'text-left'
            : hl.alignment === 'right'
              ? 'text-right'
              : 'text-center';

        return renderSectionWrapper(
          'mainHeadline',
          '1B. Main Headline',
          <div className={`w-full px-4 pt-4 pb-3 bg-white ${alignClass}`}>
            <h1 className={`font-extrabold tracking-tight ${sizeClass} max-w-3xl mx-auto`}>
              {hl.coloredPrefix && (
                <span style={{ color: hl.prefixColor }}>{hl.coloredPrefix} </span>
              )}
              {hl.allowLineBreakAfterPrefix && <br />}
              <span style={{ color: hl.mainTextColor }}>{hl.mainText}</span>
            </h1>
            {hl.subtitle && hl.subtitle.trim().length > 0 && (
              <p
                style={{ color: hl.subtitleColor || '#475569' }}
                className="mt-2 text-sm sm:text-base md:text-lg font-medium leading-relaxed max-w-2xl mx-auto px-2"
              >
                {hl.subtitle}
              </p>
            )}
          </div>
        );
      }

      case 'heroImage': {
        const hero = config.heroImage;
        if (!hero?.enabled) return null;
        const imageUrl = getResponsiveImageUrl(hero.image);
        const aspectClass = getAspectRatioClass(hero.image.aspectRatio);

        const heroMaskRadius =
          hero.image.maskType === 'sharp'
            ? '0px'
            : hero.image.maskType === 'curved'
              ? '24px'
              : hero.image.borderRadiusPx && hero.image.borderRadiusPx > 0
                ? `${hero.image.borderRadiusPx}px`
                : '12px';

        return renderSectionWrapper(
          'heroImage',
          '1C. Hero Product Image',
          <div className="w-full bg-white px-2.5 sm:px-3 py-1">
            <div
              className={`relative w-full max-w-2xl mx-auto overflow-hidden bg-slate-100 ${aspectClass}`}
              style={{
                borderRadius: heroMaskRadius,
                border:
                  hero.image.borderWidthPx && hero.image.borderWidthPx > 0
                    ? `${hero.image.borderWidthPx}px solid ${hero.image.borderColor || '#FF6B00'}`
                    : undefined,
                maxHeight: hero.image.customHeightPx
                  ? `${hero.image.customHeightPx}px`
                  : isMobileLayout
                    ? '260px'
                    : '380px',
              }}
            >
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={hero.image.altText || 'Product Hero Image'}
                  style={{
                    objectFit: hero.image.objectFit || 'cover',
                    objectPosition: hero.image.objectPosition || 'center',
                  }}
                  className="w-full h-full block"
                />
              ) : (
                <div className="w-full h-56 flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-4 text-center">
                  <Package className="w-10 h-10 mb-1.5 stroke-[1.5]" />
                  <span className="text-xs font-semibold">No Hero Image Selected</span>
                </div>
              )}

              {/* Optional Red Brush Overlay Badge ("কি খাবেন নাকি?") */}
              {hero.showOverlayBadge && hero.overlayBadgeText && (
                <div
                  className={`absolute top-3 right-3 max-w-[58%] rounded-xl shadow-md transform -rotate-1 ${
                    isMobileLayout ? 'px-3 py-1.5' : 'px-4 py-2'
                  }`}
                  style={{
                    backgroundColor: hero.overlayBadgeBgColor || '#E60000',
                    color: hero.overlayBadgeTextColor || '#FFFFFF',
                  }}
                >
                  <p
                    className={`font-black tracking-tight leading-tight ${
                      isMobileLayout ? 'text-sm' : 'text-lg md:text-xl'
                    }`}
                  >
                    {hero.overlayBadgeText}
                  </p>
                  {hero.overlayBadgeUnderline && (
                    <svg
                      viewBox="0 0 200 12"
                      className="w-full h-2 mt-0.5 overflow-visible"
                      fill="none"
                    >
                      <path
                        d="M3 8C55 3 145 3 197 7"
                        stroke={hero.overlayBadgeTextColor || '#FFFFFF'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </div>
              )}

              {/* Optional Floating Contact Pill ("📞 01600086210") */}
              {hero.showFloatingContact && hero.floatingContactPhone && (
                <a
                  href={isEditorPreview ? '#!' : `tel:${hero.floatingContactPhone}`}
                  onClick={(e) => {
                    if (isEditorPreview) e.preventDefault();
                  }}
                  style={{
                    backgroundColor: hero.floatingContactBgColor || '#D90000',
                    color: hero.floatingContactTextColor || '#FFFFFF',
                  }}
                  className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg font-bold shadow-md tracking-wide hover:brightness-110 transition-all ${
                    isMobileLayout ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-black/25 flex items-center justify-center shrink-0">
                    <Phone className="w-3 h-3 fill-current" />
                  </span>
                  <span>{hero.floatingContactPhone}</span>
                </a>
              )}
            </div>
          </div>
        );
      }

      case 'productHighlight': {
        const ph = config.productHighlight;
        if (!ph?.enabled) return null;
        const alignClass =
          ph.alignment === 'left'
            ? 'text-left'
            : ph.alignment === 'right'
              ? 'text-right'
              : 'text-center';
        const sizeClass =
          ph.fontSize === 'xl'
            ? 'text-xl sm:text-2xl'
            : ph.fontSize === 'lg'
              ? 'text-lg sm:text-xl'
              : 'text-base sm:text-lg';

        return renderSectionWrapper(
          'productHighlight',
          '1D/1E. Highlight & Info',
          <div className={`w-full px-4 pt-4 pb-2 bg-white ${alignClass}`}>
            <div className="max-w-2xl mx-auto">
              <div
                style={{
                  backgroundColor: ph.showBackgroundHighlight ? ph.backgroundColor : 'transparent',
                  color: ph.textColor,
                }}
                className={`inline-block font-extrabold tracking-tight ${sizeClass} ${
                  ph.showBackgroundHighlight ? 'px-4 py-1.5 rounded-lg shadow-xs' : ''
                }`}
              >
                {ph.validityText}
              </div>

              {ph.descriptionText && ph.descriptionText.trim().length > 0 && (
                <div className="mt-3">
                  {ph.descriptionText.includes('\n') ? (
                    <div className="bg-slate-50/90 border border-slate-200/90 rounded-xl p-3.5 sm:p-4 text-left shadow-2xs">
                      <div className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>প্রোডাক্টের প্রধান বৈশিষ্ট্য ও বিবরণ</span>
                      </div>
                      <ul className="space-y-2">
                        {ph.descriptionText
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((line, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-slate-800"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0 mt-1.5" />
                              <span className="leading-snug">{line.replace(/^[-•*]\s*/, '')}</span>
                            </li>
                          ))}
                      </ul>
                      {ph.highlightedWords && (
                        <div
                          style={{ color: ph.highlightedWordsColor }}
                          className="mt-2.5 pt-2 border-t border-slate-200 text-xs font-bold"
                        >
                          {ph.highlightedWords}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p
                      style={{ color: ph.descriptionTextColor }}
                      className="mt-2 text-sm sm:text-base font-medium leading-relaxed whitespace-pre-line"
                    >
                      {ph.descriptionText}{' '}
                      {ph.highlightedWords && (
                        <span
                          style={{ color: ph.highlightedWordsColor }}
                          className="font-bold underline decoration-dotted"
                        >
                          {ph.highlightedWords}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'heroCta': {
        return renderSectionWrapper(
          'heroCta',
          '1F. Hero CTA Button',
          <div className="w-full px-4 py-4 bg-white text-center">
            {renderCtaButton(config.heroCta, 'lp-hero-cta-btn')}
          </div>
        );
      }

      case 'priceBanner': {
        const pb = config.priceBanner;
        if (!pb?.enabled) return null;
        return renderSectionWrapper(
          'priceBanner',
          '1G. Price & Discount Banner',
          <div
            style={{ backgroundColor: pb.backgroundColor }}
            className="w-full px-4 py-10 sm:py-14 text-center"
          >
            <div className="max-w-3xl mx-auto space-y-6 sm:space-y-7">
              {/* Regular Price Line with Red Diagonal Cross Strikethrough */}
              <div className="text-lg sm:text-2xl md:text-3xl font-extrabold leading-snug px-1">
                <span style={{ color: pb.regularTextColor }}>{pb.regularPricePrefixText} </span>
                <span
                  className="relative inline-block px-1.5 font-black whitespace-nowrap"
                  style={{ color: pb.regularTextColor }}
                >
                  {pb.regularPriceValueText}
                  {pb.showRedCrossStrikethrough && (
                    <svg
                      data-testid="lp-regular-price-animated-cross"
                      viewBox="0 0 120 40"
                      className="lp-animated-cross-svg absolute inset-0 w-full h-full pointer-events-none overflow-visible drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                      preserveAspectRatio="none"
                    >
                      <line
                        x1="0"
                        y1="36"
                        x2="120"
                        y2="4"
                        stroke="#FF1E1E"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        className="lp-animated-cross-line-1"
                      />
                      <line
                        x1="0"
                        y1="4"
                        x2="120"
                        y2="36"
                        stroke="#FF1E1E"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        className="lp-animated-cross-line-2"
                      />
                    </svg>
                  )}
                </span>
              </div>

              {/* Discounted Price Line with Yellow Highlight & Double Underline */}
              <div className="text-xl sm:text-3xl md:text-4xl font-extrabold leading-snug pt-1 px-1">
                <span style={{ color: pb.regularTextColor }}>{pb.discountedPricePrefixText} </span>
                <span
                  className="relative inline-block font-black pb-2 whitespace-nowrap"
                  style={{ color: pb.discountedPriceHighlightColor }}
                >
                  {pb.discountedPriceValueText}
                  {pb.showDecorativeYellowUnderline && (
                    <svg
                      viewBox="0 0 220 18"
                      className="absolute left-0 -bottom-1 w-full h-4 pointer-events-none overflow-visible"
                      fill="none"
                    >
                      <path
                        d="M2 7C65 3 155 3 218 6"
                        stroke={pb.discountedPriceHighlightColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M8 14C75 11 150 11 212 13"
                        stroke={pb.discountedPriceHighlightColor}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </span>
              </div>
            </div>
          </div>
        );
      }

      case 'benefitsSection': {
        const ben = config.benefitsSection;
        if (!ben?.enabled) return null;
        const textSizeClass =
          ben.fontSize === 'lg'
            ? 'text-base sm:text-lg md:text-xl'
            : ben.fontSize === 'sm'
              ? 'text-sm sm:text-base'
              : 'text-[15px] sm:text-lg';
        const gapClass =
          ben.itemSpacing === 'relaxed'
            ? 'space-y-5'
            : ben.itemSpacing === 'compact'
              ? 'space-y-2.5'
              : 'space-y-4';

        return renderSectionWrapper(
          'benefitsSection',
          '2A/2B. Benefits Section',
          <div className="w-full bg-white">
            {/* Full-width orange section heading bar */}
            <div
              style={{ backgroundColor: ben.headingBackgroundColor }}
              className="w-full py-3 px-4 text-center shadow-xs"
            >
              <h2
                style={{ color: ben.headingTextColor }}
                className="text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight"
              >
                {ben.headingText}
              </h2>
            </div>

            {/* Repeatable Bullet-Point Items */}
            <div className="max-w-2xl mx-auto px-4 py-6">
              <ul className={gapClass}>
                {ben.items.map((item) => (
                  <li key={item.id} className="flex items-start gap-3">
                    <span
                      style={{
                        backgroundColor: ben.iconBgColor,
                        color: ben.iconColor,
                      }}
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 shadow-xs"
                    >
                      {renderBenefitIcon(ben.iconType)}
                    </span>
                    <span
                      style={{ color: ben.textColor }}
                      className={`font-bold leading-snug ${textSizeClass}`}
                    >
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      }

      case 'secondaryCta': {
        return renderSectionWrapper(
          'secondaryCta',
          '2C. Secondary CTA Button',
          <div className="w-full px-4 pt-1 pb-5 bg-white text-center">
            {renderCtaButton(config.secondaryCta, 'lp-secondary-cta-btn')}
          </div>
        );
      }

      case 'lifestyleImageSection': {
        const life = config.lifestyleImageSection;
        if (!life?.enabled) return null;
        const imageUrl = getResponsiveImageUrl(life.image);
        const aspectClass = getAspectRatioClass(life.image.aspectRatio);

        return renderSectionWrapper(
          'lifestyleImageSection',
          '2D. Lifestyle / Product Image',
          <div className="w-full px-2 sm:px-4 pb-6 bg-white">
            <div className="max-w-2xl mx-auto">
              <div
                className={`overflow-hidden bg-slate-50 shadow-sm ${aspectClass}`}
                style={{
                  borderRadius: `${life.image.borderRadiusPx ?? 18}px`,
                  border:
                    (life.image.borderWidthPx ?? 2) > 0
                      ? `${life.image.borderWidthPx ?? 2}px solid ${life.image.borderColor || '#FF6B00'}`
                      : undefined,
                }}
              >
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={life.image.altText || 'Product Lifestyle Image'}
                    style={{
                      objectFit: life.image.objectFit || 'cover',
                      objectPosition: life.image.objectPosition || 'center',
                    }}
                    className="w-full h-full block"
                  />
                ) : (
                  <div className="w-full h-64 flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-6 text-center">
                    <Package className="w-10 h-10 mb-2 stroke-[1.5]" />
                    <span className="text-sm font-semibold">No Lifestyle Image Selected</span>
                  </div>
                )}
              </div>
              {life.captionText && life.captionText.trim().length > 0 && (
                <p className="mt-2 text-center text-xs sm:text-sm font-semibold text-slate-600">
                  {life.captionText}
                </p>
              )}
            </div>
          </div>
        );
      }

      case 'nextSectionHeading': {
        const nextSec = config.nextSectionHeading;
        if (!nextSec?.enabled) return null;

        return renderSectionWrapper(
          'nextSectionHeading',
          '2E. Why We Are Different Heading',
          <div className="w-full bg-white pb-2">
            {/* Full-width Orange Bar */}
            <div
              style={{ backgroundColor: nextSec.headingBackgroundColor }}
              className="w-full py-3 px-4 text-center shadow-xs"
            >
              <h2
                style={{ color: nextSec.headingTextColor }}
                className="text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight"
              >
                {nextSec.headingText}
              </h2>
            </div>

            <div className="max-w-2xl mx-auto px-4 pt-3 space-y-3">
              {/* Brand Logo Badge (as shown at bottom of Screenshot 02 / top of Screenshot 03) */}
              {nextSec.showBrandBadge && nextSec.brandBadgeText && (
                <div className="flex items-center justify-start">
                  <div className="inline-flex flex-col items-start">
                    <div className="flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded bg-orange-500 text-white font-black text-xs flex items-center justify-center">
                        ফু
                      </span>
                      <span className="text-lg font-black tracking-tight">
                        <span className="text-emerald-700">
                          {nextSec.brandBadgeText.slice(0, 3)}
                        </span>
                        <span className="text-orange-600">{nextSec.brandBadgeText.slice(3)}</span>
                      </span>
                    </div>
                    {nextSec.brandBadgeSubtext && (
                      <span className="text-[10px] font-bold text-slate-500 pl-6 -mt-1">
                        {nextSec.brandBadgeSubtext}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {nextSec.bodyText && nextSec.bodyText.trim().length > 0 && (
                <p
                  style={{ color: nextSec.bodyTextColor }}
                  className="text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-line"
                >
                  {nextSec.bodyText}
                </p>
              )}

              {nextSec.additionalPoints && nextSec.additionalPoints.length > 0 && (
                <ul className="space-y-2.5 pt-1">
                  {nextSec.additionalPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <span
                        style={{ color: nextSec.bodyTextColor }}
                        className="text-sm sm:text-base font-bold leading-snug"
                      >
                        {pt}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );
      }

      // ======================================================================
      // NEW SECTION 1 (Screenshot 03): PRODUCT SHOWCASE SECTION
      // ======================================================================
      case 'productShowcaseSection': {
        const sc = config.productShowcaseSection;
        if (!sc?.enabled) return null;

        const allShowcaseImages = [sc.mainImage, ...(sc.additionalImages || [])].filter(
          (img) => img && (img.desktopUrl || img.mobileUrl)
        );
        const currentImg =
          allShowcaseImages[activeShowcaseImgIdx] || sc.mainImage;
        const currentImgUrl = currentImg ? getResponsiveImageUrl(currentImg) : '';

        const bannerFontClass =
          sc.bannerFontSize === 'xl'
            ? 'text-xl sm:text-2xl md:text-3xl'
            : sc.bannerFontSize === 'lg'
              ? 'text-lg sm:text-xl md:text-2xl'
              : 'text-base sm:text-lg';

        const benefitFontClass =
          sc.benefitFontSize === 'lg'
            ? 'text-base sm:text-lg md:text-xl'
            : sc.benefitFontSize === 'sm'
              ? 'text-sm sm:text-base'
              : 'text-[15px] sm:text-lg';

        const spacingClass =
          sc.benefitItemSpacing === 'relaxed'
            ? 'space-y-5'
            : sc.benefitItemSpacing === 'compact'
              ? 'space-y-2.5'
              : 'space-y-4';

        return renderSectionWrapper(
          'productShowcaseSection',
          '3. Product Showcase Section',
          <div className="w-full bg-white pt-4 pb-6 px-3 sm:px-4">
            <div className="max-w-2xl mx-auto">
              {/* 1A. Product Title Banner with Green Background & Orange Curved Decorative Edges */}
              <div className="flex justify-center mb-5">
                <div
                  className="relative inline-block w-full max-w-md overflow-hidden px-6 py-3 text-center shadow-sm"
                  style={{
                    backgroundColor: sc.bannerBgColor || '#367C1E',
                    borderRadius: `${sc.bannerBorderRadiusPx ?? 12}px`,
                  }}
                >
                  {/* Top-left orange curved decorative edge */}
                  <div
                    style={{ backgroundColor: sc.bannerEdgeColor || '#FF6B00' }}
                    className="absolute -top-2 -left-3 w-24 h-4 rounded-full transform -rotate-6 pointer-events-none"
                  />
                  {/* Bottom-right orange curved decorative edge */}
                  <div
                    style={{ backgroundColor: sc.bannerEdgeColor || '#FF6B00' }}
                    className="absolute -bottom-2 -right-3 w-24 h-4 rounded-full transform -rotate-6 pointer-events-none"
                  />

                  <h3
                    style={{ color: sc.bannerTextColor || '#FFFFFF' }}
                    className={`relative z-10 font-extrabold tracking-tight ${bannerFontClass}`}
                  >
                    {sc.bannerHeadingText}
                  </h3>
                </div>
              </div>

              {/* 1B. Main Product Image (with optional multi-image switcher) */}
              <div
                style={{ backgroundColor: sc.imageBgColor || '#FFFFFF' }}
                className="w-full rounded-2xl p-2 sm:p-4 flex flex-col items-center justify-center mb-4"
              >
                <div
                  style={{
                    width: `${sc.mainImage.customWidthPercent || 85}%`,
                    maxHeight: sc.mainImage.customHeightPx
                      ? `${sc.mainImage.customHeightPx}px`
                      : undefined,
                  }}
                  className={`mx-auto overflow-hidden ${getAspectRatioClass(
                    currentImg?.aspectRatio || '1:1'
                  )}`}
                >
                  {currentImgUrl ? (
                    <img
                      src={currentImgUrl}
                      alt={currentImg?.altText || sc.bannerHeadingText}
                      style={{
                        objectFit: currentImg?.objectFit || 'contain',
                        objectPosition: currentImg?.objectPosition || 'center',
                        borderRadius: `${currentImg?.borderRadiusPx ?? 12}px`,
                      }}
                      className="w-full h-full block mx-auto"
                    />
                  ) : (
                    <div className="w-full h-60 rounded-xl bg-slate-100 flex flex-col items-center justify-center text-slate-400">
                      <Package className="w-10 h-10 mb-1.5" />
                      <span className="text-xs font-semibold">Upload Showcase Product Image</span>
                    </div>
                  )}
                </div>

                {/* Multi-image thumbnails if additional images exist */}
                {allShowcaseImages.length > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-3">
                    {allShowcaseImages.map((imgItem, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveShowcaseImgIdx(idx);
                        }}
                        className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          activeShowcaseImgIdx === idx
                            ? 'border-orange-500 scale-105 shadow-xs'
                            : 'border-slate-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={getResponsiveImageUrl(imgItem)}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 1C. Product Benefits List (Repeatable multiline items with green circular arrow icon) */}
              <div className="px-1 sm:px-2 py-3">
                <ul className={spacingClass}>
                  {sc.benefits.map((item) => (
                    <li key={item.id} className="flex items-center sm:items-start gap-3">
                      <span
                        style={{
                          backgroundColor: sc.iconBgColor || '#3A5A14',
                          color: sc.iconColor || '#FFFFFF',
                          width: `${sc.iconSizePx || 26}px`,
                          height: `${sc.iconSizePx || 26}px`,
                        }}
                        className="rounded-full flex items-center justify-center shrink-0 mt-0.5 shadow-2xs"
                      >
                        {renderBenefitIcon(sc.iconType || 'ARROW_RIGHT')}
                      </span>
                      <span
                        style={{ color: sc.benefitTextColor || '#111827' }}
                        className={`font-bold leading-relaxed whitespace-pre-line ${benefitFontClass}`}
                      >
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 1D. Showcase Order CTA */}
              <div className="pt-5 pb-2 text-center">
                {renderCtaButton(sc.cta, 'lp-showcase-cta-btn')}
              </div>
            </div>
          </div>
        );
      }

      // ======================================================================
      // NEW SECTION 2 (Screenshot 03 & 04): CUSTOMER TRUST / SOCIAL PROOF BANNER
      // ======================================================================
      case 'customerTrustBanner': {
        const trust = config.customerTrustBanner;
        if (!trust?.enabled) return null;

        const sizeClass =
          trust.fontSize === 'xl'
            ? 'text-xl sm:text-2xl md:text-3xl'
            : trust.fontSize === 'md'
              ? 'text-base sm:text-lg md:text-xl'
              : 'text-lg sm:text-xl md:text-2xl';

        return renderSectionWrapper(
          'customerTrustBanner',
          '4. Customer Trust Banner',
          <div className="w-full bg-white px-2 sm:px-4 py-3">
            <div
              style={{
                backgroundColor: trust.backgroundColor || '#F46F15',
                borderRadius: `${trust.borderRadiusPx ?? 16}px`,
              }}
              className="max-w-2xl mx-auto px-4 py-4 sm:py-5 text-center shadow-sm"
            >
              <h2 className={`font-extrabold leading-snug tracking-tight ${sizeClass}`}>
                <span style={{ color: trust.textColor || '#FFFFFF' }}>{trust.headingText} </span>
                {trust.highlightedText && (
                  <span style={{ color: trust.highlightColor || '#FACC15' }}>
                    {trust.highlightedText}
                  </span>
                )}
              </h2>
            </div>
          </div>
        );
      }

      // ======================================================================
      // NEW SECTION 3 (Screenshot 04): CUSTOMER REVIEW & PHOTO GALLERY
      // ======================================================================
      case 'customerPhotoGallery': {
        const gal = config.customerPhotoGallery;
        if (!gal?.enabled) return null;

        const gapClass =
          gal.gapSize === 'relaxed'
            ? 'gap-3'
            : gal.gapSize === 'normal'
              ? 'gap-2'
              : 'gap-1';

        const aspectClass =
          gal.aspectRatio === '1:1'
            ? 'aspect-square'
            : gal.aspectRatio === '4:3'
              ? 'aspect-[4/3]'
              : 'aspect-[3/4]';

        const gridColsClass =
          gal.columnsMobile === 5
            ? 'grid-cols-5'
            : gal.columnsMobile === 3
              ? 'grid-cols-3 sm:grid-cols-4'
              : 'grid-cols-4 sm:grid-cols-5';

        // If seller has not uploaded any customer photos yet, display the multi-row gallery structure preview:
        if (!gal.photos || gal.photos.length === 0) {
          return renderSectionWrapper(
            'customerPhotoGallery',
            '5. Customer Photo Gallery',
            <div className="w-full bg-white px-1.5 sm:px-4 py-3">
              <div className="max-w-2xl mx-auto space-y-2.5">
                {gal.sectionTitle && gal.sectionTitle.trim().length > 0 && (
                  <h3 className="text-center text-sm sm:text-base font-extrabold text-slate-800 pb-1">
                    {gal.sectionTitle}
                  </h3>
                )}

                {/* Visual 2-row gallery grid structure (5 top + 3 bottom like Reference Screenshot 04) */}
                <div className={`grid grid-cols-5 ${gapClass}`}>
                  {[1, 2, 3, 4, 5].map((slot) => (
                    <div
                      key={`slot-r1-${slot}`}
                      className={`relative overflow-hidden bg-orange-50/60 border border-dashed border-orange-300 flex flex-col items-center justify-center p-1.5 text-center ${aspectClass}`}
                    >
                      <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500 mb-1" />
                      <span className="text-[9px] sm:text-[10px] font-bold text-slate-700 leading-tight">
                        কাস্টমার ছবি #{slot}
                      </span>
                    </div>
                  ))}
                </div>
                <div className={`grid grid-cols-5 ${gapClass}`}>
                  {[6, 7, 8].map((slot) => (
                    <div
                      key={`slot-r2-${slot}`}
                      className={`relative overflow-hidden bg-orange-50/60 border border-dashed border-orange-300 flex flex-col items-center justify-center p-1.5 text-center ${aspectClass}`}
                    >
                      <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500 mb-1" />
                      <span className="text-[9px] sm:text-[10px] font-bold text-slate-700 leading-tight">
                        কাস্টমার ছবি #{slot}
                      </span>
                    </div>
                  ))}
                </div>

                {isEditorPreview && (
                  <div className="rounded-xl border border-orange-200 bg-orange-50/50 px-3 py-2 text-center">
                    <p className="text-[11px] font-bold text-orange-900">
                      কাস্টমার রিভিউ ও ফটো গ্যালারি — বাম পাশের এডিটর থেকে আসল কাস্টমার ছবি আপলোড করুন
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        }

        return renderSectionWrapper(
          'customerPhotoGallery',
          '5. Customer Photo Gallery',
          <div className="w-full bg-white px-1.5 sm:px-4 py-3">
            <div className="max-w-2xl mx-auto space-y-2">
              {gal.sectionTitle && gal.sectionTitle.trim().length > 0 && (
                <h3 className="text-center text-sm sm:text-base font-extrabold text-slate-800 pb-1">
                  {gal.sectionTitle}
                </h3>
              )}

              {gal.layoutMode === 'HORIZONTAL' ? (
                <div className={`flex overflow-x-auto pb-2 ${gapClass}`}>
                  {gal.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className={`relative shrink-0 w-28 sm:w-36 overflow-hidden rounded-sm bg-slate-100 border border-slate-200 ${aspectClass}`}
                    >
                      <img
                        src={photo.imageUrl}
                        alt={photo.caption || photo.customerName || 'Customer Photo'}
                        className="w-full h-full object-cover block"
                      />
                      {(photo.customerName || photo.caption) && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-1.5 text-white text-[10px] leading-tight">
                          {photo.customerName && (
                            <div className="font-bold truncate">{photo.customerName}</div>
                          )}
                          {photo.caption && (
                            <div className="opacity-90 truncate">{photo.caption}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`grid ${gridColsClass} ${gapClass}`}>
                  {gal.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className={`relative overflow-hidden bg-slate-100 border border-slate-200 ${aspectClass}`}
                    >
                      <img
                        src={photo.imageUrl}
                        alt={photo.caption || photo.customerName || 'Customer Photo'}
                        className="w-full h-full object-cover block"
                      />
                      {(photo.customerName || photo.caption) && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-1 text-white text-[9px] leading-tight">
                          {photo.customerName && (
                            <div className="font-bold truncate">{photo.customerName}</div>
                          )}
                          {photo.caption && (
                            <div className="opacity-90 truncate">{photo.caption}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      // ======================================================================
      // NEW SECTION 4 (Screenshot 04): ORDER FORM HEADER & DELIVERY OFFER
      // ======================================================================
      case 'orderFormHeaderSection': {
        const hdr = config.orderFormHeaderSection;
        if (!hdr?.enabled) return null;

        const bannerFontClass =
          hdr.bannerFontSize === 'xl'
            ? 'text-xl sm:text-2xl md:text-3xl'
            : hdr.bannerFontSize === 'md'
              ? 'text-base sm:text-lg'
              : 'text-lg sm:text-xl md:text-2xl';

        const offerFontClass =
          hdr.offerFontSize === 'lg'
            ? 'text-lg sm:text-xl md:text-2xl'
            : hdr.offerFontSize === 'sm'
              ? 'text-sm sm:text-base'
              : 'text-base sm:text-lg';

        const offerAlignClass =
          hdr.offerAlignment === 'left'
            ? 'text-left'
            : hdr.offerAlignment === 'right'
              ? 'text-right'
              : 'text-center';

        return renderSectionWrapper(
          'orderFormHeaderSection',
          '6. Order Form Header & Offer',
          <div id="lp-template01-order-header" className="w-full bg-white px-2 sm:px-4 pt-4 pb-3">
            <div className="max-w-2xl mx-auto space-y-3">
              {/* Orange Rounded Banner */}
              <div
                style={{
                  backgroundColor: hdr.bannerBgColor || '#F46F15',
                  borderRadius: `${hdr.bannerBorderRadiusPx ?? 16}px`,
                }}
                className="w-full px-4 py-3.5 text-center shadow-sm"
              >
                <h2
                  style={{ color: hdr.bannerTextColor || '#FFFFFF' }}
                  className={`font-extrabold tracking-tight ${bannerFontClass}`}
                >
                  {hdr.bannerText}
                </h2>
              </div>

              {/* Delivery Offer / Instruction Text */}
              {(hdr.offerPrefixText || hdr.offerHighlightText || hdr.offerSuffixText) && (
                <p className={`font-extrabold leading-relaxed px-2 text-balance ${offerFontClass} ${offerAlignClass}`}>
                  <span style={{ color: hdr.offerTextColor || '#111827' }}>
                    {hdr.offerPrefixText}{' '}
                  </span>
                  {hdr.offerHighlightText && (
                    <span style={{ color: hdr.offerHighlightColor || '#DC2626' }} className="inline-block px-1 rounded bg-red-50/70 sm:bg-transparent">
                      {hdr.offerHighlightText}
                    </span>
                  )}
                  <span style={{ color: hdr.offerTextColor || '#111827' }}>
                    {' '}{hdr.offerSuffixText}
                  </span>
                </p>
              )}
            </div>
          </div>
        );
      }

      // ======================================================================
      // NEW SECTION 5 (Screenshot 04): PRODUCT SELECTION SECTION ("আপনার প্রোডাক্ট নির্বাচন করুন")
      // ======================================================================
      case 'productSelectionSection': {
        const ps = config.productSelectionSection;
        if (!ps?.enabled) return null;
        const isBn = (config.announcementBar?.timerNumberLanguage || 'BN') === 'BN';
        const effectiveTitle =
          !ps.sectionTitle || ps.sectionTitle === 'Your Products'
            ? isBn
              ? 'আপনার প্রোডাক্ট নির্বাচন করুন'
              : 'Select Your Product'
            : ps.sectionTitle;

        const formatMoney = (amount: number) => {
          const formatted = Number(amount || 0).toLocaleString('en-IN');
          return isBn ? `৳ ${toBanglaDigits(formatted)}` : `৳ ${formatted}`;
        };

        return renderSectionWrapper(
          'productSelectionSection',
          '7. Product Selection',
          <div
            id="lp-template01-product-selection"
            style={{ backgroundColor: ps.sectionBgColor || '#FCEEEE' }}
            className="w-full px-3 sm:px-6 pt-6 pb-5"
          >
            <div className="max-w-2xl mx-auto space-y-4">
              {/* Section Header */}
              <div className="flex items-center justify-between gap-2">
                <h3
                  style={{ color: ps.titleTextColor || '#27272A' }}
                  className="text-lg sm:text-xl font-extrabold tracking-tight"
                >
                  {effectiveTitle}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-white/80 border border-slate-200/80 text-[11px] font-bold text-slate-600">
                  {ps.selectionMode === 'MULTIPLE'
                    ? isBn
                      ? 'একাধিক পছন্দ করা যাবে'
                      : 'Select one or more'
                    : isBn
                      ? 'যেকোনো একটি নির্বাচন করুন'
                      : 'Select one option'}
                </span>
              </div>

              {/* Product Selection Cards */}
              <div className="space-y-3">
                {enabledProductCards.map((card) => {
                  const isCardSelected = selectedCardIds.includes(card.id);
                  const qty = getCardQty(card.id);

                  return (
                    <div
                      key={card.id}
                      data-testid={`lp-product-card-${card.id}`}
                      onClick={() => handleSelectProductCard(card)}
                      style={{
                        backgroundColor: ps.cardBgColor || '#FFFDFD',
                        borderColor: isCardSelected
                          ? ps.selectedBorderColor || '#C84B31'
                          : '#E4E4E7',
                      }}
                      className={`relative rounded-xl border p-3.5 sm:p-4 transition-all cursor-pointer flex items-center gap-3.5 overflow-hidden ${
                        isCardSelected
                          ? 'shadow-xs ring-1 ring-[#C84B31]/30'
                          : 'hover:border-slate-300'
                      }`}
                    >
                      {/* Optional Top-Right Promotional Badge (e.g., "জনপ্রিয়") */}
                      {card.badgeText && card.badgeText.trim().length > 0 && (
                        <div
                          style={{
                            backgroundColor: card.badgeBgColor || '#C84B31',
                            color: card.badgeTextColor || '#FFFFFF',
                          }}
                          className="absolute top-0 right-0 px-3 py-0.5 rounded-bl-lg text-xs font-bold tracking-wide shadow-2xs"
                        >
                          {card.badgeText}
                        </div>
                      )}

                      {/* 1. Radio / Checkbox Selection Indicator */}
                      <div className="shrink-0 flex items-center justify-center pl-0.5">
                        <div
                          style={{
                            borderColor: isCardSelected
                              ? ps.selectedBorderColor || '#C84B31'
                              : '#A1A1AA',
                          }}
                          className="w-5 h-5 rounded-full border-2 flex items-center justify-center bg-white"
                        >
                          {isCardSelected && (
                            <span
                              style={{
                                backgroundColor: ps.selectedBorderColor || '#C84B31',
                              }}
                              className="w-2.5 h-2.5 rounded-full block"
                            />
                          )}
                        </div>
                      </div>

                      {/* 2. Product Thumbnail */}
                      <div className="w-16 h-16 rounded-lg bg-white border border-slate-100 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                        {card.thumbnailUrl ? (
                          <img
                            src={card.thumbnailUrl}
                            alt={card.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Package className="w-7 h-7 text-slate-300" />
                        )}
                      </div>

                      {/* 3. Product Name, Variant, Price & Quantity */}
                      <div className="flex-1 min-w-0 pr-2">
                        <div
                          className={`flex flex-wrap items-center gap-1.5 ${
                            card.badgeText && card.badgeText.trim().length > 0 ? 'pr-12' : ''
                          }`}
                        >
                          <p className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            {card.name}
                          </p>
                          {card.variantLabel &&
                            card.variantLabel.trim().length > 0 &&
                            !card.name.includes(card.variantLabel.trim()) && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold">
                                {card.variantLabel}
                              </span>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm sm:text-base font-extrabold text-slate-900">
                              {formatMoney(Number(card.price))}
                            </span>
                            {card.originalPrice && card.originalPrice > card.price && (
                              <span className="text-xs text-slate-400 line-through">
                                {formatMoney(Number(card.originalPrice))}
                              </span>
                            )}
                            {card.freeDeliveryEligible && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                {isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
                              </span>
                            )}
                          </div>

                          {/* Quantity Stepper when selected */}
                          {isCardSelected && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1 py-0.5 shadow-2xs"
                            >
                              <button
                                type="button"
                                onClick={(e) => handleCardQtyDelta(card.id, -1, e)}
                                className="w-6 h-6 rounded hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-6 text-center text-xs font-extrabold text-slate-900 tabular-nums">
                                {isBn ? toBanglaDigits(qty) : qty}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleCardQtyDelta(card.id, 1, e)}
                                className="w-6 h-6 rounded hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      // ======================================================================
      // SECTION 6: INTEGRATED ORDER FORM & CHECKOUT (ALWAYS ENABLED)
      // ======================================================================
      case 'orderFormSection': {
        const formCfg = config.orderFormSection;
        const isBn = (config.announcementBar?.timerNumberLanguage || 'BN') === 'BN';

        const cleanFormHeading =
          !formCfg?.headingText ||
          formCfg.headingText === 'ডেলিভারি ও কাস্টমার তথ্য (Billing & Delivery Details)'
            ? isBn
              ? 'ডেলিভারি ও কাস্টমার তথ্য'
              : 'Billing & Delivery Details'
            : formCfg.headingText;

        const formatMoney = (amount: number) => {
          const formatted = Number(amount || 0).toLocaleString('en-IN');
          return isBn ? `৳ ${toBanglaDigits(formatted)}` : `৳ ${formatted}`;
        };

        const handleDirectSubmit = async (e: React.FormEvent) => {
          e.preventDefault();
          if (isEditorPreview) return;

          if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
            setOrderError(
              isBn
                ? 'অনুগ্রহ করে আপনার নাম, মোবাইল নাম্বার এবং সম্পূর্ণ ঠিকানা প্রদান করুন।'
                : 'Please enter your full name, mobile number, and complete delivery address.'
            );
            return;
          }

          setOrderError(null);
          setSubmittingOrder(true);
          try {
            const primarySelected = selectedItemsForCalculation[0];
            const fullAddressFormatted = [
              customerAddress.trim(),
              thanaArea.trim(),
              district.trim(),
            ]
              .filter(Boolean)
              .join(', ');

            if (onOrderSubmit) {
              await onOrderSubmit({
                customerName: customerName.trim(),
                customerPhone: customerPhone.trim(),
                alternativePhone: alternativePhone.trim() || undefined,
                district: district.trim() || undefined,
                thanaArea: thanaArea.trim() || undefined,
                customerAddress: fullAddressFormatted,
                deliveryArea,
                paymentMethod,
                quantity: orderTotals.totalQuantity,
                unitPrice: primarySelected?.card.price || 1190,
                subtotalAmount: orderTotals.subtotalBdt,
                discountAmount: orderTotals.discountBdt,
                deliveryCharge: orderTotals.finalDeliveryChargeBdt,
                totalAmount: orderTotals.totalPayableBdt,
                productId:
                  primarySelected?.card.linkedMarketplaceProductId ||
                  config.connectedProductId,
                productName: selectedItemsForCalculation
                  .map((i) => `${i.card.name} (x${i.quantity})`)
                  .join(', '),
                selectedItems: selectedItemsForCalculation.map((i) => ({
                  cardId: i.card.id,
                  productId:
                    i.card.linkedMarketplaceProductId || config.connectedProductId,
                  name: i.card.name,
                  variantLabel: i.card.variantLabel,
                  unitPrice: i.card.price,
                  quantity: i.quantity,
                })),
                notes: notes.trim() || undefined,
              });
            }
            setOrderSuccess(true);
          } catch (err: any) {
            setOrderError(
              err?.message ||
                (isBn
                  ? 'অর্ডার সম্পন্ন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
                  : 'Could not complete order. Please try again.')
            );
          } finally {
            setSubmittingOrder(false);
          }
        };

        return renderSectionWrapper(
          'orderFormSection',
          '8. Checkout & Order Form',
          <div
            id="lp-template01-order-form"
            style={{
              backgroundColor:
                config.productSelectionSection?.sectionBgColor || '#FCEEEE',
            }}
            className="w-full pb-10 px-3 sm:px-6"
          >
            <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden">
              {/* Order Form Header */}
              <div
                style={{
                  backgroundColor: formCfg?.headingBgColor || '#D1001F',
                  color: formCfg?.headingTextColor || '#FFFFFF',
                }}
                className="py-3.5 px-4 text-center"
              >
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                  {cleanFormHeading}
                </h3>
              </div>

              {orderSuccess ? (
                <div className="p-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h4 className="text-xl font-extrabold text-slate-900">
                    {isBn
                      ? 'আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!'
                      : 'Your order has been received successfully!'}
                  </h4>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    {isBn ? (
                      <>
                        ধন্যবাদ <strong>{customerName}</strong>! আমাদের প্রতিনিধি শীঘ্রই আপনার{' '}
                        <strong>{customerPhone}</strong> নাম্বারে কল করে অর্ডারটি কনফার্ম করবেন।
                      </>
                    ) : (
                      <>
                        Thank you <strong>{customerName}</strong>! Our representative will call you
                        at <strong>{customerPhone}</strong> shortly to confirm your order.
                      </>
                    )}
                  </p>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 max-w-sm mx-auto text-left text-xs space-y-1.5 text-slate-700">
                    <div className="flex justify-between">
                      <span>{isBn ? 'পণ্য:' : 'Products:'}</span>
                      <span className="font-bold text-right">
                        {selectedItemsForCalculation
                          .map((i) => `${i.card.name} (×${isBn ? toBanglaDigits(i.quantity) : i.quantity})`)
                          .join(', ')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isBn ? 'ডেলিভারি চার্জ:' : 'Delivery Charge:'}</span>
                      <span className="font-bold text-emerald-700">
                        {orderTotals.isFreeDeliveryApplied
                          ? isBn
                            ? 'ফ্রি ডেলিভারি'
                            : 'Free Delivery'
                          : formatMoney(orderTotals.finalDeliveryChargeBdt)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-red-600 pt-1 border-t border-slate-200">
                      <span>{isBn ? 'সর্বমোট বিল:' : 'Total Payable:'}</span>
                      <span>{formatMoney(orderTotals.totalPayableBdt)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSuccess(false);
                      setCustomerName('');
                      setCustomerPhone('');
                      setAlternativePhone('');
                      setCustomerAddress('');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                  >
                    {isBn ? 'নতুন অর্ডার করুন' : 'Place Another Order'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleDirectSubmit} className="p-4 sm:p-6 space-y-4">
                  {orderError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-bold text-red-700">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{orderError}</span>
                    </div>
                  )}

                  {/* Customer Inputs (Pure Bangla or Pure English — No Mixed Text) */}
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                        {isBn ? 'আপনার পূর্ণ নাম' : 'Full Name'}{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={isBn ? 'আপনার নাম লিখুন' : 'Enter your full name'}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                          {isBn ? 'মোবাইল নাম্বার' : 'Mobile Number'}{' '}
                          <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600"
                        />
                      </div>

                      {formCfg?.showAlternativePhone !== false && (
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                            {isBn
                              ? 'বিকল্প মোবাইল নাম্বার (ঐচ্ছিক)'
                              : 'Alternative Mobile Number (Optional)'}
                          </label>
                          <input
                            type="tel"
                            value={alternativePhone}
                            onChange={(e) => setAlternativePhone(e.target.value)}
                            placeholder={isBn ? '01XXXXXXXXX (ঐচ্ছিক)' : '01XXXXXXXXX (Optional)'}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600"
                          />
                        </div>
                      )}
                    </div>

                    {formCfg?.showDistrictAndThana !== false && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                            {isBn ? 'জেলা' : 'District'}
                          </label>
                          <input
                            type="text"
                            value={district}
                            onChange={(e) => setDistrict(e.target.value)}
                            placeholder={
                              isBn
                                ? 'যেমন: ঢাকা, চট্টগ্রাম, সিলেট...'
                                : 'e.g., Dhaka, Chattogram, Sylhet...'
                            }
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-red-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                            {isBn ? 'থানা / এরিয়া' : 'Area / Thana'}
                          </label>
                          <input
                            type="text"
                            value={thanaArea}
                            onChange={(e) => setThanaArea(e.target.value)}
                            placeholder={
                              isBn
                                ? 'যেমন: ধানমন্ডি, মিরপুর, উত্তরা...'
                                : 'e.g., Dhanmondi, Mirpur, Uttara...'
                            }
                            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-red-600"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                        {isBn ? 'সম্পূর্ণ ডেলিভারি ঠিকানা' : 'Full Delivery Address'}{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        placeholder={
                          isBn
                            ? 'বাসা/রোড নং, এলাকা, থানা ও জেলা লিখুন'
                            : 'House/Road No, Area, Thana & District'
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600"
                      />
                    </div>
                  </div>

                  {/* Delivery Area Selection */}
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1.5">
                      {isBn ? 'ডেলিভারি এরিয়া নির্বাচন করুন' : 'Select Delivery Area'}
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDeliveryArea('INSIDE_DHAKA')}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                          deliveryArea === 'INSIDE_DHAKA'
                            ? 'border-red-600 bg-red-50/50 text-slate-900 font-bold ring-1 ring-red-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xs sm:text-sm">
                          {isBn ? 'ঢাকার ভিতরে' : 'Inside Dhaka'}
                        </span>
                        <span className="text-xs font-extrabold text-red-600">
                          {orderTotals.isFreeDeliveryApplied
                            ? isBn
                              ? 'ফ্রি'
                              : 'Free'
                            : formatMoney(effectiveDeliveryRules.insideDhakaCharge)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeliveryArea('OUTSIDE_DHAKA')}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                          deliveryArea === 'OUTSIDE_DHAKA'
                            ? 'border-red-600 bg-red-50/50 text-slate-900 font-bold ring-1 ring-red-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xs sm:text-sm">
                          {isBn ? 'ঢাকার বাইরে' : 'Outside Dhaka'}
                        </span>
                        <span className="text-xs font-extrabold text-red-600">
                          {orderTotals.isFreeDeliveryApplied
                            ? isBn
                              ? 'ফ্রি'
                              : 'Free'
                            : formatMoney(effectiveDeliveryRules.outsideDhakaCharge)}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Payment Method Selection */}
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1.5">
                      {isBn ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Payment Method'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['COD', 'BKASH', 'NAGAD'] as const).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`py-2 px-2 rounded-xl border text-center text-xs font-bold transition-all cursor-pointer ${
                            paymentMethod === method
                              ? 'border-red-600 bg-red-50/60 text-red-700 ring-1 ring-red-600'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {method === 'COD'
                            ? isBn
                              ? 'ক্যাশ অন ডেলিভারি'
                              : 'Cash on Delivery'
                            : method === 'BKASH'
                              ? isBn
                                ? 'বিকাশ'
                                : 'bKash'
                              : isBn
                                ? 'নগদ'
                                : 'Nagad'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Redesigned Premium Order Summary Card */}
                  <div
                    data-testid="lp-order-summary-card"
                    className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
                  >
                    {/* Summary Header Bar */}
                    <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-red-400 shrink-0" />
                        <span className="text-xs sm:text-sm font-extrabold tracking-tight">
                          {isBn ? 'আপনার অর্ডার সামারি' : 'Order Summary'}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[11px] font-bold tabular-nums">
                        {isBn
                          ? `${toBanglaDigits(orderTotals.totalQuantity)}টি পণ্য`
                          : `${orderTotals.totalQuantity} ${
                              orderTotals.totalQuantity === 1 ? 'Item' : 'Items'
                            }`}
                      </span>
                    </div>

                    {/* Selected Product Item Cards */}
                    <div className="p-3 sm:p-4 bg-slate-50/60 space-y-2.5">
                      <div className="space-y-2">
                        {selectedItemsForCalculation.map((item) => {
                          const lineTotal = Number(item.card.price || 0) * item.quantity;
                          const origLineTotal =
                            item.card.originalPrice && item.card.originalPrice > item.card.price
                              ? Number(item.card.originalPrice) * item.quantity
                              : null;

                          return (
                            <div
                              key={item.card.id}
                              data-testid={`lp-order-summary-item-${item.card.id}`}
                              className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5"
                            >
                              {/* Top Row: Thumbnail + Full Product Title & Variant Pill */}
                              <div className="flex items-start gap-2.5">
                                <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-200/80 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                                  {item.card.thumbnailUrl ? (
                                    <img
                                      src={item.card.thumbnailUrl}
                                      alt={item.card.name}
                                      className="w-full h-full object-contain"
                                    />
                                  ) : (
                                    <Package className="w-5 h-5 text-slate-300" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug line-clamp-2">
                                    {item.card.name}
                                  </p>
                                  {item.card.variantLabel && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold mt-1">
                                      {item.card.variantLabel}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Bottom Row: Unit Price + Stepper on Left, Total Price on Right */}
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <div className="inline-flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                                    <button
                                      type="button"
                                      onClick={(e) => handleCardQtyDelta(item.card.id, -1, e)}
                                      className="w-6 h-6 rounded hover:bg-white text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                                    >
                                      -
                                    </button>
                                    <span className="w-6 text-center text-xs font-extrabold text-slate-900 tabular-nums">
                                      {isBn ? toBanglaDigits(item.quantity) : item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => handleCardQtyDelta(item.card.id, 1, e)}
                                      className="w-6 h-6 rounded hover:bg-white text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap tabular-nums">
                                    {formatMoney(Number(item.card.price))} ×{' '}
                                    {isBn ? toBanglaDigits(item.quantity) : item.quantity}
                                  </span>
                                </div>

                                <div className="text-right shrink-0">
                                  <div className="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                                    {formatMoney(lineTotal)}
                                  </div>
                                  {origLineTotal && (
                                    <div className="text-[10px] text-slate-400 line-through tabular-nums whitespace-nowrap">
                                      {formatMoney(origLineTotal)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Clean Cost Breakdown Box */}
                      <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-2 text-xs sm:text-sm">
                        <div className="flex items-center justify-between gap-2 text-slate-600">
                          <span className="font-medium">
                            {isBn ? 'পণ্যের মূল্য (সাব-টোটাল)' : 'Subtotal'}
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatMoney(orderTotals.subtotalBdt)}
                          </span>
                        </div>

                        {orderTotals.discountBdt > 0 && (
                          <div className="flex items-center justify-between gap-2 text-emerald-700">
                            <span className="font-medium">
                              {isBn ? 'ডিসকাউন্ট ছাড়' : 'Discount'}
                            </span>
                            <span className="font-bold tabular-nums whitespace-nowrap">
                              - {formatMoney(orderTotals.discountBdt)}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 text-slate-600">
                          <span className="font-medium">
                            {isBn
                              ? `ডেলিভারি চার্জ (${
                                  deliveryArea === 'INSIDE_DHAKA' ? 'ঢাকার ভিতরে' : 'ঢাকার বাইরে'
                                })`
                              : `Delivery Charge (${
                                  deliveryArea === 'INSIDE_DHAKA' ? 'Inside Dhaka' : 'Outside Dhaka'
                                })`}
                          </span>
                          {orderTotals.isFreeDeliveryApplied ? (
                            <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                              {isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
                            </span>
                          ) : (
                            <span className="font-bold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                              {formatMoney(orderTotals.finalDeliveryChargeBdt)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Highlighted Total Payable Bar */}
                      <div className="px-3.5 py-3 rounded-xl bg-red-50/80 border border-red-200/90 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="text-xs sm:text-base font-extrabold text-slate-900 block truncate">
                            {isBn ? 'সর্বমোট প্রদেয় বিল' : 'Total Payable'}
                          </span>
                          <span className="text-[10px] sm:text-xs font-semibold text-slate-500 block truncate">
                            {paymentMethod === 'COD'
                              ? isBn
                                ? 'পণ্য হাতে পেয়ে পরিশোধ করুন'
                                : 'Pay cash on delivery'
                              : isBn
                                ? 'মোবাইল পেমেন্টের মাধ্যমে পরিশোধ'
                                : 'Pay via mobile banking'}
                          </span>
                        </div>
                        <span className="text-base sm:text-xl font-black text-red-600 tabular-nums whitespace-nowrap shrink-0">
                          {formatMoney(orderTotals.totalPayableBdt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    data-testid="lp-order-submit-btn"
                    disabled={submittingOrder}
                    style={{
                      backgroundColor: formCfg?.submitButtonBgColor || '#EE0000',
                      color: formCfg?.submitButtonTextColor || '#FFFFFF',
                    }}
                    className="w-full py-3.5 px-2.5 sm:px-6 rounded-xl font-black text-xs sm:text-base md:text-lg shadow-lg hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap overflow-hidden text-ellipsis min-w-0"
                  >
                    <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span className="truncate whitespace-nowrap">
                      {submittingOrder
                        ? isBn
                          ? 'অর্ডার প্রসেস হচ্ছে...'
                          : 'Processing Order...'
                        : `${formCfg?.submitButtonText || (isBn ? 'অর্ডার কনফার্ম করুন' : 'Confirm Order')} — ${formatMoney(orderTotals.totalPayableBdt)}`}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 font-medium pt-1">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />{' '}
                      {isBn ? '১০০% কোয়ালিটি গ্যারান্টি' : '100% Quality Guarantee'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-orange-600" />{' '}
                      {isBn ? 'ক্যাশ অন ডেলিভারি সুবিধা' : 'Cash on Delivery Available'}
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>
        );
      }

      case 'relatedProductsSection': {
        const rel = config.relatedProductsSection;
        if (!rel || !rel.enabled) return null;

        const targetCount = Math.min(4, Math.max(1, Number(rel.displayCount) || 4));
        const selectedIds = Array.isArray(rel.selectedProductIds) ? rel.selectedProductIds : [];
        const resolvedProducts: Array<{
          id: string | number;
          title: string;
          price: number;
          compareAtPrice?: number;
          imageUrl: string;
        }> = [];

        if (products && products.length > 0 && selectedIds.length > 0) {
          for (const pId of selectedIds) {
            const found = products.find((p) => String(p.id) === String(pId));
            if (found) {
              resolvedProducts.push({
                id: found.id,
                title: found.titleBn || found.title || 'পণ্য',
                price: Number(found.sellingPriceBdt) || 990,
                compareAtPrice:
                  Number(found.compareAtPriceBdt) ||
                  Math.round((Number(found.sellingPriceBdt) || 990) * 1.2),
                imageUrl:
                  found.imageUrl ||
                  'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
              });
            }
          }
        }

        // Fill remaining slots up to targetCount if user is previewing 1, 2, 3, or 4 layout or hasn't picked enough yet
        const sampleFallbacks = [
          {
            id: 'rel-sample-1',
            title: 'বিফ কিমা ঝালমুড়ি মসলা - ১ কেজি',
            price: 1190,
            compareAtPrice: 1400,
            imageUrl:
              'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
          },
          {
            id: 'rel-sample-2',
            title: 'প্রিমিয়াম শাহী বাদাম ও ড্রাই ফ্রুট মিক্স',
            price: 950,
            compareAtPrice: 1200,
            imageUrl:
              'https://images.unsplash.com/photo-1509358211525-242980d5b2ad?auto=format&fit=crop&w=600&q=80',
          },
          {
            id: 'rel-sample-3',
            title: 'খাঁটি সুন্দরবনের প্রাকৃতিক চাকের মধু',
            price: 1050,
            compareAtPrice: 1300,
            imageUrl:
              'https://images.unsplash.com/photo-1587049352847-4a222e784d38?auto=format&fit=crop&w=600&q=80',
          },
          {
            id: 'rel-sample-4',
            title: 'স্পেশাল হোমমেড রসুন ও গরুর মাংসের আচার',
            price: 890,
            compareAtPrice: 1100,
            imageUrl:
              'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80',
          },
        ];

        const effectiveCount =
          selectedIds.length > 0 && !rel.displayCount
            ? Math.min(4, selectedIds.length)
            : targetCount;

        if (resolvedProducts.length < effectiveCount) {
          const catalogPool = (products || []).filter(
            (p) => !resolvedProducts.some((r) => String(r.id) === String(p.id))
          );
          for (const p of catalogPool) {
            if (resolvedProducts.length >= effectiveCount) break;
            resolvedProducts.push({
              id: p.id,
              title: p.titleBn || p.title || 'প্রিমিয়াম প্রোডাক্ট',
              price: Number(p.sellingPriceBdt) || 990,
              compareAtPrice:
                Number(p.compareAtPriceBdt) ||
                Math.round((Number(p.sellingPriceBdt) || 990) * 1.2),
              imageUrl:
                p.imageUrl ||
                'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
            });
          }
          for (const samp of sampleFallbacks) {
            if (resolvedProducts.length >= effectiveCount) break;
            resolvedProducts.push(samp);
          }
        }

        const visibleItems = resolvedProducts.slice(0, effectiveCount);
        const itemCount = visibleItems.length;

        const handleRelatedClick = () => {
          if (onOpenCheckoutModal) {
            onOpenCheckoutModal();
          } else {
            const formEl =
              document.getElementById('lp-template01-order-form') ||
              document.querySelector('[data-testid="lp-order-form-container"]');
            if (formEl) {
              formEl.scrollIntoView({ behavior: 'smooth' });
            }
          }
        };

        return renderSectionWrapper(
          'relatedProductsSection',
          '17. Related Products',
          <div className="w-full px-3 sm:px-4 py-6 bg-slate-50 border-t border-slate-200">
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="text-center space-y-1">
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  {rel.sectionTitle || 'সম্পর্কিত অন্যান্য সেরা প্রোডাক্টসমূহ'}
                </h3>
                {Boolean(rel.showSubtitle) &&
                  rel.sectionSubtitle &&
                  rel.sectionSubtitle.trim().length > 0 && (
                    <p
                      data-testid="lp-related-subtitle"
                      className="text-xs sm:text-sm font-medium text-slate-600 max-w-xl mx-auto"
                    >
                      {rel.sectionSubtitle}
                    </p>
                  )}
              </div>

              {/* Adaptive Layout for 1, 2, 3, or 4 Related Products */}
              {itemCount === 1 ? (
                <div className="max-w-md mx-auto">
                  {visibleItems.map((pItem) => (
                    <div
                      key={pItem.id}
                      data-testid="lp-related-card-single"
                      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col sm:flex-row items-center gap-3.5 p-3.5 hover:shadow-md transition-all group"
                    >
                      <div className="w-full sm:w-36 aspect-square rounded-xl overflow-hidden bg-slate-100 shrink-0">
                        <img
                          src={pItem.imageUrl}
                          alt={pItem.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex-1 w-full flex flex-col justify-between gap-2.5 text-left">
                        <div className="space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-bold">
                            স্পেশাল কালেকশন
                          </span>
                          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                            {pItem.title}
                          </h4>
                          <div className="flex items-baseline gap-2 pt-0.5">
                            <span className="text-base sm:text-lg font-black text-red-600 font-mono">
                              ৳{pItem.price}
                            </span>
                            {pItem.compareAtPrice && pItem.compareAtPrice > pItem.price && (
                              <span className="text-xs text-slate-400 line-through font-mono">
                                ৳{pItem.compareAtPrice}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRelatedClick}
                          className="w-full py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer transition-colors shadow-2xs flex items-center justify-center gap-1.5"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>{rel.ctaLabel || 'অর্ডার করুন'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : itemCount === 2 ? (
                <div
                  data-testid="lp-related-grid-2"
                  className="grid grid-cols-2 gap-3 sm:gap-4 max-w-xl mx-auto pt-1"
                >
                  {visibleItems.map((pItem) => (
                    <div
                      key={pItem.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col hover:shadow-md transition-all group"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                        <img
                          src={pItem.imageUrl}
                          alt={pItem.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                        <div>
                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug">
                            {pItem.title}
                          </h4>
                          <div className="flex items-baseline gap-1.5 mt-1">
                            <span className="text-xs sm:text-sm font-black text-red-600 font-mono">
                              ৳{pItem.price}
                            </span>
                            {pItem.compareAtPrice && pItem.compareAtPrice > pItem.price && (
                              <span className="text-[10px] sm:text-xs text-slate-400 line-through font-mono">
                                ৳{pItem.compareAtPrice}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRelatedClick}
                          className="w-full py-1.5 px-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold cursor-pointer transition-colors shadow-2xs flex items-center justify-center gap-1"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>{rel.ctaLabel || 'অর্ডার করুন'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : itemCount === 3 ? (
                <div
                  data-testid="lp-related-grid-3"
                  className={`grid gap-3 pt-1 ${
                    isMobileLayout ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {visibleItems.map((pItem, idx) => {
                    const isThirdOnMobile = isMobileLayout && idx === 2;
                    return (
                      <div
                        key={pItem.id}
                        className={`bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden hover:shadow-md transition-all group ${
                          isThirdOnMobile
                            ? 'col-span-2 flex flex-row items-center p-2.5 gap-3'
                            : 'flex flex-col'
                        }`}
                      >
                        <div
                          className={
                            isThirdOnMobile
                              ? 'w-24 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0'
                              : 'relative aspect-square w-full overflow-hidden bg-slate-100'
                          }
                        >
                          <img
                            src={pItem.imageUrl}
                            alt={pItem.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div
                          className={
                            isThirdOnMobile
                              ? 'flex-1 min-w-0 flex flex-col justify-between gap-2'
                              : 'p-3 flex flex-col flex-1 justify-between gap-2'
                          }
                        >
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-900 line-clamp-2 leading-snug">
                              {pItem.title}
                            </h4>
                            <div className="flex items-baseline gap-1.5 mt-1">
                              <span className="text-xs sm:text-sm font-black text-red-600 font-mono">
                                ৳{pItem.price}
                              </span>
                              {pItem.compareAtPrice && pItem.compareAtPrice > pItem.price && (
                                <span className="text-[10px] sm:text-xs text-slate-400 line-through font-mono">
                                  ৳{pItem.compareAtPrice}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleRelatedClick}
                            className="w-full py-1.5 px-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold cursor-pointer transition-colors shadow-2xs flex items-center justify-center gap-1"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>{rel.ctaLabel || 'অর্ডার করুন'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  data-testid="lp-related-grid-4"
                  className={`grid gap-3 pt-1 ${
                    isMobileLayout ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {visibleItems.map((pItem) => (
                    <div
                      key={pItem.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col hover:shadow-md transition-all group"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                        <img
                          src={pItem.imageUrl}
                          alt={pItem.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-900 line-clamp-2 leading-snug">
                            {pItem.title}
                          </h4>
                          <div className="flex items-baseline gap-1.5 mt-1">
                            <span className="text-xs sm:text-sm font-black text-red-600 font-mono">
                              ৳{pItem.price}
                            </span>
                            {pItem.compareAtPrice && pItem.compareAtPrice > pItem.price && (
                              <span className="text-[10px] sm:text-xs text-slate-400 line-through font-mono">
                                ৳{pItem.compareAtPrice}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleRelatedClick}
                          className="w-full py-1.5 px-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold cursor-pointer transition-colors shadow-2xs flex items-center justify-center gap-1"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>{rel.ctaLabel || 'অর্ডার করুন'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      data-testid="landing-page-template-01-root"
      style={{ fontFamily: config.fontFamily || "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif" }}
      className="relative w-full bg-white text-slate-900 select-none sm:select-auto overflow-x-hidden"
    >
      {/* Ordered Sections */}
      {config.sectionOrder.map((sectionId) => renderSection(sectionId))}

      {/* Custom Added Sections (if any) */}
      {config.customSections &&
        config.customSections
          .filter((cs) => cs.enabled)
          .map((cs) => (
            <div key={cs.id} className="w-full bg-white py-4 px-3 sm:px-4">
              <div className="max-w-2xl mx-auto rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div
                  style={{ backgroundColor: cs.headingBgColor, color: cs.headingTextColor }}
                  className="px-4 py-2.5 font-extrabold text-base sm:text-lg text-center"
                >
                  {cs.headingText}
                </div>
                <div className="p-4 space-y-3">
                  {cs.bodyText && (
                    <p
                      style={{ color: cs.bodyTextColor }}
                      className="text-sm sm:text-base font-medium leading-relaxed"
                    >
                      {cs.bodyText}
                    </p>
                  )}
                  {cs.image?.desktopUrl && (
                    <img
                      src={getResponsiveImageUrl(cs.image)}
                      alt={cs.image.altText || cs.headingText}
                      className="w-full rounded-lg object-cover max-h-80"
                    />
                  )}
                </div>
              </div>
            </div>
          ))}

      {/* Floating WhatsApp Button (as shown in all 4 reference screenshots) */}
      {config.floatingWhatsapp?.enabled && config.floatingWhatsapp.phoneNumber && (
        <a
          href={
            isEditorPreview
              ? '#!'
              : `https://wa.me/${config.floatingWhatsapp.phoneNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                  config.floatingWhatsapp.welcomeMessage || ''
                )}`
          }
          target={isEditorPreview ? undefined : '_blank'}
          rel="noopener noreferrer"
          onClick={(e) => {
            if (isEditorPreview) e.preventDefault();
          }}
          title="Chat on WhatsApp"
          data-testid="lp-floating-whatsapp"
          className="fixed bottom-5 right-5 z-40 w-13 h-13 rounded-full bg-[#25D366] text-white shadow-[0_4px_16px_rgba(37,211,102,0.55)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        >
          {/* Official WhatsApp Icon */}
          <svg
            viewBox="0 0 24 24"
            width="30"
            height="30"
            fill="currentColor"
            className="w-7 h-7 text-white"
            aria-hidden="true"
          >
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 20.16C10.57 20.16 9.12 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.05 3.67C14.25 3.67 16.32 4.53 17.87 6.09C19.43 7.64 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.16 12.05 20.16ZM16.57 14.39C16.32 14.27 15.1 13.67 14.88 13.58C14.65 13.5 14.48 13.46 14.32 13.71C14.15 13.96 13.67 14.52 13.52 14.69C13.37 14.86 13.22 14.88 12.97 14.76C12.72 14.64 11.92 14.37 10.97 13.52C10.23 12.86 9.73 12.04 9.58 11.79C9.44 11.54 9.57 11.41 9.69 11.29C9.8 11.18 9.94 11 10.06 10.86C10.18 10.72 10.22 10.61 10.31 10.45C10.39 10.28 10.35 10.14 10.29 10.01C10.22 9.89 9.73 8.68 9.53 8.18C9.33 7.69 9.13 7.76 8.98 7.75C8.84 7.74 8.67 7.74 8.5 7.74C8.34 7.74 8.07 7.8 7.84 8.05C7.61 8.3 6.96 8.91 6.96 10.16C6.96 11.41 7.87 12.61 8 12.78C8.13 12.95 9.78 15.5 12.3 16.58C12.9 16.84 13.36 17 13.73 17.11C14.33 17.3 14.88 17.27 15.31 17.21C15.8 17.14 16.81 16.6 17.02 16.01C17.23 15.42 17.23 14.92 17.17 14.81C17.11 14.71 16.96 14.65 16.71 14.52L16.57 14.39Z" />
          </svg>
        </a>
      )}

      {/* Subtle Footer */}
      <div className="w-full py-4 px-4 bg-slate-900 text-slate-400 text-center text-xs">
        <span>
          © {new Date().getFullYear()} {storeName || 'Connect Marketplace'} • সর্বস্বত্ব সংরক্ষিত
        </span>
      </div>
    </div>
  );
};
