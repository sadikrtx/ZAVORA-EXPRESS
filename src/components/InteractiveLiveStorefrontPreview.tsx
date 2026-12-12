import React, { useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  ShoppingBag,
  Phone,
  MessageCircle,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Eye,
  Sliders,
} from 'lucide-react';
import { CleanBrandingVideoPlayer } from './CleanBrandingVideoPlayer';

interface InteractiveLiveStorefrontPreviewProps {
  store: {
    slug: string;
    name: string;
    nameBn?: string | null;
    tagline?: string | null;
    taglineBn?: string | null;
    primaryColor?: string;
    accentColor?: string;
    avatarUrl?: string | null;
    logoUrl?: string | null;
    coverUrl?: string | null;
    announcementText?: string | null;
    announcementEnabled?: boolean;
    trustBadgesJson?: string;
    bannersJson?: string;
    contactPhone?: string | null;
    whatsappNumber?: string | null;
    freeDeliveryMinBdt?: number;
    deliveryInsideDhakaBdt?: number;
  };
  products: any[];
  landingPage?: any;
  lang?: 'en' | 'bn';
}

export const InteractiveLiveStorefrontPreview: React.FC<InteractiveLiveStorefrontPreviewProps> = ({
  store,
  products = [],
  landingPage,
  lang = 'bn',
}) => {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('mobile');
  const [previewTab, setPreviewTab] = useState<'storefront' | 'landingPage' | 'pdp'>('storefront');
  const [selectedProduct, setSelectedProduct] = useState<any>(products[0] || null);

  const primaryColor = store.primaryColor || '#1E1B4B';
  const accentColor = store.accentColor || '#4F46E5';

  let trustBadges: string[] = [];
  try {
    trustBadges =
      typeof store.trustBadgesJson === 'string'
        ? JSON.parse(store.trustBadgesJson)
        : store.trustBadgesJson || [];
  } catch {
    trustBadges = ['১০০% আসল পণ্য', 'ক্যাশ অন ডেলিভারি', 'সারা বাংলাদেশে হোম ডেলিভারি'];
  }

  const containerWidthClass =
    device === 'mobile'
      ? 'max-w-[380px]'
      : device === 'tablet'
      ? 'max-w-[760px]'
      : 'max-w-full';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
      {/* Device Toolbar & Switchers */}
      <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-emerald-400" />
            <span>{lang === 'bn' ? 'লাইভ কাস্টমার প্রিভিউ' : 'Live Customer Preview'}</span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono text-[10px] border border-emerald-500/20">
            REAL-TIME SYNC
          </span>
        </div>

        {/* Device Switcher */}
        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              device === 'desktop' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('tablet')}
            className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              device === 'tablet' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tablet</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              device === 'mobile' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile</span>
          </button>
        </div>

        {/* View Selection Tabs */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setPreviewTab('storefront')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                previewTab === 'storefront' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {lang === 'bn' ? 'স্টোরফ্রন্ট' : 'Storefront'}
            </button>
            <button
              type="button"
              onClick={() => setPreviewTab('pdp')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                previewTab === 'pdp' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {lang === 'bn' ? 'প্রোডাক্ট ভিউ' : 'Product Details'}
            </button>
            {landingPage && (
              <button
                type="button"
                onClick={() => setPreviewTab('landingPage')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  previewTab === 'landingPage' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang === 'bn' ? 'ল্যান্ডিং পেজ' : 'Landing Page'}
              </button>
            )}
          </div>

          <a
            href={`/store/${store.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold flex items-center gap-1.5 transition-all text-xs cursor-pointer shrink-0 shadow-xs"
          >
            <span>{lang === 'bn' ? 'নতুন ট্যাবে দেখুন' : 'Open Storefront'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Frame Container simulating the chosen device */}
      <div className="p-4 sm:p-6 bg-slate-950/60 flex justify-center items-start overflow-x-auto min-h-[560px]">
        <div
          className={`w-full ${containerWidthClass} transition-all duration-300 bg-white rounded-2xl overflow-hidden shadow-2xl border ${
            device === 'mobile' ? 'border-slate-700 ring-8 ring-slate-800/80' : 'border-slate-300'
          }`}
          data-testid="interactive-live-preview-viewport"
        >
          {/* Mobile Status Bar Simulation */}
          {device === 'mobile' && (
            <div className="bg-slate-950 text-white text-[10px] font-mono px-4 py-1 flex items-center justify-between select-none">
              <span>9:41</span>
              <div className="w-16 h-3 bg-slate-800 rounded-full mx-auto" />
              <span>5G 100%</span>
            </div>
          )}

          {/* Announcement Bar */}
          {store.announcementEnabled && store.announcementText && (
            <div
              className="py-1.5 px-3 text-center text-[11px] font-bold text-slate-950 flex items-center justify-center gap-1.5"
              style={{ backgroundColor: '#FDE68A' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
              <span className="truncate">{store.announcementText}</span>
            </div>
          )}

          {/* Store Header */}
          <div
            className="px-4 py-3 text-white flex items-center justify-between gap-3"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              {store.avatarUrl ? (
                <img
                  src={store.avatarUrl}
                  alt={store.name}
                  className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
                />
              ) : store.logoUrl ? (
                <img
                  src={store.logoUrl}
                  alt={store.name}
                  className="w-7 h-7 object-contain rounded shrink-0"
                />
              ) : null}
              <div className="truncate">
                <div className="font-bold text-sm tracking-tight truncate leading-tight">
                  {lang === 'bn' && store.nameBn ? store.nameBn : store.name}
                </div>
                {store.tagline && (
                  <div className="text-[10px] text-white/75 truncate">{store.tagline}</div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-medium flex items-center gap-1">
                <ShoppingBag className="w-3 h-3" />
                <span>0</span>
              </div>
            </div>
          </div>

          {/* 1. STOREFRONT VIEW TAB */}
          {previewTab === 'storefront' && (
            <div className="p-4 space-y-4 bg-slate-50 text-slate-800">
              {/* Hero Banner / Cover Preview */}
              <div
                className="relative rounded-xl overflow-hidden p-5 text-white flex flex-col justify-between min-h-[140px] shadow-sm"
                style={{
                  background: store.coverUrl
                    ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.7)), url(${store.coverUrl}) center/cover`
                    : `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                }}
              >
                <div>
                  <span className="text-[9px] uppercase tracking-widest font-mono px-2 py-0.5 rounded-full bg-white/20 font-bold">
                    OFFICIAL STORE
                  </span>
                  <h3 className="text-lg font-bold mt-1 text-white leading-snug">
                    {lang === 'bn' && store.nameBn ? store.nameBn : store.name}
                  </h3>
                  <p className="text-xs text-white/80 mt-0.5 line-clamp-2">
                    {store.tagline || 'Discover premium curated collections with guaranteed satisfaction.'}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between text-[11px]">
                  <span className="text-emerald-300 font-medium">✓ ক্যাশ অন ডেলিভারি</span>
                  <span className="text-white/80">ফ্রি ডেলিভারি ৳{store.freeDeliveryMinBdt || 2500}+</span>
                </div>
              </div>

              {/* Trust Badges Bar */}
              {trustBadges.length > 0 && (
                <div className="flex flex-wrap gap-1.5 py-1">
                  {trustBadges.map((badge, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold"
                    >
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                      <span>{badge}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Products Catalog Grid Preview */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {lang === 'bn' ? 'আমাদের পণ্যসমূহ' : 'Featured Products'} ({products.length})
                  </h4>
                  <span className="text-[11px] text-indigo-600 font-semibold cursor-pointer">
                    {lang === 'bn' ? 'সব দেখুন →' : 'View All →'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {products.slice(0, 4).map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedProduct(p);
                        setPreviewTab('pdp');
                      }}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between cursor-pointer"
                    >
                      <div className="aspect-square bg-slate-100 relative overflow-hidden">
                        <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                        {p.videoUrl && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-xs text-[9px] text-white font-medium">
                            ▶ Video
                          </span>
                        )}
                      </div>
                      <div className="p-2 space-y-1">
                        <div className="text-[10px] text-slate-400 font-medium truncate">{p.brandName}</div>
                        <div className="text-xs font-bold text-slate-900 truncate">{p.title}</div>
                        <div className="flex items-baseline justify-between pt-0.5">
                          <span className="text-xs font-bold font-mono text-indigo-900">
                            ৳{Number(p.sellingPriceBdt).toLocaleString('en-IN')}
                          </span>
                          <span className="text-[9px] text-emerald-700 font-medium">In Stock</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUCT DETAIL VIEW (PDP) TAB */}
          {previewTab === 'pdp' && selectedProduct && (
            <div className="p-4 space-y-4 bg-white text-slate-900">
              <button
                type="button"
                onClick={() => setPreviewTab('storefront')}
                className="text-xs font-semibold text-indigo-600 flex items-center gap-1 cursor-pointer"
              >
                ← {lang === 'bn' ? 'স্টোরে ফিরে যান' : 'Back to Store'}
              </button>

              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Clean Video Showcase Preview */}
              {selectedProduct.videoUrl && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                    <span>🎥 ভিডিও প্রদর্শনী (Clean Video Player)</span>
                  </div>
                  <CleanBrandingVideoPlayer
                    videoUrl={selectedProduct.videoUrl}
                    videoSource={selectedProduct.videoSource}
                    title={selectedProduct.title}
                    aspectRatio="video"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
                  {selectedProduct.brandName} • SKU: {selectedProduct.sku}
                </div>
                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {selectedProduct.title}
                </h3>
                <div className="text-xl font-bold font-mono text-slate-900">
                  ৳{Number(selectedProduct.sellingPriceBdt).toLocaleString('en-IN')}
                </div>
              </div>

              {/* Direct Call & WhatsApp Contact Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <a
                  href={`tel:${store.contactPhone || '01712889900'}`}
                  className="py-2 px-3 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'সরাসরি কল' : 'Call Seller'}</span>
                </a>
                <a
                  href={`https://wa.me/880${(store.whatsappNumber || '01712889900').replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                </a>
              </div>

              {/* Order Now CTA */}
              <a
                href={`/checkout/${store.slug}`}
                className="w-full py-2.5 rounded-xl bg-slate-950 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>{lang === 'bn' ? 'অর্ডার করুন — ক্যাশ অন ডেলিভারি' : 'Order Now — Cash on Delivery'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* 3. CAMPAIGN LANDING PAGE TAB */}
          {previewTab === 'landingPage' && landingPage && (
            <div className="space-y-4 bg-white text-slate-900">
              {/* Urgency Badge */}
              <div className="bg-rose-600 text-white text-[11px] font-bold py-1.5 px-4 text-center">
                🔥 {landingPage.offerBadgeBn || landingPage.offerBadgeEn || 'সীমিত সময়ের বিশেষ অফার'}
              </div>

              <div className="p-4 space-y-4">
                <h2 className="text-xl font-black text-slate-900 text-center leading-snug">
                  {landingPage.headlineBn || landingPage.headlineEn}
                </h2>
                <p className="text-xs text-slate-600 text-center">
                  {landingPage.subheadlineBn || landingPage.subheadlineEn}
                </p>

                {landingPage.videoUrl && (
                  <CleanBrandingVideoPlayer
                    videoUrl={landingPage.videoUrl}
                    videoSource={landingPage.videoSource}
                    title={landingPage.title}
                    aspectRatio="video"
                  />
                )}

                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-center space-y-1">
                  <span className="text-xs text-rose-800 font-semibold uppercase">অফার মূল্য</span>
                  <div className="text-2xl font-black font-mono text-rose-600">
                    ৳{Number(landingPage.promoPriceBdt || 2450).toLocaleString('en-IN')}
                  </div>
                  {landingPage.compareAtPriceBdt && (
                    <div className="text-xs text-slate-400 line-through">
                      ৳{Number(landingPage.compareAtPriceBdt).toLocaleString('en-IN')}
                    </div>
                  )}
                </div>

                <a
                  href={`/checkout/${store.slug}`}
                  className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md"
                >
                  <span>{landingPage.ctaButtonTextBn || 'অর্ডার কনফার্ম করুন'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
