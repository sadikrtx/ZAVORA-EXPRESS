import React from 'react';
import {
  ShoppingBag,
  Heart,
  Scale,
  Star,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Search,
  User,
  Percent,
  Copy,
  Truck,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  Home,
  Grid,
  Package,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Monitor,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import {
  MarketplaceDesignSystem,
  MarketplaceFooterCmsConfig,
  resolveHeroSlideEffectiveConfig,
  resolveProductCardButtonConfig,
} from '../utils/businessRules';

export type MarketplacePreviewTargetMode =
  | 'ALL'
  | 'HEADER'
  | 'HERO'
  | 'BODY_SECTIONS'
  | 'CATEGORIES'
  | 'PRODUCT_SECTIONS'
  | 'PRODUCT_CARD'
  | 'FILTERS'
  | 'NAVIGATION'
  | 'FOOTER'
  | 'CONTENT_PAGES'
  | 'TYPOGRAPHY'
  | 'RESPONSIVE';

interface MarketplaceModulePreviewRendererProps {
  mode: MarketplacePreviewTargetMode;
  design: MarketplaceDesignSystem;
  footerCms: MarketplaceFooterCmsConfig;
  lang: 'en' | 'bn';
  previewDevice?: 'DESKTOP' | 'TABLET' | 'MOBILE';
  selectedHeroSlideIdx: number;
  onSelectHeroSlideIdx?: (idx: number) => void;
  selectedPolicyId?: string;
}

const SAMPLE_CATEGORIES = [
  { id: 'fashion', en: 'Fashion & Apparel', bn: 'ফ্যাশন ও পোশাক', count: 48, subs: ['Saree', 'Kurti', 'Panjabi'] },
  { id: 'electronics', en: 'Electronics & Tech', bn: 'ইলেকট্রনিক্স ও গ্যাজেট', count: 32, subs: ['Audio', 'Smartwatch', 'Accessories'] },
  { id: 'home', en: 'Home & Living', bn: 'হোম ও লিভিং', count: 27, subs: ['Tea Sets', 'Decor', 'Lighting'] },
  { id: 'beauty', en: 'Beauty & Care', bn: 'বিউটি ও কেয়ার', count: 24, subs: ['Skincare', 'Fragrance'] },
  { id: 'grocery', en: 'Food & Pantry', bn: 'ফুড ও গ্রোসারি', count: 19, subs: ['Honey', 'Tea', 'Spices'] },
  { id: 'leather', en: 'Leather & Bags', bn: 'লেদার ও ব্যাগ', count: 15, subs: ['Briefcase', 'Wallets'] },
];

const SAMPLE_PRODUCTS = [
  {
    id: 101,
    sku: 'KXP-101',
    catEn: 'Fashion & Apparel',
    catBn: 'ফ্যাশন ও পোশাক',
    titleEn: 'Royal Heritage Jamdani Saree — Handloom Cotton',
    titleBn: 'রয়েল জামদানি শাড়ি — ১০০% হ্যান্ডলুম কটন',
    descEn: 'Authentic handwoven Jamdani with verified quality inspection.',
    descBn: 'ঐতিহ্যবাহী বুনন ও প্রিমিয়াম সুতার তৈরি আসল জামদানি শাড়ি।',
    price: 3200,
    oldPrice: 4000,
    discount: 20,
    rating: '4.9',
    reviews: 42,
  },
  {
    id: 102,
    sku: 'KXP-204',
    catEn: 'Electronics & Tech',
    catBn: 'ইলেকট্রনিক্স ও গ্যাজেট',
    titleEn: 'Studio ANC Wireless Headphones Pro',
    titleBn: 'স্টুডিও এএনসি ওয়্যারলেস হেডফোন প্রো',
    descEn: '40-hour battery life with active noise cancellation.',
    descBn: '৪০ ঘণ্টা ব্যাটারি ব্যাকআপ ও নয়েজ ক্যান্সেলেশন সুবিধা।',
    price: 2450,
    oldPrice: 3100,
    discount: 21,
    rating: '4.8',
    reviews: 31,
  },
  {
    id: 103,
    sku: 'KXP-308',
    catEn: 'Home & Living',
    catBn: 'হোম ও লিভিং',
    titleEn: 'Artisan Ceramic Gold-Rim Tea Set (6 Pcs)',
    titleBn: 'আর্টিসান সিরামিক গোল্ড-রিম টি সেট (৬ পিস)',
    descEn: 'Hand-glazed porcelain gift box edition.',
    descBn: 'হ্যান্ড-গ্লেজড পোরসেলিন প্রিমিয়াম গিফট বক্স সেট।',
    price: 1650,
    oldPrice: 1950,
    discount: 15,
    rating: '4.9',
    reviews: 19,
  },
];

export const MarketplaceModulePreviewRenderer: React.FC<MarketplaceModulePreviewRendererProps> = ({
  mode,
  design,
  footerCms,
  lang,
  previewDevice = 'DESKTOP',
  selectedHeroSlideIdx,
  onSelectHeroSlideIdx,
  selectedPolicyId,
}) => {
  const cardBtn = resolveProductCardButtonConfig(design.productCard, lang);
  const allSlides = design.hero.slides.length > 0 ? design.hero.slides : [];
  const safeSlideIdx =
    allSlides.length > 0 ? Math.max(0, Math.min(selectedHeroSlideIdx, allSlides.length - 1)) : 0;
  const currentSlide = allSlides[safeSlideIdx];
  const isMobilePreview = previewDevice === 'MOBILE';

  const renderHeaderPreview = () => (
    <div data-testid="preview-section-header" className="border-b border-slate-200 overflow-hidden">
      {(design.header.showTopTrustBar || design.navigation.showAnnouncementBar) && (
        <div
          style={{ backgroundColor: design.navigation.announcementBgColor || '#061A40' }}
          className="text-white text-[10px] px-4 py-1.5 flex items-center justify-between gap-2"
        >
          <span className="truncate">
            {lang === 'bn'
              ? design.navigation.announcementTextBn
              : design.navigation.announcementTextEn}
          </span>
          <span className="font-mono shrink-0">{footerCms.supportPhone}</span>
        </div>
      )}

      <div
        style={{
          backgroundColor: design.header.bgColor || '#FFFFFF',
          color: design.header.textColor || '#0F172A',
        }}
        className={`px-4 ${
          design.header.headerHeight === 'compact'
            ? 'py-2'
            : design.header.headerHeight === 'spacious'
            ? 'py-4'
            : 'py-3'
        } ${design.header.showShadowAndBorder ? 'shadow-2xs border-b border-slate-200' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            {design.header.logoUrl ? (
              <img
                src={design.header.logoUrl}
                alt={design.header.logoText || 'Logo'}
                referrerPolicy="no-referrer"
                className="h-7 w-auto object-contain rounded"
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-[#061A40] text-white flex items-center justify-center font-black text-xs">
                Z
              </div>
            )}
            <span className="font-extrabold text-sm tracking-tight whitespace-nowrap">
              {design.header.logoText || 'ZAVORA Express'}
            </span>
          </div>

          {!isMobilePreview && (
            <div
              className={`flex-1 ${
                design.header.searchBarWidth === 'standard'
                  ? 'max-w-xs'
                  : design.header.searchBarWidth === 'wide'
                  ? 'max-w-md'
                  : 'max-w-xl'
              }`}
            >
              <div
                className={`px-3 py-1.5 border border-slate-200 bg-slate-50 text-[11px] text-slate-400 flex items-center gap-2 ${
                  design.header.searchBarStyle === 'pill'
                    ? 'rounded-full'
                    : design.header.searchBarStyle === 'sharp'
                    ? 'rounded-none'
                    : 'rounded-xl'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {lang === 'bn'
                    ? design.header.searchPlaceholderBn
                    : design.header.searchPlaceholderEn}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[11px] shrink-0">
            {design.header.showAllCategoriesBtn && (
              <span className="hidden sm:inline-flex px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700">
                {lang === 'bn' ? 'সকল ক্যাটাগরি' : 'Categories'}
              </span>
            )}
            {design.header.showWishlistIcon && (
              <span className="p-1.5 rounded-lg border border-slate-200 text-slate-600 relative">
                <Heart className="w-3.5 h-3.5" />
                {design.header.showNotificationBadge && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold">
                    2
                  </span>
                )}
              </span>
            )}
            {design.header.showCompareIcon && (
              <span className="p-1.5 rounded-lg border border-slate-200 text-slate-600">
                <Scale className="w-3.5 h-3.5" />
              </span>
            )}
            {design.header.showAccountBtn && (
              <span className="px-2 py-1 rounded-lg border border-slate-200 font-semibold flex items-center gap-1">
                <User className="w-3 h-3" />
                <span className="hidden sm:inline">{lang === 'bn' ? 'লগইন' : 'Account'}</span>
              </span>
            )}
            {design.header.showCartIcon && (
              <span className="px-2.5 py-1 rounded-lg bg-[#061A40] text-white font-bold flex items-center gap-1">
                <ShoppingBag className="w-3 h-3 text-[#FF7A00]" />
                <span>{design.header.showNotificationBadge ? '2' : 'Bag'}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderHeroPreview = () => {
    if (!design.hero.enabled) {
      return (
        <div
          data-testid="preview-section-hero"
          className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500"
        >
          {lang === 'bn'
            ? 'হিরো সেকশন বর্তমানে বন্ধ (Disabled) রয়েছে।'
            : 'Hero section is currently disabled.'}
        </div>
      );
    }

    const slideToShow = currentSlide || allSlides[0];
    const resolved = resolveHeroSlideEffectiveConfig(design.hero, slideToShow);
    const bannerImg = isMobilePreview
      ? resolved.effectiveMobileImg
      : resolved.effectiveDesktopImg;

    return (
      <div data-testid="preview-section-hero" className="p-4 space-y-3 bg-white">
        {/* Per-Slide Switcher Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold mr-1">
              {lang === 'bn' ? 'স্লাইডার প্রিভিউ:' : 'Slide Preview:'}
            </span>
            {allSlides.map((sl, idx) => {
              const isSelected = idx === safeSlideIdx;
              return (
                <button
                  key={sl.id}
                  type="button"
                  data-testid={`preview-slide-selector-${idx}`}
                  onClick={() => onSelectHeroSlideIdx?.(idx)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                    isSelected
                      ? 'bg-[#061A40] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>Slide #{idx + 1}</span>
                  {!sl.enabled && (
                    <span className="text-[9px] opacity-75">(Hidden)</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
              {resolved.isFullImageMode ? 'FULL IMAGE MODE' : 'TEXT + BANNER'}
            </span>
            <span
              className={`px-2 py-0.5 rounded font-semibold ${
                resolved.showRightPromoBox
                  ? 'bg-orange-50 text-orange-700 border border-orange-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {resolved.showRightPromoBox ? 'Right Box: ON' : 'Right Box: OFF'}
            </span>
          </div>
        </div>

        {/* Hero Grid Preview */}
        <div
          className={`grid gap-3 ${
            isMobilePreview || !resolved.showRightPromoBox
              ? 'grid-cols-1'
              : 'grid-cols-1 lg:grid-cols-12'
          }`}
        >
          <div
            style={{
              backgroundColor: slideToShow?.bgColor || '#061A40',
              color: slideToShow?.textColor || '#FFFFFF',
            }}
            className={`${
              !isMobilePreview && resolved.showRightPromoBox ? 'lg:col-span-8' : 'lg:col-span-12'
            } rounded-2xl relative overflow-hidden border border-slate-200 min-h-[210px] flex flex-col justify-between`}
          >
            {resolved.isFullImageMode ? (
              <div
                data-testid="preview-hero-full-image-canvas"
                className="relative w-full h-[200px] sm:h-[225px] flex items-center justify-center bg-slate-900"
              >
                {bannerImg ? (
                  <img
                    src={bannerImg}
                    alt={slideToShow?.titleEn || 'Hero Banner'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6 space-y-2 text-slate-300">
                    <ImageIcon className="w-8 h-8 mx-auto text-orange-400" />
                    <div className="text-xs font-bold text-white">
                      {lang === 'bn'
                        ? 'পুরোটা ইমেজ ব্যানার মোড চালু আছে — স্লাইডে একটি ইমেজ আপলোড করুন'
                        : 'Full-Image Banner Mode active — upload a desktop or mobile banner image'}
                    </div>
                  </div>
                )}

                {allSlides.length > 1 && (
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between pointer-events-none">
                    {design.hero.showArrows ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectHeroSlideIdx?.((safeSlideIdx - 1 + allSlides.length) % allSlides.length)
                        }
                        className="pointer-events-auto w-7 h-7 rounded-lg bg-black/50 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    ) : (
                      <span />
                    )}
                    {design.hero.showDots && (
                      <div className="pointer-events-auto flex items-center gap-1 px-2 py-1 rounded-full bg-black/45">
                        {allSlides.map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onSelectHeroSlideIdx?.(idx)}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === safeSlideIdx ? 'w-5 bg-[#FF7A00]' : 'w-1.5 bg-white/60'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    {design.hero.showArrows ? (
                      <button
                        type="button"
                        onClick={() => onSelectHeroSlideIdx?.((safeSlideIdx + 1) % allSlides.length)}
                        className="pointer-events-auto w-7 h-7 rounded-lg bg-black/50 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="relative p-5 flex-1 flex flex-col justify-between gap-4">
                {bannerImg && resolved.imagePosition === 'background' && (
                  <>
                    <img
                      src={bannerImg}
                      alt={slideToShow?.titleEn || 'Hero Background'}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#061A40]/90 via-[#061A40]/70 to-[#061A40]/35" />
                  </>
                )}

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {bannerImg && resolved.imagePosition === 'left' && (
                    <div className="md:col-span-5 h-36 rounded-xl overflow-hidden border border-white/15 bg-black/20">
                      <img
                        src={bannerImg}
                        alt={slideToShow?.titleEn || 'Banner'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div
                    className={`${
                      bannerImg && resolved.imagePosition !== 'background'
                        ? 'md:col-span-7'
                        : resolved.showSpotlightProducts
                        ? 'md:col-span-8'
                        : 'md:col-span-12'
                    } space-y-2 ${
                      slideToShow?.textAlign === 'center'
                        ? 'text-center'
                        : slideToShow?.textAlign === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#EA580C]/25 border border-[#FF7A00]/40 text-orange-200">
                      <Sparkles className="w-3 h-3 text-[#FF7A00]" />
                      {slideToShow?.badgeText}
                    </span>
                    <h4 className="text-base sm:text-lg font-extrabold leading-snug">
                      {lang === 'bn' ? slideToShow?.titleBn : slideToShow?.titleEn}
                    </h4>
                    <p className="text-xs opacity-85 line-clamp-2">
                      {lang === 'bn' ? slideToShow?.subtitleBn : slideToShow?.subtitleEn}
                    </p>
                  </div>

                  {bannerImg && resolved.imagePosition === 'right' && (
                    <div className="md:col-span-5 h-36 rounded-xl overflow-hidden border border-white/15 bg-black/20">
                      <img
                        src={bannerImg}
                        alt={slideToShow?.titleEn || 'Banner'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {!bannerImg && resolved.showSpotlightProducts && (
                    <div className="hidden md:grid md:col-span-4 grid-cols-2 gap-2">
                      {SAMPLE_PRODUCTS.slice(0, 2).map((sp) => (
                        <div
                          key={sp.id}
                          className="rounded-xl bg-white/10 border border-white/15 p-2 text-left"
                        >
                          <div className="h-12 rounded-lg bg-white/90 flex items-center justify-center mb-1">
                            <ShoppingBag className="w-5 h-5 text-[#061A40]" />
                          </div>
                          <div className="text-[10px] font-semibold text-white truncate">
                            {lang === 'bn' ? sp.titleBn : sp.titleEn}
                          </div>
                          <div className="text-[10px] font-mono font-bold text-[#FF9B42]">
                            ৳{sp.price}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3" />
                    {lang === 'bn' ? slideToShow?.buttonTextBn : slideToShow?.buttonTextEn}
                  </span>

                  {allSlides.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      {design.hero.showArrows && (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectHeroSlideIdx?.((safeSlideIdx - 1 + allSlides.length) % allSlides.length)
                          }
                          className="w-6 h-6 rounded bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {design.hero.showDots &&
                        allSlides.map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onSelectHeroSlideIdx?.(idx)}
                            className={`h-1.5 rounded-full cursor-pointer ${
                              idx === safeSlideIdx ? 'w-4 bg-[#FF7A00]' : 'w-1.5 bg-white/40'
                            }`}
                          />
                        ))}
                      {design.hero.showArrows && (
                        <button
                          type="button"
                          onClick={() => onSelectHeroSlideIdx?.((safeSlideIdx + 1) % allSlides.length)}
                          className="w-6 h-6 rounded bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {resolved.showRightPromoBox && (
            <div
              data-testid="preview-hero-right-promo-box"
              className={`${
                isMobilePreview ? '' : 'lg:col-span-4'
              } rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3`}
            >
              <div>
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-orange-600">
                  <Percent className="w-3 h-3" />
                  <span>{lang === 'bn' ? 'স্পেশাল ডিসকাউন্ট ও কুপন' : 'Special Offers & Vouchers'}</span>
                </div>
                <h5 className="text-sm font-bold text-slate-900 mt-1">
                  {lang === 'bn' ? design.hero.promoBoxTitleBn : design.hero.promoBoxTitleEn}
                </h5>
                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  {lang === 'bn' ? design.hero.promoBoxSubtitleBn : design.hero.promoBoxSubtitleEn}
                </p>
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-bold text-orange-950">KENAX10</div>
                    <div className="text-[10px] text-orange-700">10% Off (Up to ৳500)</div>
                  </div>
                  <span className="px-2 py-1 rounded bg-orange-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
                    <Copy className="w-2.5 h-2.5" />
                    COPY
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-bold text-slate-900">WELCOME100</div>
                    <div className="text-[10px] text-slate-600">Flat ৳100 Off</div>
                  </div>
                  <span className="px-2 py-1 rounded bg-[#061A40] text-white text-[10px] font-bold inline-flex items-center gap-1">
                    <Copy className="w-2.5 h-2.5" />
                    COPY
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCategoriesPreview = () => {
    const preset = design.categoryDesign.stylePreset;
    const colsClass = isMobilePreview
      ? 'grid-cols-2'
      : design.categoryDesign.desktopColumns === 8
      ? 'grid-cols-4 lg:grid-cols-8'
      : design.categoryDesign.desktopColumns === 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : design.categoryDesign.desktopColumns === 5
      ? 'grid-cols-3 lg:grid-cols-5'
      : 'grid-cols-3 lg:grid-cols-6';

    return (
      <div data-testid="preview-section-categories" className="p-4 bg-white space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? 'ক্যাটাগরি প্রিভিউ' : 'Category Showcase Preview'}
            </h5>
            <p className="text-[11px] text-slate-500">
              Style: <span className="font-mono font-bold text-indigo-600">{preset}</span> ·{' '}
              {design.categoryDesign.desktopColumns} Cols
            </p>
          </div>
          {design.categoryDesign.showSubcategories && (
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {SAMPLE_CATEGORIES[0].subs.map((sub) => (
                <span key={sub} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                  {sub}
                </span>
              ))}
            </div>
          )}
        </div>

        <div
          className={
            preset === 'CAROUSEL' || preset === 'TEXT_ONLY' || preset === 'ICON_ONLY'
              ? 'flex flex-wrap gap-2'
              : `grid ${colsClass} gap-2.5`
          }
        >
          {SAMPLE_CATEGORIES.map((cat) => {
            if (preset === 'TEXT_ONLY') {
              return (
                <span
                  key={cat.id}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
                >
                  {lang === 'bn' ? cat.bn : cat.en}
                  {design.categoryDesign.showProductCount && (
                    <span className="ml-1 text-[10px] text-slate-400 font-mono">({cat.count})</span>
                  )}
                </span>
              );
            }
            if (preset === 'ICON_ONLY') {
              return (
                <div
                  key={cat.id}
                  className="w-16 p-2 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center gap-1 text-center"
                >
                  <Grid className="w-4 h-4 text-[#061A40]" />
                  <span className="text-[10px] font-semibold text-slate-700 truncate w-full">
                    {(lang === 'bn' ? cat.bn : cat.en).split(' ')[0]}
                  </span>
                </div>
              );
            }
            if (preset === 'CIRCLE') {
              return (
                <div key={cat.id} className="flex flex-col items-center text-center gap-1.5 p-2">
                  <div className="w-12 h-12 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center text-[#EA580C]">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 line-clamp-1">
                    {lang === 'bn' ? cat.bn : cat.en}
                  </span>
                </div>
              );
            }
            return (
              <div
                key={cat.id}
                style={{ backgroundColor: design.categoryDesign.cardBgColor || '#F8FAFC' }}
                className="p-3 rounded-xl border border-slate-200 flex flex-col items-center text-center gap-1.5"
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    preset === 'IMAGE_CARD'
                      ? 'bg-[#061A40] text-white w-full h-12'
                      : 'bg-white border border-slate-200 text-[#061A40]'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-slate-900 line-clamp-1">
                  {lang === 'bn' ? cat.bn : cat.en}
                </span>
                {design.categoryDesign.showChildCategories && (
                  <span className="text-[9px] text-slate-500">{cat.subs.slice(0, 2).join(' · ')}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderBodySectionsPreview = () => {
    const enabledSections = design.bodySections
      .filter((s) => s.enabled)
      .sort((a, b) => a.order - b.order);

    return (
      <div data-testid="preview-section-body-sections" className="p-4 bg-white space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-bold text-slate-900">
            {lang === 'bn'
              ? `সক্রিয় হোমপেজ বডি সেকশন (${enabledSections.length}টি)`
              : `Active Homepage Body Sections (${enabledSections.length})`}
          </h5>
          <span className="text-[10px] font-mono text-slate-500">TOP → BOTTOM ORDER</span>
        </div>

        <div className="space-y-2.5">
          {enabledSections.map((sec, idx) => (
            <div
              key={sec.id}
              style={{ backgroundColor: sec.bgColor || '#FFFFFF' }}
              className="p-3 rounded-xl border border-slate-200 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-[#061A40] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {lang === 'bn' ? sec.titleBn : sec.titleEn}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
                  <span className="px-2 py-0.5 rounded bg-slate-100">{sec.layout}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100">{sec.desktopColumns} cols</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100">Limit: {sec.displayLimit}</span>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((slot) => (
                  <div
                    key={slot}
                    className="h-8 rounded-lg bg-slate-100/80 border border-slate-200/70 flex items-center justify-center text-[10px] text-slate-400 font-mono"
                  >
                    Item #{slot}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderProductSectionsPreview = () => {
    const prodSections = design.bodySections
      .filter((s) => s.id !== 'popular_categories' && s.enabled)
      .sort((a, b) => a.order - b.order)
      .slice(0, 3);

    return (
      <div data-testid="preview-section-product-sections" className="p-4 bg-white space-y-4">
        {prodSections.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 border border-dashed rounded-xl">
            {lang === 'bn' ? 'কোনো প্রোডাক্ট সেকশন চালু নেই।' : 'No product display sections enabled.'}
          </div>
        ) : (
          prodSections.map((sec) => (
            <div key={sec.id} className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/40">
              <div className="flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-slate-900">
                    {lang === 'bn' ? sec.titleBn : sec.titleEn}
                  </h5>
                  <p className="text-[10px] text-slate-500">
                    {sec.layout} · Max {sec.displayLimit} items
                  </p>
                </div>
                <span className="text-[10px] font-bold text-orange-600">
                  {lang === 'bn' ? 'সব দেখুন →' : 'View All →'}
                </span>
              </div>
              <div className={`grid gap-2.5 ${isMobilePreview ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {SAMPLE_PRODUCTS.map((sp) => (
                  <div key={sp.id} className="bg-white rounded-lg border border-slate-200 p-2 space-y-1">
                    <div className="h-14 rounded bg-slate-100 flex items-center justify-center">
                      <Package className="w-5 h-5 text-slate-400" />
                    </div>
                    <div className="text-[11px] font-bold text-slate-800 truncate">
                      {lang === 'bn' ? sp.titleBn : sp.titleEn}
                    </div>
                    <div className="text-[11px] font-mono font-bold text-[#061A40]">৳{sp.price}</div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  const renderProductCardStripPreview = () => (
    <div data-testid="preview-section-product-card" className="p-4 bg-slate-50">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-slate-900">
          {lang === 'bn' ? 'প্রোডাক্ট কার্ড স্টাইল প্রিভিউ' : 'Product Card Design Preview'}
        </span>
        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono font-bold text-indigo-600">
          {design.productCard.preset}
        </span>
      </div>
      <div className={`grid gap-3 ${isMobilePreview ? 'grid-cols-1 max-w-[280px] mx-auto' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'}`}>
        {SAMPLE_PRODUCTS.map((sp) => (
          <div
            key={sp.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs flex flex-col justify-between"
          >
            <div className="relative h-32 bg-gradient-to-br from-slate-800 to-indigo-950 flex items-center justify-center text-white p-3">
              <ShoppingBag className="w-7 h-7 text-orange-400" />
              {design.productCard.showDiscountBadge && (
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#EA580C] text-white text-[9px] font-bold font-mono">
                  -{sp.discount}% OFF
                </span>
              )}
              <div className="absolute top-2 right-2 flex flex-col gap-1">
                {design.productCard.showWishlistBtn && (
                  <span className="w-6 h-6 rounded-full bg-white/90 text-rose-600 flex items-center justify-center">
                    <Heart className="w-3 h-3" />
                  </span>
                )}
                {design.productCard.showCompareBtn && (
                  <span className="w-6 h-6 rounded-full bg-white/90 text-slate-700 flex items-center justify-center">
                    <Scale className="w-3 h-3" />
                  </span>
                )}
              </div>
            </div>
            <div className="p-3 space-y-1.5">
              {(design.productCard.showCategoryName || design.productCard.showProductCode) && (
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  {design.productCard.showCategoryName && (
                    <span className="font-semibold text-[#EA580C]">
                      {lang === 'bn' ? sp.catBn : sp.catEn}
                    </span>
                  )}
                  {design.productCard.showProductCode && <span className="font-mono">{sp.sku}</span>}
                </div>
              )}
              {design.productCard.showTitle && (
                <div className="text-xs font-bold text-[#061A40] line-clamp-1">
                  {lang === 'bn' ? sp.titleBn : sp.titleEn}
                </div>
              )}
              {design.productCard.showDescription && (
                <p className="text-[10px] text-slate-500 line-clamp-1">
                  {lang === 'bn' ? sp.descBn : sp.descEn}
                </p>
              )}
              {(design.productCard.showRating || design.productCard.showStockStatus) && (
                <div className="flex items-center justify-between text-[10px]">
                  {design.productCard.showRating && (
                    <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                      <Star className="w-3 h-3 fill-amber-400" /> {sp.rating}
                    </span>
                  )}
                  {design.productCard.showStockStatus && (
                    <span className="text-emerald-700 font-semibold">
                      {lang === 'bn' ? 'স্টকে আছে' : 'In Stock'}
                    </span>
                  )}
                </div>
              )}
              <div className="pt-1.5 border-t border-slate-100 space-y-2">
                <div className="flex items-baseline gap-1.5">
                  {design.productCard.showDiscountPrice && (
                    <span className="text-sm font-bold font-mono text-[#061A40]">৳{sp.price}</span>
                  )}
                  {design.productCard.showRegularPrice && (
                    <span className="text-[10px] font-mono text-slate-400 line-through">
                      ৳{sp.oldPrice}
                    </span>
                  )}
                </div>
                <div
                  className={`grid gap-1.5 ${
                    cardBtn.showPrimary && cardBtn.showSecondary ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {cardBtn.showSecondary && (
                    <span
                      className={`${cardBtn.sizeClass} ${cardBtn.shapeClass} border border-slate-200 font-semibold text-slate-700 text-center`}
                    >
                      {cardBtn.secondaryLabel}
                    </span>
                  )}
                  {cardBtn.showPrimary && (
                    <span
                      style={{
                        backgroundColor: cardBtn.primaryBgColor,
                        color: cardBtn.primaryTextColor,
                      }}
                      className={`${cardBtn.sizeClass} ${cardBtn.shapeClass} font-bold text-center`}
                    >
                      {cardBtn.primaryLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderFiltersPreview = () => {
    const enabledFilters = design.filtering.filters.filter((f) => f.enabled);
    return (
      <div data-testid="preview-section-filters" className="p-4 bg-slate-50 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
            <span>
              {lang === 'bn' ? 'ফিল্টার সিস্টেম প্রিভিউ' : 'Interactive Filters Preview'}
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            ৳{design.filtering.minPriceLimit} – ৳{design.filtering.maxPriceLimit} (Step ৳{design.filtering.priceStep})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
            {design.filtering.enablePriceFilter && (
              <div className="space-y-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                  <span>{lang === 'bn' ? 'মূল্য সীমা (Price Range)' : 'Price Range'}</span>
                  <span className="font-mono text-orange-600">
                    ৳{design.filtering.minPriceLimit} — ৳{design.filtering.maxPriceLimit}
                  </span>
                </div>
                <div className="relative h-5 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-slate-200 relative">
                    <div className="absolute left-[12%] right-[18%] h-full rounded-full bg-[#EA580C]" />
                    <span className="absolute left-[12%] top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#061A40] shadow-xs" />
                    <span className="absolute right-[18%] top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#EA580C] shadow-xs" />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>Min: ৳{design.filtering.minPriceLimit}</span>
                  <span>Max: ৳{design.filtering.maxPriceLimit}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {enabledFilters.slice(0, 5).map((fItem) => (
                <div key={fItem.id} className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">
                    {lang === 'bn' ? fItem.labelBn : fItem.labelEn}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono text-[9px]">
                    {fItem.displayType}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-7 bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-800">
                {lang === 'bn' ? 'সক্রিয় ফিল্টার ট্যাগ ও রেজাল্ট প্রিভিউ' : 'Active Filter Chips & Results'}
              </span>
              <span className="text-orange-600 font-semibold">
                {lang === 'bn' ? 'রিসেট ফিল্টার' : 'Reset Filters'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {enabledFilters.map((f) => (
                <span
                  key={f.id}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold"
                >
                  {lang === 'bn' ? f.labelBn : f.labelEn} ✓
                </span>
              ))}
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600">
              {lang === 'bn'
                ? `ডুয়াল-থাম্ব প্রাইস স্লাইডার ও ${enabledFilters.length}টি ফিল্টার মডিউল মার্কেটপ্লেস সাইডবারে সক্রিয় রয়েছে।`
                : `Dual-thumb price range slider + ${enabledFilters.length} active filter modules ready on storefront.`}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderNavigationPreview = () => (
    <div data-testid="preview-section-navigation" className="p-4 bg-white space-y-3">
      {design.navigation.showAnnouncementBar && (
        <div
          style={{ backgroundColor: design.navigation.announcementBgColor || '#061A40' }}
          className="rounded-lg px-3 py-2 text-white text-xs font-medium flex items-center justify-between"
        >
          <span>
            {lang === 'bn'
              ? design.navigation.announcementTextBn
              : design.navigation.announcementTextEn}
          </span>
          <span className="font-mono text-[10px] opacity-80">ANNOUNCEMENT</span>
        </div>
      )}
      {design.navigation.showBreadcrumbs && (
        <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
          <Home className="w-3 h-3 text-slate-400" />
          <span>Home</span>
          <span>/</span>
          <span>Fashion & Apparel</span>
          <span>/</span>
          <span className="font-semibold text-slate-900">Jamdani Saree</span>
        </div>
      )}
      {design.navigation.showMobileBottomNav && (
        <div className="max-w-sm mx-auto rounded-xl border border-slate-200 bg-white px-4 py-2 flex items-center justify-around text-[10px] font-semibold text-slate-700 shadow-xs">
          <span className="flex flex-col items-center gap-0.5 text-orange-600">
            <Home className="w-3.5 h-3.5" /> Home
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <Grid className="w-3.5 h-3.5" /> Categories
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <ShoppingBag className="w-3.5 h-3.5" /> Cart
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <User className="w-3.5 h-3.5" /> Account
          </span>
        </div>
      )}
    </div>
  );

  const renderFooterPreview = () => (
    <div
      data-testid="preview-section-footer"
      style={{
        backgroundColor: design.footerDesign.footerBgColor || '#061A40',
        color: design.footerDesign.footerTextColor || '#E2E8F0',
      }}
      className="p-5 space-y-4 text-xs"
    >
      {design.footerDesign.showTrustStrip && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pb-3 border-b border-white/10 text-[11px]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#FF7A00] shrink-0" />
            <span>{lang === 'bn' ? '১০০% অরিজিনাল পণ্য' : '100% Authentic Quality'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#FF7A00] shrink-0" />
            <span>{lang === 'bn' ? 'সারা দেশে ক্যাশ অন ডেলিভারি' : 'Nationwide Cash on Delivery'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#FF7A00] shrink-0" />
            <span className="font-mono">{footerCms.supportPhone}</span>
          </div>
        </div>
      )}

      <div className={`grid gap-4 ${isMobilePreview ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-4'}`}>
        <div className="space-y-1.5">
          <div className="font-extrabold text-sm text-white">
            {design.header.logoText || 'ZAVORA Express'}
          </div>
          <div className="text-[11px] font-semibold text-orange-300">
            {lang === 'bn' ? footerCms.brandTaglineBn : footerCms.brandTaglineEn}
          </div>
          <p className="text-[10px] opacity-80 line-clamp-3">
            {lang === 'bn' ? footerCms.aboutDescriptionBn : footerCms.aboutDescriptionEn}
          </p>
          <div className="flex flex-wrap gap-1 pt-1">
            {design.footerDesign.enabledSocialKeys.map((sk) => (
              <span
                key={sk}
                className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] uppercase font-mono text-white"
              >
                {sk}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold text-white mb-1.5">
            {lang === 'bn' ? design.footerDesign.quickLinksTitleBn : design.footerDesign.quickLinksTitleEn}
          </div>
          {design.footerDesign.quickLinks
            .filter((q) => q.enabled)
            .map((q) => (
              <div key={q.id} className="text-[11px] opacity-85">
                {lang === 'bn' ? q.labelBn : q.labelEn}
              </div>
            ))}
        </div>

        <div className="space-y-1">
          <div className="font-bold text-white mb-1.5">
            {lang === 'bn' ? design.footerDesign.myAccountTitleBn : design.footerDesign.myAccountTitleEn}
          </div>
          {design.footerDesign.myAccountLinks
            .filter((m) => m.enabled)
            .map((m) => (
              <div key={m.id} className="text-[11px] opacity-85">
                {lang === 'bn' ? m.labelBn : m.labelEn}
              </div>
            ))}
        </div>

        <div className="space-y-1">
          <div className="font-bold text-white mb-1.5">
            {lang === 'bn' ? design.footerDesign.policiesTitleBn : design.footerDesign.policiesTitleEn}
          </div>
          {(footerCms.policies || [])
            .filter((p) => p.showInFooter)
            .slice(0, 5)
            .map((p) => (
              <div key={p.id} className="text-[11px] opacity-85">
                {lang === 'bn' ? p.titleBn || p.titleEn : p.titleEn || p.titleBn}
              </div>
            ))}
          <div className="pt-1.5 text-[10px] opacity-75 space-y-0.5">
            <div className="flex items-center gap-1">
              <Mail className="w-3 h-3" /> {footerCms.supportEmail}
            </div>
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {footerCms.headquartersAddressBn}
            </div>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] opacity-80">
        <span>{lang === 'bn' ? footerCms.copyrightTextBn : footerCms.copyrightTextEn}</span>
        {design.footerDesign.showNewsletter && (
          <span className="px-2 py-0.5 rounded bg-white/10 text-white">Newsletter Enabled ✓</span>
        )}
      </div>
    </div>
  );

  const renderContentPagesPreview = () => {
    const activePol =
      (footerCms.policies || []).find((p) => p.id === selectedPolicyId) ||
      (footerCms.policies || [])[0];
    if (!activePol) {
      return (
        <div data-testid="preview-section-content-pages" className="p-6 text-center text-xs text-slate-500">
          No content page selected.
        </div>
      );
    }
    const rawBody =
      lang === 'bn'
        ? activePol.contentBn || activePol.contentEn
        : activePol.contentEn || activePol.contentBn;
    return (
      <div data-testid="preview-section-content-pages" className="p-5 bg-white space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <span className="text-[10px] font-mono text-indigo-600 uppercase font-bold">
              /{activePol.slug || activePol.id.toLowerCase()}
            </span>
            <h4 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? activePol.titleBn || activePol.titleEn : activePol.titleEn || activePol.titleBn}
            </h4>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {activePol.fontSize || '14px'}
          </span>
        </div>
        <div
          style={{
            fontFamily: activePol.fontFamily || 'Inter, Hind Siliguri, sans-serif',
            fontSize: activePol.fontSize || '14px',
          }}
          className="prose prose-sm max-w-none text-slate-700 leading-relaxed max-h-[260px] overflow-y-auto"
          dangerouslySetInnerHTML={{ __html: rawBody || '' }}
        />
      </div>
    );
  };

  const renderTypographyPreview = () => (
    <div
      data-testid="preview-section-typography"
      style={{
        backgroundColor: design.typography.backgroundColor,
        color: design.typography.textColor,
        fontFamily: design.typography.primaryFontFamily,
      }}
      className="p-5 space-y-4"
    >
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[10px]">
        {[
          { label: 'Primary', hex: design.typography.primaryColor },
          { label: 'Secondary', hex: design.typography.secondaryColor },
          { label: 'Accent', hex: design.typography.accentColor },
          { label: 'Background', hex: design.typography.backgroundColor },
          { label: 'Text', hex: design.typography.textColor },
          { label: 'Heading', hex: design.typography.headingColor },
        ].map((sw) => (
          <div key={sw.label} className="p-2 rounded-lg bg-white border border-slate-200 text-center">
            <div
              style={{ backgroundColor: sw.hex }}
              className="w-full h-7 rounded border border-slate-200 mb-1"
            />
            <div className="font-bold text-slate-800">{sw.label}</div>
            <div className="font-mono text-slate-500">{sw.hex}</div>
          </div>
        ))}
      </div>
      <div
        style={{ borderRadius: design.typography.cardRadius }}
        className="p-4 bg-white border border-slate-200 space-y-2"
      >
        <h4
          style={{ color: design.typography.headingColor }}
          className="text-lg font-extrabold"
        >
          {lang === 'bn'
            ? 'ZAVORA Express — মার্কেটপ্লেস টাইপোগ্রাফি নমুনা'
            : 'ZAVORA Express — Typography & Card Radius Specimen'}
        </h4>
        <p className="text-xs opacity-85">
          Font: {design.typography.primaryFontFamily} · Radius: {design.typography.cardRadius} · Container:{' '}
          {design.typography.containerMaxWidth}
        </p>
        <span
          style={{ backgroundColor: design.typography.accentColor }}
          className="inline-block px-3.5 py-1.5 rounded-lg text-white text-xs font-bold"
        >
          {lang === 'bn' ? 'অ্যাকশন বাটন নমুনা' : 'Primary Action CTA'}
        </span>
      </div>
    </div>
  );

  const renderResponsivePreview = () => (
    <div data-testid="preview-section-responsive" className="p-4 bg-slate-50 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-indigo-600" /> Desktop
            </span>
            <span className="font-mono text-[10px] text-indigo-600">
              {design.responsive.desktopGridCols} Cols
            </span>
          </div>
          <div
            style={{ gridTemplateColumns: `repeat(${design.responsive.desktopGridCols}, minmax(0, 1fr))` }}
            className="grid gap-1.5"
          >
            {Array.from({ length: design.responsive.desktopGridCols }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-indigo-50 border border-indigo-200" />
            ))}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Tablet className="w-3.5 h-3.5 text-indigo-600" /> Tablet
            </span>
            <span className="font-mono text-[10px] text-indigo-600">
              {design.responsive.tabletGridCols} Cols
            </span>
          </div>
          <div
            style={{ gridTemplateColumns: `repeat(${design.responsive.tabletGridCols}, minmax(0, 1fr))` }}
            className="grid gap-1.5"
          >
            {Array.from({ length: design.responsive.tabletGridCols }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-orange-50 border border-orange-200" />
            ))}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-indigo-600" /> Mobile
            </span>
            <span className="font-mono text-[10px] text-indigo-600">
              {design.responsive.mobileGridCols} Cols
            </span>
          </div>
          <div
            style={{ gridTemplateColumns: `repeat(${design.responsive.mobileGridCols}, minmax(0, 1fr))` }}
            className="grid gap-1.5 max-w-[160px] mx-auto"
          >
            {Array.from({ length: design.responsive.mobileGridCols }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-emerald-50 border border-emerald-200" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (mode === 'HEADER') return renderHeaderPreview();
  if (mode === 'HERO') return renderHeroPreview();
  if (mode === 'BODY_SECTIONS') return renderBodySectionsPreview();
  if (mode === 'CATEGORIES') return renderCategoriesPreview();
  if (mode === 'PRODUCT_SECTIONS') return renderProductSectionsPreview();
  if (mode === 'PRODUCT_CARD') return renderProductCardStripPreview();
  if (mode === 'FILTERS') return renderFiltersPreview();
  if (mode === 'NAVIGATION') return renderNavigationPreview();
  if (mode === 'FOOTER') return renderFooterPreview();
  if (mode === 'CONTENT_PAGES') return renderContentPagesPreview();
  if (mode === 'TYPOGRAPHY') return renderTypographyPreview();
  if (mode === 'RESPONSIVE') return renderResponsivePreview();

  // mode === 'ALL': Full Storefront Preview combining all key modules cleanly
  return (
    <div data-testid="preview-section-all" className="divide-y divide-slate-200">
      {renderHeaderPreview()}
      {renderHeroPreview()}
      {renderCategoriesPreview()}
      {renderFiltersPreview()}
      {renderProductCardStripPreview()}
      {renderBodySectionsPreview()}
      {renderFooterPreview()}
    </div>
  );
};
