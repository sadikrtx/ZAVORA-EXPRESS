import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  Zap,
  Flame,
  Truck,
  ShieldCheck,
  RotateCcw,
  Star,
  Plus,
  ArrowRight,
  Sparkles,
  Layers,
  Tag,
  Check,
} from 'lucide-react';
import { StorefrontTemplateProps } from './MinimalStorefrontLayout';
import { formatBdt } from '../../utils/businessRules';
import { ProductVisual } from '../ProductVisual';

export const ModernShopLayout: React.FC<StorefrontTemplateProps> = ({
  config,
  products = [],
  lang,
  onAddToCart,
  onQuickView,
  onOpenCart,
  cartCount = 0,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterTab, setActiveFilterTab] = useState<'ALL' | 'FEATURED' | 'DEALS'>('ALL');

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.titleBn?.toLowerCase().includes(searchQuery.toLowerCase());
      const original = p.originalPriceBdt || p.mrpBdt;
      const price = p.sellingPriceBdt || p.priceBdt || 0;
      const hasDiscount = original && original > price;

      if (activeFilterTab === 'DEALS' && !hasDiscount) return false;
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery, activeFilterTab]);

  const primaryBlue = config.colors.primary || '#2563eb';
  const orangeAccent = config.colors.accent || '#f97316';

  return (
    <div
      className="min-h-full font-sans antialiased text-slate-900 bg-slate-50"
      style={{
        backgroundColor: config.colors.background || '#f8fafc',
        fontFamily: config.typography.fontFamily || "'Plus Jakarta Sans', sans-serif",
      }}
    >
      {/* 1. Dynamic Tech Announcement Bar */}
      {config.header.showAnnouncement && config.sections.visibility.ANNOUNCEMENT !== false && (
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white text-xs py-2 px-4 flex items-center justify-center gap-2 font-medium">
          <Zap className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
          <span>
            {lang === 'bn'
              ? config.header.announcementTextBn || config.header.announcementText
              : config.header.announcementText}
          </span>
        </div>
      )}

      {/* 2. Mega Search Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shadow-md shadow-blue-500/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                {lang === 'bn' && config.branding.storeNameBn
                  ? config.branding.storeNameBn
                  : config.branding.storeName}
              </span>
              <div className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">
                {lang === 'bn' ? 'অফিশিয়াল গ্যাজেট হাব' : 'Smart Electronics Hub'}
              </div>
            </div>
          </div>

          {/* Prominent Center Search Bar */}
          {config.header.showSearch && (
            <div className="relative flex-1 max-w-lg hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'স্মার্টওয়াচ, ইয়ারবাডস বা মডেল দিয়ে খুঁজুন...'
                    : 'Search gadgets, models, wireless audio...'
                }
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition shadow-inner"
              />
            </div>
          )}

          {/* Cart Button */}
          {config.header.showCart && (
            <button
              type="button"
              onClick={onOpenCart}
              data-testid="storefront-cart-btn"
              className="relative flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'কার্ট' : 'Cart'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white font-mono text-[10px]">
                {cartCount}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* 3. Tech Hero Banner with Flash Badge */}
      {config.sections.visibility.HERO !== false && (
        <section className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white py-12 sm:py-16 px-4">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500 text-white font-bold text-xs uppercase tracking-wider shadow-sm">
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span>{lang === 'bn' ? config.hero.badgeTextBn || config.hero.badgeText : config.hero.badgeText}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                {lang === 'bn' ? config.hero.headlineBn || config.hero.headline : config.hero.headline}
              </h1>
              <p className="text-sm sm:text-base text-blue-100 max-w-lg font-normal leading-relaxed">
                {lang === 'bn'
                  ? config.hero.subheadlineBn || config.hero.subheadline
                  : config.hero.subheadline}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className="px-6 py-2.5 rounded-xl bg-white text-blue-700 font-bold text-xs hover:bg-blue-50 transition shadow-md cursor-pointer flex items-center gap-2"
                >
                  <span>{lang === 'bn' ? config.hero.ctaTextBn || config.hero.ctaText : config.hero.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="text-xs text-blue-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{lang === 'bn' ? '১০০% অরিজিনাল ব্র্যান্ড' : 'Official Warranty Included'}</span>
                </div>
              </div>
            </div>

            {/* Quick Hero Feature Highlights Card */}
            <div className="grid grid-cols-2 gap-3 bg-white/10 p-5 rounded-2xl backdrop-blur-md border border-white/10">
              <div className="p-3 rounded-xl bg-white/10 space-y-1">
                <div className="text-amber-300 font-bold text-lg font-mono">64 Districts</div>
                <div className="text-xs text-blue-100 font-medium">Cash on Delivery</div>
              </div>
              <div className="p-3 rounded-xl bg-white/10 space-y-1">
                <div className="text-emerald-300 font-bold text-lg font-mono">3 Days</div>
                <div className="text-xs text-blue-100 font-medium">Hassle-Free Return</div>
              </div>
              <div className="p-3 rounded-xl bg-white/10 space-y-1">
                <div className="text-cyan-300 font-bold text-lg font-mono">100% Genuine</div>
                <div className="text-xs text-blue-100 font-medium">Direct Manufacturer</div>
              </div>
              <div className="p-3 rounded-xl bg-white/10 space-y-1">
                <div className="text-rose-300 font-bold text-lg font-mono">Live Hotline</div>
                <div className="text-xs text-blue-100 font-medium">Instant WhatsApp Help</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Category Shortcut Bubble Pills */}
      {config.sections.visibility.CATEGORY_SHORTCUTS !== false && categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Departments'}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
                }`}
              >
                <span>{cat}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Product Grid with Tabs (All, Deals) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveFilterTab('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeFilterTab === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'bn' ? 'সব পণ্য' : 'All Products'}
            </button>
            <button
              type="button"
              onClick={() => setActiveFilterTab('DEALS')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeFilterTab === 'DEALS' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ডিসকাউন্ট ডিলস' : 'Top Deals'}</span>
            </button>
          </div>

          <span className="text-xs font-mono text-slate-500">
            {filteredProducts.length} {lang === 'bn' ? 'টি পণ্য পাওয়া গেছে' : 'items available'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
            <p className="text-slate-600 text-sm font-semibold">
              {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found for this filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setActiveFilterTab('ALL');
              }}
              className="text-xs text-blue-600 font-bold hover:underline"
            >
              {lang === 'bn' ? 'সকল ফিল্টার রিসেট করুন' : 'Reset filters'}
            </button>
          </div>
        ) : (
          <div
            className={`grid gap-5 sm:gap-6 ${
              config.productGrid.columnsDesktop === 3
                ? 'grid-cols-2 md:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
            }`}
          >
            {filteredProducts.map((p) => {
              const price = p.sellingPriceBdt || p.priceBdt || 0;
              const originalPrice = p.originalPriceBdt || p.mrpBdt;
              const discount = originalPrice && originalPrice > price ? originalPrice - price : 0;
              const percent = originalPrice && originalPrice > price ? Math.round((discount / originalPrice) * 100) : 0;

              return (
                <div
                  key={p.id}
                  data-testid={`product-card-${p.id}`}
                  onClick={() => onQuickView && onQuickView(p)}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-blue-400 hover:shadow-lg transition-all flex flex-col justify-between cursor-pointer"
                >
                  {/* Photo & Discount Badge */}
                  <div className="relative aspect-square bg-slate-100 overflow-hidden">
                    <ProductVisual
                      imageUrl={p.imageUrl || p.photoUrl}
                      title={p.title}
                      category={p.category}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {config.productGrid.showDiscountBadge && percent > 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-orange-500 text-white font-extrabold text-[10px] font-mono shadow-sm">
                        -{percent}%
                      </span>
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-xs text-slate-700 text-[10px] font-mono font-bold border border-slate-200">
                      COD
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 font-mono uppercase">
                        {p.category || 'Tech'}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 mt-0.5 group-hover:text-blue-600 transition">
                        {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                      </h3>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm sm:text-base font-extrabold text-slate-900 font-mono">
                          {formatBdt(price, lang)}
                        </div>
                        {originalPrice && originalPrice > price && (
                          <div className="text-[10px] font-mono text-slate-400 line-through">
                            {formatBdt(originalPrice, lang)}
                          </div>
                        )}
                      </div>

                      {/* 1-Click Fast Add To Cart */}
                      {config.productGrid.showQuickAdd && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart && onAddToCart(p, 1);
                          }}
                          data-testid={`add-to-cart-btn-${p.id}`}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{lang === 'bn' ? 'কিনুন' : 'Add'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 6. Trust Highlights */}
      {config.sections.visibility.TRUST_GUARANTEE !== false && (
        <section className="bg-white border-t border-slate-200 py-10">
          <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="p-4 rounded-xl bg-slate-50 space-y-1">
              <Truck className="w-6 h-6 text-blue-600 mx-auto" />
              <h4 className="text-xs font-bold text-slate-900">{lang === 'bn' ? 'সারা দেশে ক্যাশ অন ডেলিভারি' : 'Cash On Delivery'}</h4>
              <p className="text-[11px] text-slate-500">{lang === 'bn' ? 'পণ্য হাতে পেয়ে টাকা পরিশোধ করুন' : 'Pay when you receive the product'}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 space-y-1">
              <ShieldCheck className="w-6 h-6 text-blue-600 mx-auto" />
              <h4 className="text-xs font-bold text-slate-900">{lang === 'bn' ? '১০০% অফিশিয়াল ওয়ারেন্টি' : 'Brand Warranty'}</h4>
              <p className="text-[11px] text-slate-500">{lang === 'bn' ? 'নিশ্চিন্তে ব্যবহার করুন আসল ব্র্যান্ড গ্যাজেট' : '100% genuine guaranteed items'}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 space-y-1">
              <RotateCcw className="w-6 h-6 text-blue-600 mx-auto" />
              <h4 className="text-xs font-bold text-slate-900">{lang === 'bn' ? '৩ দিনের রিপ্লেসমেন্ট' : 'Easy 3-Day Return'}</h4>
              <p className="text-[11px] text-slate-500">{lang === 'bn' ? 'ত্রুটিযুক্ত পণ্যে দ্রুত সমাধান' : 'Fast replacement for defective goods'}</p>
            </div>
          </div>
        </section>
      )}

      {/* 7. Comprehensive Tech Footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 text-xs">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <span className="font-extrabold text-white text-base">
              {config.branding.storeName}
            </span>
            <p className="text-[11px] text-slate-500 mt-1">
              © {new Date().getFullYear()} {config.branding.storeName}. All rights reserved.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            {config.socialLinks.whatsapp && (
              <a
                href={`https://wa.me/${config.socialLinks.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-blue-400 transition"
              >
                WhatsApp Order
              </a>
            )}
            {config.socialLinks.phone && (
              <a href={`tel:${config.socialLinks.phone}`} className="hover:text-blue-400 transition">
                Hotline: {config.socialLinks.phone}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
