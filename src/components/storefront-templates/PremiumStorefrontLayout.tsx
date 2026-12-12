import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  Sparkles,
  ShieldCheck,
  Award,
  Crown,
  ArrowRight,
  Eye,
  Plus,
  Star,
  Check,
  Lock,
} from 'lucide-react';
import { StorefrontTemplateProps } from './MinimalStorefrontLayout';
import { formatBdt } from '../../utils/businessRules';
import { ProductVisual } from '../ProductVisual';

export const PremiumStorefrontLayout: React.FC<StorefrontTemplateProps> = ({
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
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const goldPrimary = config.colors.primary || '#d97706';
  const darkBg = config.colors.background || '#09090b';

  return (
    <div
      className="min-h-full font-serif text-zinc-100 selection:bg-amber-500 selection:text-black antialiased"
      style={{
        backgroundColor: darkBg,
        color: config.colors.text || '#fafafa',
      }}
    >
      {/* 1. Luxury Gold Announcement Bar */}
      {config.header.showAnnouncement && config.sections.visibility.ANNOUNCEMENT !== false && (
        <div className="py-2.5 px-4 text-center text-xs tracking-widest uppercase font-mono font-bold bg-[#141417] text-amber-400 border-b border-amber-900/40">
          {lang === 'bn'
            ? config.header.announcementTextBn || config.header.announcementText
            : config.header.announcementText}
        </div>
      )}

      {/* 2. Premium Luxury Navigation Header */}
      <header className="sticky top-0 z-30 bg-[#0c0c0e]/95 backdrop-blur-md border-b border-zinc-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-600 to-amber-300 p-0.5 shadow-lg shadow-amber-500/10">
              <div className="w-full h-full bg-zinc-950 rounded-full flex items-center justify-center">
                <Crown className="w-4 h-4 text-amber-400" />
              </div>
            </div>
            <div>
              <span className="text-xl sm:text-2xl font-light tracking-wider uppercase text-zinc-100">
                {lang === 'bn' && config.branding.storeNameBn
                  ? config.branding.storeNameBn
                  : config.branding.storeName}
              </span>
              <div className="text-[10px] tracking-widest font-mono text-amber-400/80 uppercase">
                {lang === 'bn' ? 'অরিজিনাল লাক্সারি সংগ্রহ' : 'Authentic Horology & Luxury'}
              </div>
            </div>
          </div>

          {/* Search */}
          {config.header.showSearch && (
            <div className="relative flex-1 max-w-xs hidden md:block">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'bn' ? 'লাক্সারি পণ্য খুঁজুন...' : 'Search master vault...'}
                className="w-full pl-9 pr-3 py-1.5 rounded-full border border-zinc-800 text-xs bg-zinc-900/80 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60 font-sans transition"
              />
            </div>
          )}

          {/* Cart with Gold Accent */}
          {config.header.showCart && (
            <button
              type="button"
              onClick={onOpenCart}
              data-testid="storefront-cart-btn"
              className="relative p-2.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 text-amber-400 transition cursor-pointer shadow-md"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-black text-[10px] font-bold font-mono flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* 3. Opulent Showcase Hero Banner */}
      {config.sections.visibility.HERO !== false && (
        <section className="relative overflow-hidden border-b border-zinc-800 bg-gradient-to-b from-zinc-950 via-[#121215] to-zinc-950 py-16 sm:py-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-amber-500/30 bg-amber-500/5 text-amber-400 font-mono text-[11px] tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? config.hero.badgeTextBn || config.hero.badgeText : config.hero.badgeText}</span>
            </div>
            <h1 className="text-3xl sm:text-6xl font-light tracking-tight text-white leading-tight">
              {lang === 'bn' ? config.hero.headlineBn || config.hero.headline : config.hero.headline}
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto font-sans font-light leading-relaxed">
              {lang === 'bn'
                ? config.hero.subheadlineBn || config.hero.subheadline
                : config.hero.subheadline}
            </p>
            <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="px-8 py-3 rounded-full bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-black font-sans font-bold text-xs tracking-wider uppercase hover:opacity-95 transition shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                {lang === 'bn' ? config.hero.ctaTextBn || config.hero.ctaText : config.hero.ctaText}
              </button>
            </div>
          </div>
          {/* Subtle gold radial backdrop */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        </section>
      )}

      {/* 4. Luxury Curated Collection Filter */}
      {config.sections.visibility.CURATED_COLLECTIONS !== false && categories.length > 0 && (
        <section className="border-b border-zinc-800 bg-[#0e0e11] py-4 sticky top-20 z-20 overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-4 py-1.5 rounded-full text-xs font-sans tracking-wider uppercase transition cursor-pointer shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
                  : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
              }`}
            >
              {lang === 'bn' ? 'সকল এক্সক্লুসিভ কালেকশন' : 'All Curations'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-sans tracking-wider uppercase transition cursor-pointer shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Premium Product Showcase */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-center justify-between mb-8 pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-sans tracking-widest uppercase text-zinc-400 font-bold">
              {lang === 'bn' ? 'সার্টিফাইড প্রিমিয়াম ক্যাটালগ' : 'The Certified Vault'}
            </h2>
          </div>
          <span className="text-xs font-mono text-zinc-500">
            {filteredProducts.length} {lang === 'bn' ? 'টি আইটেম' : 'Masterpieces'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 border border-zinc-800/80 rounded-2xl bg-zinc-950/50">
            <p className="text-zinc-500 text-sm font-sans">
              {lang === 'bn' ? 'কোনো লাক্সারি পণ্য পাওয়া যায়নি।' : 'No luxury items match this filter.'}
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-3 sm:gap-8 ${
              config.productGrid.columnsDesktop === 3
                ? 'grid-cols-2 md:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
            }`}
          >
            {filteredProducts.map((p) => {
              const price = p.sellingPriceBdt || p.priceBdt || 0;
              const originalPrice = p.originalPriceBdt || p.mrpBdt;

              return (
                <div
                  key={p.id}
                  data-testid={`product-card-${p.id}`}
                  onClick={() => onQuickView && onQuickView(p)}
                  className="group relative rounded-2xl border border-zinc-800 bg-[#121215] overflow-hidden hover:border-amber-500/40 hover:shadow-2xl hover:shadow-amber-500/5 transition-all duration-300 flex flex-col justify-between cursor-pointer"
                >
                  {/* Photo & Badge */}
                  <div className="relative aspect-4/5 overflow-hidden bg-zinc-900">
                    <ProductVisual
                      imageUrl={p.imageUrl || p.photoUrl}
                      title={p.title}
                      category={p.category}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex flex-col gap-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-amber-400 text-[10px] font-mono tracking-widest border border-amber-500/30">
                        AUTHENTIC
                      </span>
                    </div>

                    {config.productGrid.showQuickAdd && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToCart && onAddToCart(p, 1);
                        }}
                        data-testid={`add-to-cart-btn-${p.id}`}
                        className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-black text-xs font-sans font-bold flex items-center gap-1 shadow-lg transition-transform transform translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'অর্ডার' : 'Reserve'}</span>
                      </button>
                    )}
                  </div>

                  {/* Card Details */}
                  <div className="p-5 space-y-2">
                    <div className="text-[11px] font-mono text-amber-400/80 tracking-widest uppercase">
                      {p.category || 'High Horology'}
                    </div>
                    <h3 className="text-sm font-medium text-zinc-100 group-hover:text-amber-300 transition line-clamp-2">
                      {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                    </h3>
                    <div className="pt-2 flex items-baseline justify-between border-t border-zinc-800/60 font-sans">
                      <span className="text-base font-bold text-amber-400 font-mono">
                        {formatBdt(price, lang)}
                      </span>
                      {originalPrice && originalPrice > price && (
                        <span className="text-xs font-mono line-through text-zinc-500">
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

      {/* 6. VIP White-Glove Concierge Section */}
      {config.sections.visibility.VIP_CONCIERGE !== false && (
        <section className="border-t border-zinc-800 bg-[#0e0e11] py-14">
          <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 text-center font-sans">
            <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 space-y-3">
              <Award className="w-7 h-7 text-amber-400 mx-auto" />
              <h4 className="text-sm font-bold tracking-wider uppercase text-zinc-200">
                {lang === 'bn' ? '১০০% সার্টিফাইড পণ্য' : 'Guaranteed Authenticity'}
              </h4>
              <p className="text-xs text-zinc-400 font-light leading-relaxed">
                {lang === 'bn'
                  ? 'প্রতিটি লাক্সারি ঘড়ি ও আইটেমের সাথে অফিসিয়াল ব্র্যান্ড ভেরিফিকেশন'
                  : 'Every piece is accompanied by its certificate of origin and inspection documentation.'}
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 space-y-3">
              <ShieldCheck className="w-7 h-7 text-amber-400 mx-auto" />
              <h4 className="text-sm font-bold tracking-wider uppercase text-zinc-200">
                {lang === 'bn' ? 'ইন্স্যুরড সিকিউর ডেলিভারি' : 'Insured Doorstep Transit'}
              </h4>
              <p className="text-xs text-zinc-400 font-light leading-relaxed">
                {lang === 'bn'
                  ? 'সম্পূর্ণ সুরক্ষিত ও প্রিমিয়াম প্যাকেজিংয়ে দ্রুত কুরিয়ার ডেলিভারি'
                  : 'Tamper-evident luxury packaging with full transit insurance across Bangladesh.'}
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 space-y-3">
              <Lock className="w-7 h-7 text-amber-400 mx-auto" />
              <h4 className="text-sm font-bold tracking-wider uppercase text-zinc-200">
                {lang === 'bn' ? 'ভিআইপি কনসিয়ার্জ সাপোর্ট' : 'Private Concierge'}
              </h4>
              <p className="text-xs text-zinc-400 font-light leading-relaxed">
                {lang === 'bn'
                  ? 'সরাসরি হোয়াটসঅ্যাপ ও ফোনে সার্বক্ষণিক প্রাইভেট অ্যাসিস্ট্যান্স'
                  : 'Dedicated advisor support via WhatsApp for special requests and private showings.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 7. Luxury Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#08080a] py-10 font-sans text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <span className="font-serif text-base font-light text-zinc-200 tracking-wider">
              {config.branding.storeName}
            </span>
            <p className="text-[11px] text-zinc-500 mt-1">
              © {new Date().getFullYear()} {config.branding.storeName}. All rights reserved.
            </p>
          </div>
          <div className="flex items-center gap-6 font-mono text-[11px] text-zinc-400">
            {config.socialLinks.whatsapp && (
              <a
                href={`https://wa.me/${config.socialLinks.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-amber-400 transition"
              >
                WhatsApp Concierge
              </a>
            )}
            {config.socialLinks.phone && (
              <a href={`tel:${config.socialLinks.phone}`} className="hover:text-amber-400 transition">
                {config.socialLinks.phone}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
