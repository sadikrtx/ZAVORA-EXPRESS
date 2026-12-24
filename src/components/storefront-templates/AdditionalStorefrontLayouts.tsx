import React, { useState, useMemo } from 'react';
import {
  Search, ShoppingBag, Sparkles, ArrowRight, Eye, ShieldCheck,
  Truck, RotateCcw, Award, Filter, Tag, Percent,
  CheckCircle2, Layers, Grid, List, ChevronRight, ArrowUpDown
} from 'lucide-react';
import { ResellerStoreThemeConfig } from '../../utils/themeTemplates';
import { ProductVisual } from '../ProductVisual';
import { LanguageCode } from '../../utils/businessRules';

export interface UnifiedStorefrontLayoutProps {
  config: ResellerStoreThemeConfig;
  products: any[];
  lang: LanguageCode;
  cartCount: number;
  onAddToCart: (product: any, qty?: number) => void;
  onQuickView: (product: any) => void;
  onOpenCart: () => void;
  isPreview?: boolean;
}

const isSectionVisible = (c: ResellerStoreThemeConfig, key: string): boolean => {
  if (c?.sections?.visibility && key in c.sections.visibility) {
    return Boolean(c.sections.visibility[key]);
  }
  return true;
};

const getProductName = (p: any, isBn: boolean): string => {
  if (isBn && (p.titleBn || p.nameBn)) return p.titleBn || p.nameBn;
  return p.title || p.name || 'Store Product';
};

const getSellingPrice = (p: any): number => {
  return Number(p.sellingPriceBdt || p.priceBdt || p.price || 0);
};

const getOriginalPrice = (p: any): number => {
  return Number(p.originalPriceBdt || p.mrpBdt || p.compareAtPrice || 0);
};

// ============================================================================
// TEMPLATE 3: FASHION & CLOTHING STORE (tmpl_fashion)
// Split lookbook hero, Men's / Women's / Festive collections, 4:5 portrait cards,
// seasonal campaign banner, apparel styling.
// ============================================================================
export const FashionStorefrontLayout: React.FC<UnifiedStorefrontLayoutProps> = ({
  config,
  products = [],
  lang,
  cartCount,
  onAddToCart,
  onQuickView,
  onOpenCart,
}) => {
  const { branding, colors, typography, header, hero, productGrid, footer, socialLinks, campaignBanners, brandStory } = config;
  const isBn = lang === 'bn';

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const storeName = (isBn && branding.storeNameBn ? branding.storeNameBn : branding.storeName) || 'Atelier ZAVORA';
  const headingFont = typography.headingFont || typography.fontFamily || "'Playfair Display', serif";

  const categories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    products.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    return Array.from(set);
  }, [products]);

  const fashionCollections = useMemo(() => {
    const baseCats = categories.filter((cat) => cat !== 'ALL');
    if (baseCats.length >= 3) return baseCats.slice(0, 4);
    return ['Women Edit', 'Menswear', 'Festive Couture', 'Accessories'];
  }, [categories]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const title = getProductName(p, false).toLowerCase();
      const matchesSearch = !q || title.includes(q) || String(p.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
    if (sortOrder === 'price-asc') {
      list = [...list].sort((a, b) => getSellingPrice(a) - getSellingPrice(b));
    } else if (sortOrder === 'price-desc') {
      list = [...list].sort((a, b) => getSellingPrice(b) - getSellingPrice(a));
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortOrder]);

  const gridCols =
    productGrid.columnsDesktop === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-300"
      style={{
        backgroundColor: colors.background,
        color: colors.text,
        fontFamily: typography.fontFamily || 'sans-serif',
      }}
    >
      {/* Top Lookbook Announcement Bar */}
      {header.showAnnouncement && isSectionVisible(config, 'ANNOUNCEMENT') && (
        <div
          className="text-[11px] uppercase tracking-[0.22em] py-2.5 px-4 text-center font-semibold border-b border-black/5"
          style={{
            backgroundColor: header.announcementBgColor || colors.primary,
            color: header.announcementTextColor || '#FFFFFF',
          }}
        >
          {isBn && header.announcementTextBn ? header.announcementTextBn : header.announcementText}
        </div>
      )}

      {/* Editorial Fashion Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md transition-all"
        style={{ backgroundColor: `${colors.surface}f2`, borderColor: colors.border }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
          {/* Left Nav Links */}
          <nav className="hidden lg:flex items-center gap-5">
            {categories.slice(0, 5).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-xs uppercase tracking-[0.18em] font-semibold pb-1 border-b-2 transition-all cursor-pointer ${
                    active ? 'opacity-100' : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                  style={{
                    borderColor: active ? colors.accent : 'transparent',
                    color: colors.text,
                  }}
                >
                  {cat === 'ALL' ? (isBn ? 'সব কালেকশন' : 'All Lookbook') : cat}
                </button>
              );
            })}
          </nav>

          {/* Center Brand Identity */}
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => setSelectedCategory('ALL')}
          >
            {branding.logoUrl ? (
              <img
                src={branding.logoUrl}
                alt={storeName}
                className="h-10 w-10 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div
                className="h-9 w-9 flex items-center justify-center font-bold text-sm tracking-widest uppercase"
                style={{ backgroundColor: colors.primary, color: '#FFFFFF' }}
              >
                {storeName.slice(0, 2)}
              </div>
            )}
            <div className="text-left">
              <span
                className="text-xl sm:text-2xl font-bold tracking-[0.12em] uppercase block leading-none"
                style={{ fontFamily: headingFont }}
              >
                {storeName}
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] opacity-60 block mt-0.5">
                {isBn ? 'ফ্যাশন ও লাইফস্টাইল অ্যাটেলিয়ার' : 'Apparel & Runway Edit'}
              </span>
            </div>
          </div>

          {/* Right Search & Bag */}
          <div className="flex items-center gap-3">
            {header.showSearch && (
              <div className="relative hidden sm:block w-48 md:w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isBn ? 'পোশাক খুঁজুন...' : 'Search lookbook...'}
                  className="w-full pl-9 pr-3 py-2 text-xs border bg-transparent focus:outline-none"
                  style={{ borderColor: colors.border }}
                />
              </div>
            )}

            {header.showCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="relative flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition-transform active:scale-95 cursor-pointer"
                style={{ backgroundColor: colors.primary, color: '#FFFFFF' }}
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">{isBn ? 'ব্যাগ' : 'Bag'}</span>
                <span
                  className="px-1.5 py-0.5 text-[10px] font-extrabold"
                  style={{ backgroundColor: colors.accent, color: '#FFFFFF' }}
                >
                  {cartCount}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Split Runway Lookbook Hero */}
      {isSectionVisible(config, 'HERO') && (
        <section className="relative border-b" style={{ borderColor: colors.border }}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
            {/* Left Editorial Typography Column */}
            <div
              className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-center"
              style={{
                background: `linear-gradient(135deg, ${colors.surface} 0%, ${colors.background} 100%)`,
              }}
            >
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] font-bold mb-4" style={{ color: colors.accent }}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isBn && hero.badgeTextBn ? hero.badgeTextBn : hero.badgeText}</span>
              </div>
              <h1
                className="text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight mb-5"
                style={{ fontFamily: headingFont }}
              >
                {isBn && hero.headlineBn ? hero.headlineBn : hero.headline}
              </h1>
              <p
                className="text-sm sm:text-base max-w-xl leading-relaxed mb-8"
                style={{ color: colors.mutedText }}
              >
                {isBn && hero.subheadlineBn ? hero.subheadlineBn : hero.subheadline}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#fashion-catalog"
                  className="inline-flex items-center gap-3 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] transition-all hover:opacity-90"
                  style={{ backgroundColor: colors.primary, color: '#FFFFFF' }}
                >
                  <span>{isBn && hero.ctaTextBn ? hero.ctaTextBn : hero.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                {hero.secondaryCtaText && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(categories[1] || 'ALL')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.2em] border cursor-pointer"
                    style={{ borderColor: colors.primary, color: colors.primary }}
                  >
                    {isBn && hero.secondaryCtaTextBn ? hero.secondaryCtaTextBn : hero.secondaryCtaText}
                  </button>
                )}
              </div>
            </div>

            {/* Right Lookbook Visual Showcase */}
            <div
              className="lg:col-span-5 relative overflow-hidden flex items-center justify-center p-8 min-h-[300px]"
              style={{
                background: `linear-gradient(145deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
                color: '#FFFFFF',
              }}
            >
              {hero.bannerImageUrl ? (
                <img
                  src={hero.bannerImageUrl}
                  alt={hero.headline}
                  className="absolute inset-0 w-full h-full object-cover opacity-85"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="relative z-10 w-full max-w-sm border border-white/25 p-6 backdrop-blur-xs bg-black/20">
                  <div className="text-[10px] uppercase tracking-[0.3em] text-rose-200 mb-2">
                    SEASONAL RUNWAY CAPSULE
                  </div>
                  <div
                    className="text-2xl font-bold mb-3"
                    style={{ fontFamily: headingFont }}
                  >
                    {storeName} — Signature Edit
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed mb-5">
                    Tailored silhouettes, breathable natural weaves, and festive artisan detailing crafted for modern wardrobes.
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/20 text-center">
                    <div>
                      <div className="text-sm font-bold">100%</div>
                      <div className="text-[10px] uppercase opacity-75">Authentic</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold">4:5</div>
                      <div className="text-[10px] uppercase opacity-75">Portrait Cut</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold">Easy</div>
                      <div className="text-[10px] uppercase opacity-75">Exchange</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Men's / Women's / Seasonal Collection Tiles */}
      {isSectionVisible(config, 'CATEGORIES') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] font-bold block mb-1" style={{ color: colors.accent }}>
                {isBn ? 'কিউরেটেড ডিপার্টমেন্ট' : 'Curated Departments'}
              </span>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight"
                style={{ fontFamily: headingFont }}
              >
                {isBn ? 'কালেকশন অনুযায়ী শপিং করুন' : 'Shop by Collection'}
              </h2>
            </div>
            {selectedCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="text-xs font-bold uppercase tracking-widest underline cursor-pointer"
                style={{ color: colors.accent }}
              >
                {isBn ? 'সব দেখুন' : 'Reset Filter'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {fashionCollections.map((cat, idx) => {
              const active = selectedCategory === cat;
              const tones = [
                'from-stone-900 to-stone-700',
                'from-rose-900 to-stone-900',
                'from-amber-900 to-stone-900',
                'from-zinc-800 to-stone-950',
              ];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'ALL' : cat)}
                  className={`group relative h-44 sm:h-52 overflow-hidden text-left p-5 flex flex-col justify-end transition-all cursor-pointer bg-gradient-to-br ${
                    tones[idx % tones.length]
                  } ${active ? 'ring-4 ring-offset-2' : ''}`}
                >
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                  <div className="relative z-10 text-white">
                    <span className="text-[10px] uppercase tracking-[0.25em] text-white/75 block mb-1">
                      0{idx + 1} / COLLECTION
                    </span>
                    <span
                      className="text-lg sm:text-xl font-bold block"
                      style={{ fontFamily: headingFont }}
                    >
                      {cat}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-widest mt-2 text-white/90 group-hover:translate-x-1 transition-transform">
                      <span>{isBn ? 'এক্সপ্লোর' : 'Explore Edit'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Promotional Campaign Banner Strip */}
      {isSectionVisible(config, 'CAMPAIGN_BANNERS') && campaignBanners && campaignBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaignBanners.map((banner) => (
              <div
                key={banner.id}
                className="p-8 flex flex-col justify-between min-h-[200px] border relative overflow-hidden"
                style={{
                  backgroundColor: banner.accentHex || colors.primary,
                  color: '#FFFFFF',
                  borderColor: colors.border,
                }}
              >
                <div className="relative z-10">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-[0.25em] px-2.5 py-1 bg-white/15 mb-3">
                    {isBn ? banner.tagBn : banner.tagEn}
                  </span>
                  <h3
                    className="text-2xl font-bold mb-1.5"
                    style={{ fontFamily: headingFont }}
                  >
                    {isBn ? banner.titleBn : banner.titleEn}
                  </h3>
                  <p className="text-xs text-white/85 max-w-md mb-5">
                    {isBn ? banner.subtitleBn : banner.subtitleEn}
                  </p>
                </div>
                <div className="relative z-10">
                  <a
                    href="#fashion-catalog"
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] px-4 py-2 bg-white text-stone-900"
                  >
                    <span>{isBn ? banner.ctaBn : banner.ctaEn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals & Portrait 4:5 Product Grid */}
      {isSectionVisible(config, 'FEATURED') && (
        <main id="fashion-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b" style={{ borderColor: colors.border }}>
            <div>
              <h2
                className="text-2xl sm:text-3xl font-bold"
                style={{ fontFamily: headingFont }}
              >
                {selectedCategory === 'ALL'
                  ? isBn
                    ? 'নিউ অ্যারাইভাল এবং সিগনেচার কালেকশন'
                    : 'New Arrivals & Signature Pieces'
                  : selectedCategory}
              </h2>
              <p className="text-xs mt-1" style={{ color: colors.mutedText }}>
                {filteredProducts.length} {isBn ? 'টি স্টাইল পাওয়া গেছে' : 'styles curated for your wardrobe'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-wider opacity-60">{isBn ? 'সাজান:' : 'Sort:'}</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                className="text-xs border px-3 py-2 bg-transparent font-semibold focus:outline-none"
                style={{ borderColor: colors.border, color: colors.text }}
              >
                <option value="featured">{isBn ? 'ফিচার্ড লুকবুক' : 'Featured Lookbook'}</option>
                <option value="price-asc">{isBn ? 'কম থেকে বেশি দাম' : 'Price: Low to High'}</option>
                <option value="price-desc">{isBn ? 'বেশি থেকে কম দাম' : 'Price: High to Low'}</option>
              </select>
            </div>
          </div>

          <div className={`grid ${gridCols} gap-6`}>
            {filteredProducts.map((product) => {
              const title = getProductName(product, isBn);
              const sellingPrice = getSellingPrice(product);
              const originalPrice = getOriginalPrice(product);
              const hasRealDiscount = originalPrice > sellingPrice && sellingPrice > 0;
              const discountPct = hasRealDiscount
                ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
                : 0;

              return (
                <div
                  key={product.id}
                  className="group flex flex-col transition-all"
                  style={{ backgroundColor: colors.surface }}
                >
                  {/* 4:5 Portrait Fashion Frame */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
                    <ProductVisual
                      title={title}
                      category={product.category || 'Fashion'}
                      imageUrl={product.imageUrl || product.photoUrl || product.image}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {productGrid.showDiscountBadge && hasRealDiscount && (
                      <span
                        className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white"
                        style={{ backgroundColor: colors.accent }}
                      >
                        -{discountPct}%
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      className="absolute top-3 right-3 w-8 h-8 bg-white/90 text-stone-900 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xs cursor-pointer"
                      title="Quick View"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {productGrid.showQuickAdd && (
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, 1)}
                          className="w-full py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white transition-transform active:scale-95 cursor-pointer"
                          style={{ backgroundColor: colors.primary }}
                        >
                          {isBn ? 'ব্যাগে যোগ করুন' : 'Add to Wardrobe'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Portrait Details */}
                  <div className="pt-3.5 pb-2 px-1 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.2em] mb-1" style={{ color: colors.mutedText }}>
                        {product.category || 'Apparel'}
                      </div>
                      <h3
                        onClick={() => onQuickView(product)}
                        className="text-sm font-medium cursor-pointer hover:underline line-clamp-1"
                      >
                        {title}
                      </h3>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold">৳{sellingPrice.toLocaleString()}</span>
                        {hasRealDiscount && (
                          <span className="text-xs line-through opacity-50">
                            ৳{originalPrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, 1)}
                        className="text-[11px] font-bold uppercase tracking-wider underline cursor-pointer"
                        style={{ color: colors.accent }}
                      >
                        + {isBn ? 'ব্যাগ' : 'Add'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Brand Story / Atelier Craftsmanship */}
      {isSectionVisible(config, 'BRAND_STORY') && brandStory && (
        <section className="py-14 px-4 sm:px-6 lg:px-8 border-t" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div className="max-w-4xl mx-auto text-center">
            <span className="text-[11px] uppercase tracking-[0.25em] font-bold block mb-2" style={{ color: colors.accent }}>
              {isBn ? brandStory.eyebrowBn : brandStory.eyebrowEn}
            </span>
            <h2
              className="text-2xl sm:text-4xl font-bold mb-4"
              style={{ fontFamily: headingFont }}
            >
              {isBn ? brandStory.headingBn : brandStory.headingEn}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed mb-8" style={{ color: colors.mutedText }}>
              {isBn ? brandStory.bodyBn : brandStory.bodyEn}
            </p>
            {brandStory.highlights && (
              <div className="flex flex-wrap justify-center gap-6">
                {brandStory.highlights.map((h, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
                    <CheckCircle2 className="w-4 h-4" style={{ color: colors.accent }} />
                    <span>{isBn ? h.labelBn : h.labelEn}: {isBn ? h.valueBn : h.valueEn}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Fashion Footer */}
      <footer
        className="border-t py-12 px-4 sm:px-6 lg:px-8 text-xs"
        style={{ backgroundColor: colors.primary, color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.1)' }}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <div
              className="text-xl font-bold uppercase tracking-[0.15em] mb-3"
              style={{ fontFamily: headingFont }}
            >
              {storeName}
            </div>
            <p className="text-white/70 leading-relaxed max-w-sm">
              {isBn && branding.taglineBn ? branding.taglineBn : branding.tagline}
            </p>
          </div>
          <div>
            <div className="font-bold uppercase tracking-[0.2em] mb-3 text-white/90">
              {isBn ? 'ডিপার্টমেন্ট' : 'Collections'}
            </div>
            <div className="flex flex-col gap-2 text-white/70">
              {fashionCollections.map((cat) => (
                <button key={cat} type="button" onClick={() => setSelectedCategory(cat)} className="text-left hover:text-white cursor-pointer">
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="font-bold uppercase tracking-[0.2em] mb-3 text-white/90">
              {isBn ? 'যোগাযোগ ও সাপোর্ট' : 'Client Concierge'}
            </div>
            <div className="space-y-1.5 text-white/75">
              {socialLinks.phone && <div>Phone: {socialLinks.phone}</div>}
              {socialLinks.email && <div>Email: {socialLinks.email}</div>}
              {socialLinks.address && <div>Atelier: {socialLinks.address}</div>}
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-white/60">
          <span>{isBn && footer.customNoteBn ? footer.customNoteBn : footer.customNote}</span>
          <span>Verified Authentic Fashion Partner</span>
        </div>
      </footer>
    </div>
  );
};

// ============================================================================
// TEMPLATE 6: DEAL & DISCOUNT STORE (tmpl_deals)
// High-conversion promotional layout.
// STRICT RULE: Real discount badges ONLY when originalPriceBdt > sellingPriceBdt.
// NO fake countdown timers or fake stock scarcity numbers.
// ============================================================================
export const DealDiscountStoreLayout: React.FC<UnifiedStorefrontLayoutProps> = ({
  config,
  products = [],
  lang,
  cartCount,
  onAddToCart,
  onQuickView,
  onOpenCart,
}) => {
  const { branding, colors, typography, header, hero, productGrid, footer, socialLinks, campaignBanners } = config;
  const isBn = lang === 'bn';

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'discounted' | 'under1000'>('all');

  const storeName = (isBn && branding.storeNameBn ? branding.storeNameBn : branding.storeName) || 'ZAVORA Value Deals';
  const headingFont = typography.headingFont || typography.fontFamily || 'sans-serif';

  const categories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    products.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    return Array.from(set);
  }, [products]);

  const evaluatedProducts = useMemo(() => {
    return products.map((p) => {
      const sellingPrice = getSellingPrice(p);
      const originalPrice = getOriginalPrice(p);
      const hasRealDiscount = originalPrice > sellingPrice && sellingPrice > 0;
      const savingsBdt = hasRealDiscount ? originalPrice - sellingPrice : 0;
      const discountPct = hasRealDiscount ? Math.round((savingsBdt / originalPrice) * 100) : 0;
      return {
        ...p,
        _sellingPrice: sellingPrice,
        _originalPrice: originalPrice,
        _hasRealDiscount: hasRealDiscount,
        _savingsBdt: savingsBdt,
        _discountPct: discountPct,
      };
    });
  }, [products]);

  const filteredDeals = useMemo(() => {
    return evaluatedProducts.filter((p) => {
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const title = getProductName(p, false).toLowerCase();
      const matchesSearch = !q || title.includes(q);
      if (!matchesCat || !matchesSearch) return false;
      if (filterMode === 'discounted') return p._hasRealDiscount;
      if (filterMode === 'under1000') return p._sellingPrice <= 1000;
      return true;
    });
  }, [evaluatedProducts, selectedCategory, searchQuery, filterMode]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: colors.background,
        color: colors.text,
        fontFamily: typography.fontFamily || 'sans-serif',
      }}
    >
      {/* Promotional Top Ribbon */}
      {header.showAnnouncement && isSectionVisible(config, 'ANNOUNCEMENT') && (
        <div
          className="py-2 px-4 text-xs font-extrabold tracking-wide text-center flex items-center justify-center gap-2"
          style={{
            backgroundColor: header.announcementBgColor || colors.primary,
            color: header.announcementTextColor || '#FFFFFF',
          }}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>{isBn && header.announcementTextBn ? header.announcementTextBn : header.announcementText}</span>
        </div>
      )}

      {/* High-Conversion Deal Header */}
      <header
        className="sticky top-0 z-30 border-b shadow-xs"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setSelectedCategory('ALL')}>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white shadow-xs"
              style={{ backgroundColor: colors.primary }}
            >
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <span
                className="text-xl font-extrabold tracking-tight block leading-none"
                style={{ fontFamily: headingFont }}
              >
                {storeName}
              </span>
              <span className="text-[11px] font-bold" style={{ color: colors.primary }}>
                {isBn ? 'ভেরিফাইড ডিল ও সাশ্রয়ী মূল্য স্টোর' : 'Verified Value & Savings Superstore'}
              </span>
            </div>
          </div>

          {header.showSearch && (
            <div className="flex-1 max-w-md mx-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isBn ? 'অফার বা পণ্যের নাম লিখুন...' : 'Search verified deals & products...'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs font-medium border focus:outline-none"
                  style={{ borderColor: `${colors.primary}40`, backgroundColor: colors.background }}
                />
              </div>
            </div>
          )}

          {header.showCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-xs transition-transform active:scale-95 cursor-pointer"
              style={{ backgroundColor: colors.primary }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isBn ? 'কার্ট' : 'Deal Cart'}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-black/25">{cartCount}</span>
            </button>
          )}
        </div>
      </header>

      {/* Promotional Hero Banner */}
      {isSectionVisible(config, 'HERO') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 w-full">
          <div
            className="rounded-2xl p-6 sm:p-10 lg:p-12 text-white relative overflow-hidden shadow-md"
            style={{
              background: `linear-gradient(125deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
            }}
          >
            <div className="relative z-10 max-w-2xl">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-black uppercase tracking-wider mb-4"
                style={{ backgroundColor: colors.accent, color: '#0F172A' }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isBn && hero.badgeTextBn ? hero.badgeTextBn : hero.badgeText}
              </span>
              <h1
                className="text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-3"
                style={{ fontFamily: headingFont }}
              >
                {isBn && hero.headlineBn ? hero.headlineBn : hero.headline}
              </h1>
              <p className="text-sm sm:text-base text-white/90 mb-6 leading-relaxed">
                {isBn && hero.subheadlineBn ? hero.subheadlineBn : hero.subheadline}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#deals-grid"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider shadow-xs"
                  style={{ backgroundColor: colors.accent, color: '#0F172A' }}
                >
                  <span>{isBn && hero.ctaTextBn ? hero.ctaTextBn : hero.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Campaign Offer Cards */}
      {isSectionVisible(config, 'CAMPAIGN_BANNERS') && campaignBanners && campaignBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {campaignBanners.map((banner) => (
              <div
                key={banner.id}
                className="rounded-xl p-5 border flex items-center justify-between gap-4"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: `${banner.accentHex || colors.primary}40`,
                }}
              >
                <div>
                  <span
                    className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded text-white mb-1.5"
                    style={{ backgroundColor: banner.accentHex || colors.primary }}
                  >
                    {isBn ? banner.tagBn : banner.tagEn}
                  </span>
                  <h3 className="text-lg font-extrabold">{isBn ? banner.titleBn : banner.titleEn}</h3>
                  <p className="text-xs mt-0.5" style={{ color: colors.mutedText }}>
                    {isBn ? banner.subtitleBn : banner.subtitleEn}
                  </p>
                </div>
                <a
                  href="#deals-grid"
                  className="shrink-0 px-4 py-2 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: banner.accentHex || colors.primary }}
                >
                  {isBn ? banner.ctaBn : banner.ctaEn}
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Category & Value Filter Bar */}
      {isSectionVisible(config, 'CATEGORIES') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? colors.primary : 'transparent',
                      color: active ? '#FFFFFF' : colors.text,
                    }}
                  >
                    {cat === 'ALL' ? (isBn ? 'সব অফার' : 'All Offers') : cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${filterMode === 'all' ? 'bg-slate-900 text-white' : ''}`}
              >
                {isBn ? 'সব পণ্য' : 'All Items'}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('discounted')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${filterMode === 'discounted' ? 'bg-rose-600 text-white border-rose-600' : ''}`}
              >
                {isBn ? 'ডিসকাউন্ট আইটেম' : 'Price Drops'}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('under1000')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${filterMode === 'under1000' ? 'bg-amber-500 text-slate-950 border-amber-500' : ''}`}
              >
                {isBn ? '৳১০০০ এর নিচে' : 'Under ৳1,000'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* High-Impact Deal Product Grid (Real Price Math Only) */}
      {isSectionVisible(config, 'FEATURED') && (
        <main id="deals-grid" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredDeals.map((product) => {
              const title = getProductName(product, isBn);
              return (
                <div
                  key={product.id}
                  className="rounded-xl border overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
                  style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                >
                  <div>
                    <div className="relative aspect-square bg-slate-100 overflow-hidden">
                      <ProductVisual
                        title={title}
                        category={product.category || 'Deal'}
                        imageUrl={product.imageUrl || product.photoUrl || product.image}
                        className="w-full h-full object-cover"
                      />
                      {productGrid.showDiscountBadge && product._hasRealDiscount && (
                        <div
                          className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md text-[11px] font-black text-white shadow-xs"
                          style={{ backgroundColor: colors.primary }}
                        >
                          SAVE {product._discountPct}% (৳{product._savingsBdt.toLocaleString()})
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-white/90 text-slate-900 flex items-center justify-center shadow-xs cursor-pointer"
                        title="Quick View"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block mb-1">
                        {product.category || 'Verified Deal'}
                      </span>
                      <h3
                        onClick={() => onQuickView(product)}
                        className="text-sm font-bold line-clamp-2 cursor-pointer hover:underline"
                      >
                        {title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-3.5 pt-0">
                    <div className="p-2.5 rounded-lg mb-3" style={{ backgroundColor: `${colors.primary}0d` }}>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black" style={{ color: colors.primary }}>
                          ৳{product._sellingPrice.toLocaleString()}
                        </span>
                        {product._hasRealDiscount && (
                          <span className="text-xs line-through opacity-60">
                            ৳{product._originalPrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-semibold opacity-75">
                        {product._hasRealDiscount
                          ? isBn
                            ? `লিখিত মূল্যের চেয়ে ৳${product._savingsBdt.toLocaleString()} সাশ্রয়`
                            : `Verified ৳${product._savingsBdt.toLocaleString()} off regular price`
                          : isBn
                          ? 'সরাসরি পাইকারি অফার মূল্য'
                          : 'Direct everyday low price'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(product, 1)}
                      className="w-full py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                      style={{ backgroundColor: colors.primary }}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{isBn ? 'অফারটি নিন' : 'Claim Deal'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Trust Badges */}
      {isSectionVisible(config, 'TRUST_BADGES') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 shrink-0" style={{ color: colors.primary }} />
              <div>
                <div className="text-xs font-bold">{isBn ? '১০০% আসল পণ্যের গ্যারান্টি' : '100% Genuine Price Match'}</div>
                <div className="text-[11px] opacity-70">{isBn ? 'কোনো কৃত্রিম মূল্য বৃদ্ধি নেই' : 'Transparent BDT pricing on every item'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Truck className="w-6 h-6 shrink-0" style={{ color: colors.primary }} />
              <div>
                <div className="text-xs font-bold">{isBn ? 'সারাদেশে দ্রুত ডেলিভারি' : 'Nationwide Cash on Delivery'}</div>
                <div className="text-[11px] opacity-70">{isBn ? 'পণ্য হাতে পেয়ে পেমেন্ট সুবিধা' : 'Fast doorstep fulfillment across 64 districts'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <RotateCcw className="w-6 h-6 shrink-0" style={{ color: colors.primary }} />
              <div>
                <div className="text-xs font-bold">{isBn ? 'সহজ রিটার্ন পলিসি' : '7-Day Easy Replacement'}</div>
                <div className="text-[11px] opacity-70">{isBn ? 'ত্রুটিপূর্ণ পণ্যে দ্রুত পরিবর্তন' : 'Hassle-free support & replacement'}</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t py-8 px-4 sm:px-6 lg:px-8 text-xs" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-bold">{storeName} — {isBn && footer.customNoteBn ? footer.customNoteBn : footer.customNote}</div>
          <div className="opacity-70">{socialLinks.phone || socialLinks.email || 'Verified ZAVORA Deal Partner'}</div>
        </div>
      </footer>
    </div>
  );
};

// ============================================================================
// TEMPLATE 7: CATALOG-FIRST STORE (tmpl_catalog)
// High-density multi-column catalog layout for stores with large inventories.
// Search-focused header, persistent category sidebar/bar, sorting, compact cards.
// ============================================================================
export const CatalogFirstStoreLayout: React.FC<UnifiedStorefrontLayoutProps> = ({
  config,
  products = [],
  lang,
  cartCount,
  onAddToCart,
  onQuickView,
  onOpenCart,
}) => {
  const { branding, colors, typography, header, hero, footer } = config;
  const isBn = lang === 'bn';

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'name'>('default');
  const [viewDensity, setViewDensity] = useState<'grid' | 'compact'>('grid');

  const storeName = (isBn && branding.storeNameBn ? branding.storeNameBn : branding.storeName) || 'ZAVORA Wholesale Catalog';

  const categories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    products.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    return Array.from(set);
  }, [products]);

  const sortedCatalog = useMemo(() => {
    const list = products.filter((p) => {
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const title = getProductName(p, false).toLowerCase();
      return matchesCat && (!q || title.includes(q) || String(p.category || '').toLowerCase().includes(q));
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => getSellingPrice(a) - getSellingPrice(b));
    if (sortBy === 'price-desc') return [...list].sort((a, b) => getSellingPrice(b) - getSellingPrice(a));
    if (sortBy === 'name') return [...list].sort((a, b) => getProductName(a, false).localeCompare(getProductName(b, false)));
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: colors.background,
        color: colors.text,
        fontFamily: typography.fontFamily || 'sans-serif',
      }}
    >
      {/* Announcement Strip */}
      {header.showAnnouncement && isSectionVisible(config, 'ANNOUNCEMENT') && (
        <div
          className="py-1.5 px-4 text-[11px] font-semibold text-center border-b"
          style={{
            backgroundColor: header.announcementBgColor || colors.primary,
            color: header.announcementTextColor || '#FFFFFF',
          }}
        >
          {isBn && header.announcementTextBn ? header.announcementTextBn : header.announcementText}
        </div>
      )}

      {/* Search-First Command Header */}
      <header
        className="sticky top-0 z-30 border-b shadow-xs"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setSelectedCategory('ALL')}>
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white"
              style={{ backgroundColor: colors.primary }}
            >
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block leading-none">{storeName}</span>
              <span className="text-[10px] uppercase tracking-wider opacity-60">
                {products.length} {isBn ? 'টি পণ্য ইনভেন্টরিতে' : 'SKUs Indexed'}
              </span>
            </div>
          </div>

          {/* Wide Instant Search Bar */}
          <div className="flex-1 max-w-xl mx-2">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-3.5 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isBn
                    ? 'নাম, ক্যাটাগরি বা কিওয়ার্ড দিয়ে ক্যাটালগ খুঁজুন...'
                    : 'Instant catalog search by product name, category, or keyword...'
                }
                className="w-full pl-10 pr-16 py-2 rounded-lg text-xs border focus:outline-none"
                style={{ borderColor: colors.border, backgroundColor: colors.background }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {header.showCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: colors.primary }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isBn ? 'অর্ডার লিস্ট' : 'Order List'}</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/20">{cartCount}</span>
            </button>
          )}
        </div>

        {/* Persistent Horizontal Category Navigation Bar */}
        {isSectionVisible(config, 'CATEGORIES') && (
          <div className="border-t px-4 sm:px-6 lg:px-8 py-2 overflow-x-auto" style={{ borderColor: colors.border }}>
            <div className="max-w-7xl mx-auto flex items-center gap-1.5">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="px-3 py-1 rounded text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? colors.secondary : 'transparent',
                      color: active ? '#FFFFFF' : colors.text,
                    }}
                  >
                    {cat === 'ALL' ? (isBn ? 'সকল বিভাগ' : 'All Departments') : cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Compact Utility Hero Banner */}
      {isSectionVisible(config, 'HERO') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div
            className="rounded-lg p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ backgroundColor: colors.surface, borderColor: `${colors.secondary}35` }}
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded text-white mr-2" style={{ backgroundColor: colors.secondary }}>
                {isBn && hero.badgeTextBn ? hero.badgeTextBn : hero.badgeText}
              </span>
              <h1 className="text-lg sm:text-xl font-bold mt-1">
                {isBn && hero.headlineBn ? hero.headlineBn : hero.headline}
              </h1>
              <p className="text-xs opacity-75">
                {isBn && hero.subheadlineBn ? hero.subheadlineBn : hero.subheadline}
              </p>
            </div>
            <div className="text-right hidden md:block shrink-0">
              <div className="text-xs font-bold">{sortedCatalog.length} Products Ready</div>
              <div className="text-[10px] opacity-60">Live Inventory Sync</div>
            </div>
          </div>
        </section>
      )}

      {/* Main Catalog Workspace: Left Category Directory + Right High-Density Product Matrix */}
      {isSectionVisible(config, 'FEATURED') && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex-1 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Sidebar Department Index */}
            <aside className="hidden lg:block lg:col-span-3">
              <div
                className="rounded-lg border p-3.5 sticky top-28"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <div className="text-xs font-bold uppercase tracking-wider pb-2.5 mb-2.5 border-b flex items-center justify-between" style={{ borderColor: colors.border }}>
                  <span>{isBn ? 'ক্যাটালগ ইনডেক্স' : 'Catalog Directory'}</span>
                  <Filter className="w-3.5 h-3.5 opacity-60" />
                </div>
                <div className="space-y-1">
                  {categories.map((cat) => {
                    const active = selectedCategory === cat;
                    const count =
                      cat === 'ALL'
                        ? products.length
                        : products.filter((p) => (p.category || 'General') === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className="w-full px-2.5 py-2 rounded text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? `${colors.secondary}18` : 'transparent',
                          color: active ? colors.secondary : colors.text,
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        <span className="truncate">{cat === 'ALL' ? (isBn ? 'সব পণ্য' : 'All Products') : cat}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Right Multi-Column Catalog Grid */}
            <div className="lg:col-span-9">
              <div
                className="rounded-lg border p-3 mb-4 flex flex-wrap items-center justify-between gap-3"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <div className="text-xs font-semibold">
                  {isBn ? 'দেখানো হচ্ছে' : 'Showing'} <strong>{sortedCatalog.length}</strong>{' '}
                  {selectedCategory !== 'ALL' ? `in ${selectedCategory}` : isBn ? 'টি পণ্য' : 'catalog items'}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-xs">
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-60" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="text-xs border rounded px-2.5 py-1.5 bg-transparent font-medium focus:outline-none"
                      style={{ borderColor: colors.border }}
                    >
                      <option value="default">{isBn ? 'ডিফল্ট ক্রম' : 'Default Order'}</option>
                      <option value="price-asc">{isBn ? 'কম দাম আগে' : 'Price: Low to High'}</option>
                      <option value="price-desc">{isBn ? 'বেশি দাম আগে' : 'Price: High to Low'}</option>
                      <option value="name">{isBn ? 'নাম (A-Z)' : 'Name (A-Z)'}</option>
                    </select>
                  </div>

                  <div className="flex rounded border overflow-hidden" style={{ borderColor: colors.border }}>
                    <button
                      type="button"
                      onClick={() => setViewDensity('grid')}
                      className={`p-1.5 cursor-pointer ${viewDensity === 'grid' ? 'bg-slate-900 text-white' : ''}`}
                      title="Multi-Column Grid"
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewDensity('compact')}
                      className={`p-1.5 cursor-pointer ${viewDensity === 'compact' ? 'bg-slate-900 text-white' : ''}`}
                      title="Compact Table Rows"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {viewDensity === 'compact' ? (
                <div className="rounded-lg border divide-y overflow-hidden" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  {sortedCatalog.map((product) => {
                    const title = getProductName(product, isBn);
                    const price = getSellingPrice(product);
                    return (
                      <div key={product.id} className="p-3 flex items-center justify-between gap-4 hover:bg-slate-50/70">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded overflow-hidden shrink-0 bg-slate-100">
                            <ProductVisual
                              title={title}
                              category={product.category || 'Catalog'}
                              imageUrl={product.imageUrl || product.photoUrl || product.image}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] uppercase opacity-60">{product.category || 'General'}</div>
                            <h3
                              onClick={() => onQuickView(product)}
                              className="text-xs sm:text-sm font-bold truncate cursor-pointer hover:underline"
                            >
                              {title}
                            </h3>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-extrabold">৳{price.toLocaleString()}</span>
                          <button
                            type="button"
                            onClick={() => onAddToCart(product, 1)}
                            className="px-3 py-1.5 rounded text-xs font-bold text-white cursor-pointer"
                            style={{ backgroundColor: colors.primary }}
                          >
                            + {isBn ? 'যোগ' : 'Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {sortedCatalog.map((product) => {
                    const title = getProductName(product, isBn);
                    const price = getSellingPrice(product);
                    const mrp = getOriginalPrice(product);
                    const hasDisc = mrp > price && price > 0;
                    return (
                      <div
                        key={product.id}
                        className="rounded-lg border p-2.5 flex flex-col justify-between hover:shadow-xs transition-all"
                        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                      >
                        <div>
                          <div className="relative aspect-square rounded overflow-hidden bg-slate-100 mb-2">
                            <ProductVisual
                              title={title}
                              category={product.category || 'Catalog'}
                              imageUrl={product.imageUrl || product.photoUrl || product.image}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => onQuickView(product)}
                              className="absolute top-1.5 right-1.5 w-7 h-7 rounded bg-white/90 text-slate-800 flex items-center justify-center shadow-xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] font-semibold uppercase opacity-55 truncate">
                            {product.category || 'Item'}
                          </div>
                          <h3
                            onClick={() => onQuickView(product)}
                            className="text-xs font-bold line-clamp-2 mt-0.5 cursor-pointer hover:underline"
                          >
                            {title}
                          </h3>
                        </div>

                        <div className="mt-2.5 pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: colors.border }}>
                          <div>
                            <div className="text-xs sm:text-sm font-extrabold">৳{price.toLocaleString()}</div>
                            {hasDisc && (
                              <div className="text-[10px] line-through opacity-50">৳{mrp.toLocaleString()}</div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddToCart(product, 1)}
                            className="px-2.5 py-1.5 rounded text-[11px] font-bold text-white transition-transform active:scale-95 cursor-pointer"
                            style={{ backgroundColor: colors.primary }}
                          >
                            + {isBn ? 'কার্ট' : 'Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* Compact Footer */}
      <footer className="border-t py-6 px-4 sm:px-6 lg:px-8 text-xs mt-8" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 opacity-75">
          <span>{isBn && footer.customNoteBn ? footer.customNoteBn : footer.customNote}</span>
          <span>Catalog Index Powered by {storeName}</span>
        </div>
      </footer>
    </div>
  );
};

// ============================================================================
// TEMPLATE 8: CAMPAIGN & BRAND SHOWCASE (tmpl_campaign)
// Large promotional hero, multiple campaign banners, featured product collections,
// brand introduction/story section, customer testimonials section, flexible footer.
// ============================================================================
export const CampaignShowcaseLayout: React.FC<UnifiedStorefrontLayoutProps> = ({
  config,
  products = [],
  lang,
  cartCount,
  onAddToCart,
  onQuickView,
  onOpenCart,
}) => {
  const { branding, colors, typography, header, hero, footer, socialLinks, campaignBanners, brandStory } = config;
  const isBn = lang === 'bn';

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const storeName = (isBn && branding.storeNameBn ? branding.storeNameBn : branding.storeName) || 'ZAVORA Flagship Showcase';
  const headingFont = typography.headingFont || typography.fontFamily || 'sans-serif';

  const categories = useMemo(() => {
    const set = new Set<string>(['ALL']);
    products.forEach((p) => {
      if (p.category) set.add(String(p.category));
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const title = getProductName(p, false).toLowerCase();
      return matchesCat && (!q || title.includes(q));
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: colors.background,
        color: colors.text,
        fontFamily: typography.fontFamily || 'sans-serif',
      }}
    >
      {/* Announcement */}
      {header.showAnnouncement && isSectionVisible(config, 'ANNOUNCEMENT') && (
        <div
          className="py-2 px-4 text-xs font-bold tracking-wider text-center"
          style={{
            backgroundColor: header.announcementBgColor || colors.primary,
            color: header.announcementTextColor || '#FFFFFF',
          }}
        >
          {isBn && header.announcementTextBn ? header.announcementTextBn : header.announcementText}
        </div>
      )}

      {/* Flagship Campaign Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{ backgroundColor: `${colors.surface}f2`, borderColor: colors.border }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setSelectedCategory('ALL')}>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white"
              style={{ backgroundColor: colors.primary }}
            >
              {storeName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <span
                className="text-xl font-extrabold tracking-tight block"
                style={{ fontFamily: headingFont }}
              >
                {storeName}
              </span>
              <span className="text-[10px] uppercase tracking-widest opacity-60">
                {isBn ? 'ফ্ল্যাগশিপ ক্যাম্পেইন স্টোর' : 'Official Brand & Campaign Showcase'}
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5">
            {categories.slice(0, 5).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className="text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-100 cursor-pointer"
                style={{
                  color: selectedCategory === cat ? colors.primary : colors.text,
                  opacity: selectedCategory === cat ? 1 : 0.7,
                }}
              >
                {cat === 'ALL' ? (isBn ? 'সব কালেকশন' : 'All Drops') : cat}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {header.showSearch && (
              <div className="relative hidden sm:block w-48">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isBn ? 'ক্যাম্পেইন খুঁজুন...' : 'Search drops...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border bg-transparent focus:outline-none"
                  style={{ borderColor: colors.border }}
                />
              </div>
            )}
            {header.showCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: colors.primary }}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{cartCount}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Flagship Split Campaign Hero */}
      {isSectionVisible(config, 'HERO') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 w-full">
          <div
            className="rounded-3xl p-8 sm:p-12 lg:p-16 text-white relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
            }}
          >
            <div className="max-w-2xl relative z-10">
              <span
                className="inline-block px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest mb-4"
                style={{ backgroundColor: colors.accent, color: '#FFFFFF' }}
              >
                {isBn && hero.badgeTextBn ? hero.badgeTextBn : hero.badgeText}
              </span>
              <h1
                className="text-3xl sm:text-5xl font-extrabold leading-tight mb-4"
                style={{ fontFamily: headingFont }}
              >
                {isBn && hero.headlineBn ? hero.headlineBn : hero.headline}
              </h1>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed mb-8">
                {isBn && hero.subheadlineBn ? hero.subheadlineBn : hero.subheadline}
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#campaign-products"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-white text-slate-900"
                >
                  <span>{isBn && hero.ctaTextBn ? hero.ctaTextBn : hero.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Multi-Banner Campaign Showcase Grid */}
      {isSectionVisible(config, 'CAMPAIGN_BANNERS') && campaignBanners && campaignBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 w-full">
          <div className="flex items-center justify-between mb-4">
            <h2
              className="text-xl sm:text-2xl font-extrabold"
              style={{ fontFamily: headingFont }}
            >
              {isBn ? 'চলমান ক্যাম্পেইন ও কালেকশন স্পটলাইট' : 'Active Campaign Spotlights'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaignBanners.map((banner) => (
              <div
                key={banner.id}
                className="rounded-2xl p-7 text-white flex flex-col justify-between min-h-[210px] shadow-xs"
                style={{ backgroundColor: banner.accentHex || colors.primary }}
              >
                <div>
                  <span className="inline-block px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-widest bg-white/20 mb-3">
                    {isBn ? banner.tagBn : banner.tagEn}
                  </span>
                  <h3 className="text-2xl font-extrabold mb-1.5">
                    {isBn ? banner.titleBn : banner.titleEn}
                  </h3>
                  <p className="text-xs text-white/85 max-w-md">
                    {isBn ? banner.subtitleBn : banner.subtitleEn}
                  </p>
                </div>
                <div className="mt-5">
                  <a
                    href="#campaign-products"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-white text-slate-900"
                  >
                    <span>{isBn ? banner.ctaBn : banner.ctaEn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Campaign Products */}
      {isSectionVisible(config, 'FEATURED') && (
        <main id="campaign-products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2
              className="text-2xl font-extrabold"
              style={{ fontFamily: headingFont }}
            >
              {isBn ? 'ক্যাম্পেইন ফিচার্ড প্রোডাক্টস' : 'Featured Campaign Collection'}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer"
                  style={{
                    backgroundColor: selectedCategory === cat ? colors.primary : colors.surface,
                    color: selectedCategory === cat ? '#FFFFFF' : colors.text,
                  }}
                >
                  {cat === 'ALL' ? (isBn ? 'সব' : 'All') : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {filteredProducts.map((product) => {
              const title = getProductName(product, isBn);
              const price = getSellingPrice(product);
              const mrp = getOriginalPrice(product);
              const hasDisc = mrp > price && price > 0;
              return (
                <div
                  key={product.id}
                  className="rounded-2xl border overflow-hidden flex flex-col justify-between transition-all hover:shadow-md"
                  style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                      <ProductVisual
                        title={title}
                        category={product.category || 'Showcase'}
                        imageUrl={product.imageUrl || product.photoUrl || product.image}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-5">
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-60 block mb-1">
                        {product.category || 'Edition'}
                      </span>
                      <h3
                        onClick={() => onQuickView(product)}
                        className="text-base font-bold cursor-pointer hover:underline"
                      >
                        {title}
                      </h3>
                    </div>
                  </div>
                  <div className="px-5 pb-5 flex items-center justify-between">
                    <div>
                      <span className="text-lg font-extrabold">৳{price.toLocaleString()}</span>
                      {hasDisc && (
                        <span className="text-xs line-through opacity-50 ml-2">৳{mrp.toLocaleString()}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToCart(product, 1)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: colors.primary }}
                    >
                      {isBn ? 'অর্ডার করুন' : 'Shop Now'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Brand Story Section */}
      {isSectionVisible(config, 'BRAND_STORY') && brandStory && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div
            className="rounded-3xl p-8 sm:p-12 border grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <div className="lg:col-span-7">
              <span className="text-xs font-extrabold uppercase tracking-widest block mb-2" style={{ color: colors.accent }}>
                {isBn ? brandStory.eyebrowBn : brandStory.eyebrowEn}
              </span>
              <h2
                className="text-2xl sm:text-4xl font-extrabold mb-4"
                style={{ fontFamily: headingFont }}
              >
                {isBn ? brandStory.headingBn : brandStory.headingEn}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed opacity-80">
                {isBn ? brandStory.bodyBn : brandStory.bodyEn}
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              {(brandStory.highlights || []).map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border flex items-center justify-between gap-3"
                  style={{ backgroundColor: colors.background, borderColor: colors.border }}
                >
                  <div className="flex items-center gap-3">
                    <Award className="w-5 h-5 shrink-0" style={{ color: colors.primary }} />
                    <span className="text-xs font-bold">{isBn ? item.labelBn : item.labelEn}</span>
                  </div>
                  <span className="text-sm font-black" style={{ color: colors.primary }}>
                    {isBn ? item.valueBn : item.valueEn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Verified Customer Highlights / Testimonials Section */}
      {isSectionVisible(config, 'TESTIMONIALS') && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 w-full">
          <h3 className="text-lg font-extrabold mb-4">
            {isBn ? 'ভেরিফাইড ক্রেতা অভিজ্ঞতা' : 'Verified Buyer Commitments'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                quote: isBn
                  ? 'অর্ডার করার সাথে সাথে পণ্যের আসল দাম এবং ক্যাশ অন ডেলিভারি নিশ্চিত করা হয়েছে।'
                  : 'Transparent pricing and fast doorstep verification across Bangladesh.',
                author: isBn ? 'ভেরিফাইড ক্রেতা — ঢাকা' : 'Verified Customer — Dhaka',
              },
              {
                quote: isBn
                  ? 'ক্যাম্পেইন কালেকশনের প্যাকেজিং এবং পণ্যের মান প্রত্যাশার চেয়েও চমৎকার।'
                  : 'Carefully inspected packaging and authentic merchant fulfillment.',
                author: isBn ? 'ভেরিফাইড ক্রেতা — চট্টগ্রাম' : 'Verified Customer — Chattogram',
              },
              {
                quote: isBn
                  ? 'সরাসরি স্টোর থেকে অর্ডার ট্র্যাকিং এবং দ্রুত কাস্টমার সাপোর্ট পেয়েছি।'
                  : 'Direct store support and reliable order confirmation workflow.',
                author: isBn ? 'ভেরিফাইড ক্রেতা — সিলেট' : 'Verified Customer — Sylhet',
              },
            ].map((t, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl border"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <div className="flex items-center gap-1 mb-2" style={{ color: colors.accent }}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase">Verified Order Experience</span>
                </div>
                <p className="text-xs leading-relaxed opacity-85 mb-3">"{t.quote}"</p>
                <div className="text-[11px] font-bold opacity-60">{t.author}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer
        className="border-t py-10 px-4 sm:px-6 lg:px-8 text-xs"
        style={{ backgroundColor: colors.primary, color: '#FFFFFF' }}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="font-bold text-sm">{storeName}</div>
            <div className="text-white/70 mt-0.5">
              {isBn && footer.customNoteBn ? footer.customNoteBn : footer.customNote}
            </div>
          </div>
          <div className="text-white/75">
            {socialLinks.phone || socialLinks.email || 'Official Campaign Storefront'}
          </div>
        </div>
      </footer>
    </div>
  );
};
