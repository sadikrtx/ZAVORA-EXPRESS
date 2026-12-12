import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  Heart,
  Sparkles,
  Flame,
  Star,
  Plus,
  ArrowRight,
  Truck,
  ShieldCheck,
  Instagram,
  MessageCircle,
} from 'lucide-react';
import { StorefrontTemplateProps } from './MinimalStorefrontLayout';
import { formatBdt } from '../../utils/businessRules';
import { ProductVisual } from '../ProductVisual';

export const TrendyStorefrontLayout: React.FC<StorefrontTemplateProps> = ({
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
  const [activeStoryTag, setActiveStoryTag] = useState<string>('ALL');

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

  const pinkPrimary = config.colors.primary || '#ec4899';
  const roseAccent = config.colors.accent || '#8b5cf6';

  // Story bubble categories
  const storyBubbles = [
    { id: 'ALL', name: lang === 'bn' ? 'সব ট্রেন্ড' : 'All Drops', emoji: '✨' },
    { id: 'viral', name: lang === 'bn' ? 'ভাইরাল' : 'Viral', emoji: '🔥' },
    { id: 'glow', name: lang === 'bn' ? 'গ্লো বিউটি' : 'Glow', emoji: '🌸' },
    { id: 'korean', name: lang === 'bn' ? 'কোরিয়ান' : 'K-Beauty', emoji: '🇰🇷' },
    { id: 'offers', name: lang === 'bn' ? 'বান্ডেল অফার' : 'Bundles', emoji: '🎁' },
  ];

  return (
    <div
      className="min-h-full font-sans antialiased text-slate-900 bg-rose-50/40"
      style={{
        backgroundColor: config.colors.background || '#fff1f2',
        fontFamily: config.typography.fontFamily || "'Poppins', sans-serif",
      }}
    >
      {/* 1. Vibrant Campaign Ribbon Announcement */}
      {config.header.showAnnouncement && config.sections.visibility.ANNOUNCEMENT !== false && (
        <div className="bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white text-xs py-2 px-4 text-center font-bold tracking-wide shadow-xs flex items-center justify-center gap-2">
          <Sparkles className="w-3.5 h-3.5 animate-spin" />
          <span>
            {lang === 'bn'
              ? config.header.announcementTextBn || config.header.announcementText
              : config.header.announcementText}
          </span>
        </div>
      )}

      {/* 2. Vibrant Pill Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-rose-200/60 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo with Cute Glow */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 to-rose-400 text-white flex items-center justify-center shadow-md shadow-pink-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                {lang === 'bn' && config.branding.storeNameBn
                  ? config.branding.storeNameBn
                  : config.branding.storeName}
              </span>
              <div className="text-[10px] text-pink-600 font-bold uppercase tracking-wider">
                {lang === 'bn' ? 'ট্রেন্ডি বিউটি শপ' : 'Viral Beauty & Drops'}
              </div>
            </div>
          </div>

          {/* Search Box */}
          {config.header.showSearch && (
            <div className="relative flex-1 max-w-sm hidden sm:block">
              <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'bn' ? 'সেরাম, লিপস্টিক বা ট্রেন্ড খুঁজুন...' : 'Search viral beauty & drops...'}
                className="w-full pl-10 pr-3 py-1.5 rounded-full border border-rose-200 bg-rose-50/50 text-xs text-slate-800 placeholder:text-rose-300 focus:bg-white focus:outline-none focus:border-pink-500 transition"
              />
            </div>
          )}

          {/* Cart Pill */}
          {config.header.showCart && (
            <button
              type="button"
              onClick={onOpenCart}
              data-testid="storefront-cart-btn"
              className="relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:opacity-90 text-white font-bold text-xs shadow-md shadow-pink-500/20 transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{cartCount}</span>
            </button>
          )}
        </div>
      </header>

      {/* 3. Story Highlight Bubbles (Instagram/TikTok style) */}
      {config.sections.visibility.STORY_BUBBLES !== false && (
        <section className="bg-white/70 border-b border-rose-100 py-3 overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-start sm:justify-center gap-4 sm:gap-6">
            {storyBubbles.map((sb) => {
              const isActive = activeStoryTag === sb.id;
              return (
                <button
                  key={sb.id}
                  type="button"
                  onClick={() => setActiveStoryTag(sb.id)}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                >
                  <div
                    className={`w-14 h-14 rounded-full p-0.5 transition-all ${
                      isActive
                        ? 'bg-gradient-to-tr from-pink-500 via-rose-500 to-purple-500 ring-2 ring-pink-400 ring-offset-2'
                        : 'bg-gradient-to-tr from-rose-200 to-pink-200 group-hover:from-pink-400 group-hover:to-purple-400'
                    }`}
                  >
                    <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-xl shadow-inner">
                      {sb.emoji}
                    </div>
                  </div>
                  <span className={`text-[11px] font-bold ${isActive ? 'text-pink-600' : 'text-slate-600'}`}>
                    {sb.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Trendy Hero Story Banner */}
      {config.sections.visibility.HERO !== false && (
        <section className="relative overflow-hidden bg-gradient-to-r from-rose-400 via-pink-500 to-purple-600 text-white py-14 sm:py-20 px-4">
          <div className="max-w-4xl mx-auto text-center space-y-4 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-white/20 backdrop-blur-md text-white font-bold text-xs uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5 fill-current text-amber-300" />
              <span>{lang === 'bn' ? config.hero.badgeTextBn || config.hero.badgeText : config.hero.badgeText}</span>
            </span>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              {lang === 'bn' ? config.hero.headlineBn || config.hero.headline : config.hero.headline}
            </h1>
            <p className="text-sm sm:text-base text-rose-100 max-w-xl mx-auto font-medium">
              {lang === 'bn'
                ? config.hero.subheadlineBn || config.hero.subheadline
                : config.hero.subheadline}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="px-8 py-3 rounded-full bg-white text-pink-600 font-black text-xs uppercase tracking-wider hover:bg-rose-50 transition shadow-xl cursor-pointer"
              >
                {lang === 'bn' ? config.hero.ctaTextBn || config.hero.ctaText : config.hero.ctaText}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 5. Trending Product Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-ping" />
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {lang === 'bn' ? '🔥 ভাইরাল ট্রেন্ডিং ড্রপস' : '🔥 Viral Drops & Favorites'}
            </h2>
          </div>
          <span className="text-xs font-mono text-pink-600 font-bold">
            {filteredProducts.length} {lang === 'bn' ? 'টি পণ্য' : 'hot items'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-rose-200 p-8 space-y-2">
            <p className="text-slate-600 text-sm font-semibold">
              {lang === 'bn' ? 'কোনো ট্রেন্ডিং পণ্য পাওয়া যায়নি।' : 'No trendy items match this filter.'}
            </p>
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

              return (
                <div
                  key={p.id}
                  data-testid={`product-card-${p.id}`}
                  onClick={() => onQuickView && onQuickView(p)}
                  className="group bg-white rounded-3xl border border-rose-200/80 overflow-hidden hover:border-pink-400 hover:shadow-xl hover:shadow-pink-500/10 transition-all flex flex-col justify-between cursor-pointer"
                >
                  {/* Photo with rounded bubble top */}
                  <div className="relative aspect-square bg-rose-50/50 overflow-hidden">
                    <ProductVisual
                      imageUrl={p.imageUrl || p.photoUrl}
                      title={p.title}
                      category={p.category}
                      className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-pink-500 text-white font-black text-[9px] uppercase tracking-wider shadow-sm">
                      VIRAL
                    </span>
                    {config.productGrid.showQuickAdd && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToCart && onAddToCart(p, 1);
                        }}
                        data-testid={`add-to-cart-btn-${p.id}`}
                        className="absolute bottom-2.5 right-2.5 p-2 rounded-full bg-white text-pink-600 shadow-md hover:bg-pink-500 hover:text-white transition cursor-pointer"
                        title="Add to Bag"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">
                        {p.category || 'Beauty'}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 mt-0.5 group-hover:text-pink-600 transition">
                        {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                      </h3>
                    </div>

                    <div className="pt-2 border-t border-rose-100 flex items-center justify-between">
                      <div>
                        <div className="text-sm sm:text-base font-extrabold text-pink-600 font-mono">
                          {formatBdt(price, lang)}
                        </div>
                        {originalPrice && originalPrice > price && (
                          <div className="text-[10px] font-mono text-slate-400 line-through">
                            {formatBdt(originalPrice, lang)}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {lang === 'bn' ? 'স্টকে আছে' : 'In Stock'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 6. Social Community Buzz Section */}
      {config.sections.visibility.SOCIAL_BUZZ !== false && (
        <section className="bg-white border-t border-rose-200/80 py-12">
          <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
            <Instagram className="w-8 h-8 text-pink-500 mx-auto" />
            <h3 className="text-lg font-black text-slate-900">
              {lang === 'bn' ? 'সোশ্যাল মিডিয়ায় আমাদের সাথে যুক্ত হোন' : 'Join Our Vibrant Community'}
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {lang === 'bn'
                ? 'রোজ নতুন ট্রেন্ডিং বিউটি হ্যাকস, স্কিনকেয়ার টিপস এবং এক্সক্লুসিভ ডিসকাউন্ট ভাউচার পান।'
                : 'Follow our daily drops, influencer skincare routines, and flash giveaway coupons.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {config.socialLinks.instagram && (
                <a
                  href={config.socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2 rounded-full bg-pink-50 text-pink-600 hover:bg-pink-100 border border-pink-200 font-bold text-xs transition"
                >
                  Instagram
                </a>
              )}
              {config.socialLinks.tiktok && (
                <a
                  href={config.socialLinks.tiktok}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2 rounded-full bg-slate-900 text-white hover:bg-slate-800 font-bold text-xs transition"
                >
                  TikTok
                </a>
              )}
              {config.socialLinks.whatsapp && (
                <a
                  href={`https://wa.me/${config.socialLinks.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs transition"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 7. Footer */}
      <footer className="border-t border-rose-200/80 bg-rose-50 py-8 text-center text-xs text-slate-500 space-y-2">
        <p className="font-bold text-slate-700">{config.branding.storeName}</p>
        <p className="text-[11px] text-slate-400">
          © {new Date().getFullYear()} {config.branding.storeName}. All rights reserved.
        </p>
      </footer>
    </div>
  );
};
