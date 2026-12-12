import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  ArrowRight,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Star,
  Plus,
  Eye,
  Heart,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { ResellerStoreThemeConfig } from '../../utils/themeTemplates';
import { LanguageCode, formatBdt } from '../../utils/businessRules';
import { ProductVisual } from '../ProductVisual';

export interface StorefrontTemplateProps {
  config: ResellerStoreThemeConfig;
  products: any[];
  lang: LanguageCode;
  onAddToCart?: (product: any, qty?: number) => void;
  onQuickView?: (product: any) => void;
  onOpenCart?: () => void;
  cartCount?: number;
  isPreview?: boolean;
}

export const MinimalStorefrontLayout: React.FC<StorefrontTemplateProps> = ({
  config,
  products = [],
  lang,
  onAddToCart,
  onQuickView,
  onOpenCart,
  cartCount = 0,
  isPreview = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.titleBn?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const primaryColor = config.colors.primary || '#18181b';
  const accentColor = config.colors.accent || '#9333ea';

  return (
    <div
      className="min-h-full font-sans antialiased text-slate-900 selection:bg-slate-900 selection:text-white"
      style={{
        backgroundColor: config.colors.background || '#ffffff',
        color: config.colors.text || '#09090b',
        fontFamily: config.typography.fontFamily || "'Inter', sans-serif",
      }}
    >
      {/* 1. Announcement Bar */}
      {config.header.showAnnouncement && config.sections.visibility.ANNOUNCEMENT !== false && (
        <div
          className="py-2 px-4 text-center text-xs tracking-wide font-medium transition-colors"
          style={{
            backgroundColor: config.header.announcementBgColor || primaryColor,
            color: config.header.announcementTextColor || '#ffffff',
          }}
        >
          {lang === 'bn'
            ? config.header.announcementTextBn || config.header.announcementText
            : config.header.announcementText}
        </div>
      )}

      {/* 2. Minimal Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo / Brand Name */}
          <div className="flex items-center gap-3">
            {config.branding.logoUrl ? (
              <img
                src={config.branding.logoUrl}
                alt={config.branding.storeName}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <span className="text-xl font-bold tracking-tight text-zinc-900 font-serif">
                {lang === 'bn' && config.branding.storeNameBn
                  ? config.branding.storeNameBn
                  : config.branding.storeName}
              </span>
            )}
            <span className="hidden sm:inline-block text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 border border-zinc-200">
              MINIMAL
            </span>
          </div>

          {/* Search Box */}
          {config.header.showSearch && (
            <div className="relative flex-1 max-w-sm hidden sm:block">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'bn' ? 'পণ্য খুঁজুন...' : 'Search collection...'}
                className="w-full pl-9 pr-3 py-1.5 rounded-full border border-zinc-200 text-xs bg-zinc-50/50 focus:bg-white focus:outline-none focus:border-zinc-400 transition"
              />
            </div>
          )}

          {/* Cart Icon */}
          {config.header.showCart && (
            <button
              type="button"
              onClick={onOpenCart}
              data-testid="storefront-cart-btn"
              className="relative p-2 rounded-full hover:bg-zinc-100 text-zinc-800 transition cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-zinc-900 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* 3. Minimal Hero Banner */}
      {config.sections.visibility.HERO !== false && (
        <section className="border-b border-zinc-200/80 bg-zinc-50/50 py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
            <span className="inline-block text-[11px] font-bold tracking-widest uppercase text-zinc-500 font-mono">
              {lang === 'bn' ? config.hero.badgeTextBn || config.hero.badgeText : config.hero.badgeText}
            </span>
            <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-zinc-900 font-serif">
              {lang === 'bn' ? config.hero.headlineBn || config.hero.headline : config.hero.headline}
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 max-w-2xl mx-auto font-light leading-relaxed">
              {lang === 'bn'
                ? config.hero.subheadlineBn || config.hero.subheadline
                : config.hero.subheadline}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition shadow-xs cursor-pointer"
              >
                <span>{lang === 'bn' ? config.hero.ctaTextBn || config.hero.ctaText : config.hero.ctaText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4. Category Bar */}
      {config.sections.visibility.CATEGORIES !== false && categories.length > 0 && (
        <nav className="border-b border-zinc-200/60 bg-white sticky top-16 z-20 overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-2 py-3">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              {lang === 'bn' ? 'সকল কালেকশন' : 'All Collections'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* 5. Spacious Product Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-6">
          <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">
            {filteredProducts.length} {lang === 'bn' ? 'টি পণ্য পাওয়া গেছে' : 'pieces available'}
          </div>
          {selectedCategory !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className="text-xs text-zinc-500 hover:text-zinc-900 underline cursor-pointer"
            >
              {lang === 'bn' ? 'ফিল্টার ক্লিয়ার করুন' : 'Clear filter'}
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-200 rounded-2xl bg-zinc-50/50">
            <p className="text-zinc-500 text-sm font-light">
              {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found in this selection.'}
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-6 sm:gap-8 ${
              config.productGrid.columnsDesktop === 3
                ? 'grid-cols-2 md:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
            }`}
          >
            {filteredProducts.map((p) => {
              const price = p.sellingPriceBdt || p.priceBdt || 0;
              const originalPrice = p.originalPriceBdt || p.mrpBdt;
              const discount = originalPrice && originalPrice > price ? originalPrice - price : 0;

              return (
                <div
                  key={p.id}
                  data-testid={`product-card-${p.id}`}
                  className="group flex flex-col justify-between space-y-3 cursor-pointer"
                  onClick={() => onQuickView && onQuickView(p)}
                >
                  {/* Image Container with Soft Zoom */}
                  <div className="relative aspect-3/4 rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200/60">
                    <ProductVisual
                      imageUrl={p.imageUrl || p.photoUrl}
                      title={p.title}
                      category={p.category}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {config.productGrid.showDiscountBadge && discount > 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-zinc-900/90 text-white text-[10px] font-mono tracking-wider">
                        -৳{discount}
                      </span>
                    )}
                    {config.productGrid.showQuickAdd && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToCart && onAddToCart(p, 1);
                        }}
                        data-testid={`add-to-cart-btn-${p.id}`}
                        className="absolute bottom-2.5 right-2.5 p-2 rounded-full bg-white/95 text-zinc-900 shadow-md hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
                        title={lang === 'bn' ? 'ব্যাগে যোগ করুন' : 'Add to Bag'}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Minimal Metadata */}
                  <div className="space-y-1">
                    <div className="text-[11px] text-zinc-400 font-mono uppercase tracking-wider">
                      {p.category || 'Collection'}
                    </div>
                    <h3 className="text-xs sm:text-sm font-medium text-zinc-900 line-clamp-2 group-hover:text-zinc-600 transition">
                      {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                    </h3>
                    <div className="flex items-baseline gap-2 pt-0.5">
                      <span className="text-xs sm:text-sm font-semibold font-mono text-zinc-900">
                        {formatBdt(price, lang)}
                      </span>
                      {originalPrice && originalPrice > price && (
                        <span className="text-[11px] font-mono line-through text-zinc-400">
                          {formatBdt(originalPrice, lang)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 6. Minimal Trust Highlights */}
      {config.sections.visibility.TRUST_HIGHLIGHTS !== false && (
        <section className="border-t border-zinc-200/80 bg-zinc-50/50 py-10 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="flex flex-col items-center space-y-1.5">
              <Truck className="w-5 h-5 text-zinc-700" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                {lang === 'bn' ? 'দ্রুত ডেলিভারি' : 'Reliable Shipping'}
              </h4>
              <p className="text-[11px] text-zinc-500 max-w-xs font-light">
                {lang === 'bn' ? 'সারা বাংলাদেশে নির্ভরযোগ্য হোম ডেলিভারি' : 'Doorstep fulfillment across all 64 districts'}
              </p>
            </div>
            <div className="flex flex-col items-center space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-zinc-700" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                {lang === 'bn' ? '১০০% আসল পণ্য' : 'Authentic Products'}
              </h4>
              <p className="text-[11px] text-zinc-500 max-w-xs font-light">
                {lang === 'bn' ? 'প্রতিটি পণ্যে শতভাগ কোয়ালিটি নিশ্চয়তা' : 'Directly sourced with strict quality inspection'}
              </p>
            </div>
            <div className="flex flex-col items-center space-y-1.5">
              <CheckCircle2 className="w-5 h-5 text-zinc-700" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                {lang === 'bn' ? 'সহজ রিটার্ন' : 'Easy Exchange'}
              </h4>
              <p className="text-[11px] text-zinc-500 max-w-xs font-light">
                {lang === 'bn' ? 'সমস্যা হলে দ্রুত পরিবর্তনের সুবিধা' : 'Hassle-free 7-day doorstep replacement guarantee'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 7. Simple Footer */}
      <footer className="border-t border-zinc-200 bg-white py-8 text-center text-xs text-zinc-500 font-light space-y-3">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} {config.branding.storeName}. All rights reserved.</p>
          {config.footer.customNote && (
            <p className="text-[11px] text-zinc-400">
              {lang === 'bn' ? config.footer.customNoteBn || config.footer.customNote : config.footer.customNote}
            </p>
          )}
          <div className="flex items-center gap-4 text-xs">
            {config.socialLinks.whatsapp && (
              <a
                href={`https://wa.me/${config.socialLinks.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-zinc-900 transition"
              >
                WhatsApp
              </a>
            )}
            {config.socialLinks.phone && (
              <a href={`tel:${config.socialLinks.phone}`} className="hover:text-zinc-900 transition">
                {config.socialLinks.phone}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
