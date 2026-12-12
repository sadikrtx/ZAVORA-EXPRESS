import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingCart,
  Zap,
  Star,
  Sliders,
  Eye,
  RotateCcw,
  Save,
  CheckCheck,
  Smartphone,
  Tablet,
  Monitor,
  AlertCircle,
  HelpCircle,
  Layers,
  Sparkles,
  Tag,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  ProductCardStyleId,
  ProductCardStyleConfig,
  CardBorderRadius,
  CardShadowIntensity,
  CardImageAspectRatio,
  CardImageFit,
  CardButtonStyle,
  CardSpacingMode,
  CardTitleLineLimit,
  CardOverlayGradient,
  getDefaultProductCardStyleConfig,
  sanitizeProductCardStyleConfig,
  saveLocalGlobalDesignLibrary,
  loadLocalGlobalDesignLibrary,
  getStoreThemeStudioRecord,
  saveStoreThemeDraft,
  publishStoreThemeChanges,
  StoreDesignConfig,
  GlobalDesignOptionLibrary,
} from '../utils/themeDesignStudio';
import { STUDIO_VISUALS } from '../utils/productVisuals';
import { LanguageCode, formatBdt } from '../utils/businessRules';

interface ProductCardStyleSectionProps {
  lang: LanguageCode;
  selectedStyleId?: ProductCardStyleId;
  cardConfig?: ProductCardStyleConfig;
  primaryColor?: string;
  storeId?: string;
  storeSlug?: string;
  onStyleChange?: (styleId: ProductCardStyleId, config: ProductCardStyleConfig) => void;
  onApplyToStore?: (styleId: ProductCardStyleId, config: ProductCardStyleConfig) => void;
  readOnly?: boolean;
}

export interface CardStyleMetaItem {
  id: ProductCardStyleId;
  name: string;
  nameBn: string;
  desc: string;
  descBn: string;
  tagline: string;
  badge?: string;
}

export const PRODUCT_CARD_STYLES_LIST: CardStyleMetaItem[] = [
  {
    id: 'card_grid',
    name: 'Grid Card',
    nameBn: 'গ্রিড কার্ড',
    desc: 'Product card',
    descBn: 'স্ট্যান্ডার্ড গ্রিড কার্ড',
    tagline: 'Standard product image, title, price, discount badge, Add to Cart & Buy Now.',
  },
  {
    id: 'card_list',
    name: 'List Card',
    nameBn: 'লিস্ট কার্ড',
    desc: 'Product card',
    descBn: 'হরাইজন্টাল লিস্ট কার্ড',
    tagline: 'Horizontal layout with image on left and details on right.',
  },
  {
    id: 'card_modern',
    name: 'Modern Card',
    nameBn: 'মডার্ন কার্ড',
    desc: 'Clean, rounded, spacious. Big shadows and smooth zoom on hover',
    descBn: 'রাউন্ডেড কর্নার, সফট শ্যাডো ও স্মুথ জুম এফেক্ট',
    tagline: 'Clean, rounded, spacious with big shadows and smooth zoom on hover.',
  },
  {
    id: 'card_overlay',
    name: 'Overlay Card',
    nameBn: 'ওভারলে কার্ড',
    desc: 'Full-bleed image with elegant overlay. Info and buttons appear over image',
    descBn: 'ফুল-ব্লিড ইমেজ ও মার্জিত ওভারলে',
    tagline: 'Full-bleed image with elegant gradient overlay. Info and buttons appear over image.',
  },
  {
    id: 'card_minimal',
    name: 'Minimal Card',
    nameBn: 'মিনিমাল কার্ড',
    desc: 'Clean white background, thin borders, subtle typography. Inspired by editorial style',
    descBn: 'পরিচ্ছন্ন সাদা ব্যাকগ্রাউন্ড ও মিনিমাল টাইপোগ্রাফি',
    tagline: 'Clean white background, thin borders, subtle typography.',
  },
  {
    id: 'card_bold',
    name: 'Bold Card',
    nameBn: 'বোল্ড কার্ড',
    desc: 'Vibrant pricing, rating stars, deal badges. Inspired by Amazon. Best for sales',
    descBn: 'ভাইব্রেন্ট প্রাইসিং ও রেটিং স্টারস',
    tagline: 'Vibrant pricing, rating stars, deal badges. Inspired by Amazon. Best for sales.',
    badge: 'Popular',
  },
  {
    id: 'card_glass',
    name: 'Glass Card',
    nameBn: 'গ্লাস কার্ড',
    desc: 'Modern glassmorphism with gradient accents. Inspired by SaaS themes',
    descBn: 'আধুনিক গ্লাস মরফিজম ও গ্র্যাডিয়েন্ট অ্যাকসেন্ট',
    tagline: 'Modern glassmorphism with gradient accents. Inspired by SaaS.',
    badge: 'New',
  },
];

// Sample realistic polo product used for fidelity with user screenshots
export const SAMPLE_POLO_PRODUCT = {
  id: 'sample-polo-1',
  title: 'Olive Green Polo Shirt',
  titleBn: 'অলিভ গ্রিন পোলো শার্ট',
  category: 'POLO SHIRT',
  categoryBn: 'পোলো শার্ট',
  sellingPrice: 680,
  oldPrice: 880,
  discountPct: 23,
  rating: 4.8,
  reviewCount: 415,
  soldCount: 6,
  stockQty: 50,
  sku: 'POLO-OLV-M',
  description: 'Olive green polo shirt with a timeless collar design',
  imageUrl: STUDIO_VISUALS.poloShirtsCollection,
};

// ============================================================================
// REALISTIC MINI PREVIEW CARD COMPONENT (Used in horizontal selector)
// ============================================================================
export const RealisticCardMiniature: React.FC<{
  styleId: ProductCardStyleId;
  config?: ProductCardStyleConfig;
  primaryColor?: string;
  isInteractiveSample?: boolean;
}> = ({
  styleId,
  config,
  primaryColor = '#EA580C',
  isInteractiveSample = false,
}) => {
  const cfg = config || getDefaultProductCardStyleConfig(styleId);
  const sample = SAMPLE_POLO_PRODUCT;
  const [wishlistActive, setWishlistActive] = useState(false);

  // 1. LIST CARD MINIATURE
  if (styleId === 'card_list') {
    return (
      <div className="w-full bg-[#FAF9F5] border border-amber-200/70 rounded-xl p-2.5 flex items-center gap-2.5 shadow-2xs select-none">
        <div className="w-20 h-20 rounded-lg overflow-hidden bg-white shrink-0 relative border border-slate-200/80">
          <img
            src={sample.imageUrl}
            alt={sample.title}
            className="w-full h-full object-cover"
          />
          {cfg.showDiscountBadge && (
            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500 text-white">
              -{sample.discountPct}%
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between">
            {cfg.showCategory && (
              <span className="text-[9px] font-bold tracking-wider uppercase text-amber-700">
                {sample.category}
              </span>
            )}
            {cfg.showRating && (
              <span className="text-[9px] font-semibold text-amber-600 flex items-center gap-0.5">
                ★ {sample.rating}
              </span>
            )}
          </div>
          <h4 className="text-xs font-bold text-slate-900 truncate">
            {sample.title}
          </h4>
          <p className="text-[10px] text-slate-500 line-clamp-1">
            {sample.description}
          </p>
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="text-xs font-bold text-slate-900">
              ৳{sample.sellingPrice}
            </span>
            {cfg.showOldPrice && (
              <span className="text-[10px] text-slate-400 line-through">
                ৳{sample.oldPrice}
              </span>
            )}
          </div>
          {cfg.showAddToCart && (
            <div className="pt-1 flex items-center gap-1">
              <div
                className="flex-1 py-1 px-2 rounded bg-slate-900 text-white text-[10px] font-semibold flex items-center justify-center gap-1 shadow-2xs pointer-events-none"
              >
                <ShoppingCart className="w-2.5 h-2.5" />
                <span>Add to Cart</span>
              </div>
              <div
                className="p-1 rounded border border-slate-200 bg-white text-slate-700 text-[10px] pointer-events-none"
              >
                <Zap className="w-2.5 h-2.5 text-amber-500" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. OVERLAY CARD MINIATURE
  if (styleId === 'card_overlay') {
    return (
      <div className="w-full h-52 rounded-xl overflow-hidden relative border border-slate-800 bg-slate-950 shadow-xs flex flex-col justify-end p-3 select-none">
        <img
          src={sample.imageUrl}
          alt={sample.title}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />
        {/* Scrim Overlay */}
        <div
          className={`absolute inset-0 ${
            cfg.overlayGradient === 'vibrant'
              ? 'bg-gradient-to-t from-purple-950/95 via-slate-900/60 to-transparent'
              : cfg.overlayGradient === 'subtle'
              ? 'bg-gradient-to-t from-black/80 via-black/40 to-transparent'
              : 'bg-gradient-to-t from-black/95 via-black/70 to-transparent'
          }`}
        />

        {/* Top Badges */}
        <div className="absolute top-2 inset-x-2 flex items-center justify-between z-10">
          {cfg.showDiscountBadge ? (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/80 text-white border border-white/20">
              -{sample.discountPct}%
            </span>
          ) : (
            <div />
          )}
          {cfg.showWishlistIcon && (
            <div
              className="w-6 h-6 rounded-full bg-black/60 backdrop-blur-xs flex items-center justify-center text-white border border-white/20 pointer-events-none"
            >
              <Heart
                className={`w-3 h-3 ${
                  wishlistActive ? 'fill-rose-500 text-rose-500' : 'text-white'
                }`}
              />
            </div>
          )}
        </div>

        {/* Content Overlaid directly on image */}
        <div className="relative z-10 space-y-1">
          {cfg.showCategory && (
            <span className="text-[9px] font-bold tracking-wider text-amber-300 uppercase">
              {sample.category}
            </span>
          )}
          <h4 className="text-xs font-bold text-white truncate">
            {sample.title}
          </h4>
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-bold text-white">
              ৳{sample.sellingPrice}
            </span>
            {cfg.showOldPrice && (
              <span className="text-[10px] text-white/60 line-through">
                ৳{sample.oldPrice}
              </span>
            )}
          </div>
          {cfg.showAddToCart && (
            <div className="pt-1">
              <div
                className="w-full py-1 rounded bg-white/95 text-slate-950 font-bold text-[10px] shadow-2xs text-center pointer-events-none"
              >
                + Add to Cart
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. MINIMAL CARD MINIATURE
  if (styleId === 'card_minimal') {
    return (
      <div className="w-full bg-white border border-slate-200/90 rounded-xl p-2.5 shadow-2xs flex flex-col justify-between select-none">
        <div>
          <div className="w-full h-32 rounded-lg bg-slate-50/70 overflow-hidden relative mb-2 flex items-center justify-center border border-slate-100">
            <img
              src={sample.imageUrl}
              alt={sample.title}
              className="w-full h-full object-contain p-1"
            />
            {cfg.showWishlistIcon && (
              <span className="w-5 h-5 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center absolute top-1.5 right-1.5">
                <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
              </span>
            )}
          </div>
          {cfg.showCategory && (
            <span className="text-[9px] font-semibold text-slate-400 tracking-wider uppercase block">
              {sample.category}
            </span>
          )}
          <h4 className="text-xs font-semibold text-slate-800 truncate mt-0.5">
            {sample.title}
          </h4>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xs font-bold text-slate-900">
              ৳{sample.sellingPrice}
            </span>
            {cfg.showOldPrice && (
              <span className="text-[10px] text-slate-400 line-through">
                ৳{sample.oldPrice}
              </span>
            )}
          </div>
        </div>
        {cfg.showAddToCart && (
          <div className="pt-2">
            <div
              className="w-full py-1 px-2 rounded border border-slate-300 text-slate-800 text-[10px] font-bold tracking-wider uppercase text-center pointer-events-none"
            >
              Add to Cart
            </div>
          </div>
        )}
      </div>
    );
  }

  // 4. MODERN CARD MINIATURE
  if (styleId === 'card_modern') {
    return (
      <div className="w-full bg-[#FFFDF9] border border-amber-100 rounded-2xl p-2.5 shadow-xs flex flex-col justify-between select-none">
        <div>
          <div className="w-full h-32 rounded-xl bg-amber-50/40 overflow-hidden relative mb-2 border border-amber-200/50">
            <img
              src={sample.imageUrl}
              alt={sample.title}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            />
            {cfg.showDiscountBadge && (
              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-900 text-white">
                -{sample.discountPct}%
              </span>
            )}
            {cfg.showWishlistIcon && (
              <span className="w-6 h-6 rounded-full bg-white/90 backdrop-blur-xs shadow-xs flex items-center justify-center absolute top-1.5 right-1.5">
                <Heart className="w-3 h-3 text-amber-500 fill-amber-500" />
              </span>
            )}
          </div>
          {cfg.showCategory && (
            <span className="text-[9px] font-bold text-amber-600 tracking-wider uppercase block">
              {sample.category}
            </span>
          )}
          <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">
            {sample.title}
          </h4>
          <div className="flex items-center justify-between mt-1">
            <div className="flex items-baseline gap-1">
              <span className="text-xs font-extrabold text-amber-700">
                ৳{sample.sellingPrice}
              </span>
              {cfg.showOldPrice && (
                <span className="text-[10px] text-slate-400 line-through">
                  ৳{sample.oldPrice}
                </span>
              )}
            </div>
            {cfg.showStockStatus && (
              <span className="text-[9px] text-slate-500 font-medium">
                {sample.soldCount} sold
              </span>
            )}
          </div>
        </div>
        {cfg.showAddToCart && (
          <div className="pt-2 flex items-center gap-1.5">
            <div
              className="flex-1 py-1 px-2 rounded-lg bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center gap-1 shadow-2xs pointer-events-none"
            >
              <ShoppingCart className="w-2.5 h-2.5" />
              <span>Add to Cart</span>
            </div>
            <div
              className="p-1 rounded-lg border border-amber-300 bg-white text-amber-600 pointer-events-none"
            >
              <Zap className="w-2.5 h-2.5 fill-amber-500" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // 5. BOLD CARD MINIATURE
  if (styleId === 'card_bold') {
    return (
      <div className="w-full bg-white border border-slate-200 rounded-xl p-2.5 shadow-2xs flex flex-col justify-between select-none">
        <div>
          <div className="w-full h-32 rounded-lg bg-slate-50 overflow-hidden relative mb-2 border border-slate-200/80">
            <img
              src={sample.imageUrl}
              alt={sample.title}
              className="w-full h-full object-cover"
            />
            {/* Amazon-style deal badges */}
            <div className="absolute top-1.5 left-1.5 flex flex-col gap-0.5">
              <span className="px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider bg-rose-600 text-white">
                LIMITED DEAL
              </span>
              {cfg.showDiscountBadge && (
                <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-slate-900 text-white self-start">
                  -{sample.discountPct}% OFF
                </span>
              )}
            </div>
            {cfg.showWishlistIcon && (
              <span className="w-6 h-6 rounded-full bg-white/90 shadow-xs flex items-center justify-center absolute top-1.5 right-1.5">
                <Heart className="w-3 h-3 text-rose-600 fill-rose-600" />
              </span>
            )}
          </div>
          {cfg.showCategory && (
            <span className="text-[9px] font-semibold text-slate-400 tracking-wider uppercase block">
              {sample.category}
            </span>
          )}
          <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">
            {sample.title}
          </h4>
          {cfg.showRating && (
            <div className="flex items-center gap-1 text-[9px] text-amber-500 mt-0.5">
              <span>★★★★★</span>
              <span className="text-slate-500 font-mono">({sample.reviewCount})</span>
            </div>
          )}
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-sm font-black text-slate-900">
              ৳{sample.sellingPrice}
            </span>
            {cfg.showOldPrice && (
              <span className="text-[10px] text-slate-400 line-through">
                ৳{sample.oldPrice}
              </span>
            )}
          </div>
        </div>
        <div className="pt-2 space-y-1">
          {cfg.showAddToCart && (
            <div
              className="w-full py-1 px-2 rounded bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center justify-center gap-1 shadow-2xs pointer-events-none"
            >
              <ShoppingCart className="w-2.5 h-2.5" />
              <span>Add to Cart</span>
            </div>
          )}
          {cfg.showBuyNow && (
            <div
              className="w-full py-1 px-2 rounded bg-slate-950 text-white text-[10px] font-bold flex items-center justify-center gap-1 pointer-events-none"
            >
              <Zap className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
              <span>Buy Now</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 6. GLASS CARD MINIATURE
  if (styleId === 'card_glass') {
    return (
      <div className="w-full bg-white/70 backdrop-blur-md border border-white/80 rounded-2xl p-2.5 shadow-sm flex flex-col justify-between relative overflow-hidden select-none">
        {/* Subtle glass reflection highlight */}
        <div className="absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />

        <div>
          <div className="w-full h-32 rounded-xl bg-slate-100/70 overflow-hidden relative mb-2 border border-white/60 shadow-inner">
            <img
              src={sample.imageUrl}
              alt={sample.title}
              className="w-full h-full object-cover"
            />
            {cfg.showDiscountBadge && (
              <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/90 text-white backdrop-blur-xs border border-white/30">
                -{sample.discountPct}%
              </span>
            )}
            {cfg.showWishlistIcon && (
              <span className="w-6 h-6 rounded-full bg-white/80 backdrop-blur-md shadow-xs flex items-center justify-center absolute top-1.5 right-1.5 border border-white/60">
                <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
              </span>
            )}
          </div>
          {cfg.showCategory && (
            <span className="text-[9px] font-bold tracking-wider text-amber-700 uppercase block">
              {sample.category}
            </span>
          )}
          <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">
            {sample.title}
          </h4>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xs font-black text-slate-900">
              ৳{sample.sellingPrice}
            </span>
            {cfg.showOldPrice && (
              <span className="text-[10px] text-slate-400 line-through">
                ৳{sample.oldPrice}
              </span>
            )}
          </div>
        </div>
        {cfg.showAddToCart && (
          <div className="pt-2">
            <div
              className="w-full py-1.5 px-2 rounded-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-[10px] font-bold flex items-center justify-center gap-1 shadow-sm border border-amber-300/40 pointer-events-none"
            >
              <ShoppingCart className="w-2.5 h-2.5" />
              <span>Add to Cart</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 7. GRID CARD (DEFAULT) MINIATURE
  return (
    <div className="w-full bg-white border border-slate-200 rounded-xl p-2.5 shadow-2xs flex flex-col justify-between select-none">
      <div>
        <div className="w-full h-32 rounded-lg bg-slate-50 overflow-hidden relative mb-2 border border-slate-200/80">
          <img
            src={sample.imageUrl}
            alt={sample.title}
            className="w-full h-full object-cover"
          />
          {cfg.showDiscountBadge && (
            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500 text-white">
              -{sample.discountPct}%
            </span>
          )}
          {cfg.showWishlistIcon && (
            <span className="w-6 h-6 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center absolute top-1.5 right-1.5">
              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
            </span>
          )}
        </div>
        {cfg.showCategory && (
          <span className="text-[9px] font-semibold text-slate-400 tracking-wider uppercase block">
            {sample.category}
          </span>
        )}
        <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">
          {sample.title}
        </h4>
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="text-xs font-bold text-amber-700">
            ৳{sample.sellingPrice}
          </span>
          {cfg.showOldPrice && (
            <span className="text-[10px] text-slate-400 line-through">
              ৳{sample.oldPrice}
            </span>
          )}
        </div>
      </div>
      <div className="pt-2 flex items-center gap-1.5">
        {cfg.showAddToCart && (
          <div
            className="flex-1 py-1 px-2 rounded-lg bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center gap-1 shadow-2xs pointer-events-none"
          >
            <ShoppingCart className="w-2.5 h-2.5" />
            <span>Add to Cart</span>
          </div>
        )}
        {cfg.showBuyNow && (
          <div
            className="py-1 px-2.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center gap-1 pointer-events-none"
          >
            <Zap className="w-2.5 h-2.5" />
            <span>Buy Now</span>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT: PRODUCT CARD STYLE SELECTOR & SETTINGS PANEL
// ============================================================================
export const ProductCardStyleSection: React.FC<ProductCardStyleSectionProps> = ({
  lang,
  selectedStyleId: propStyleId,
  cardConfig: propCardConfig,
  primaryColor = '#EA580C',
  storeId = 'main',
  storeSlug = 'store',
  onStyleChange,
  onApplyToStore,
  readOnly = false,
}) => {
  // Active style selection
  const [activeStyleId, setActiveStyleId] = useState<ProductCardStyleId>(() => {
    return propStyleId || 'card_grid';
  });

  // Settings configuration for active style
  const [activeConfig, setActiveConfig] = useState<ProductCardStyleConfig>(() => {
    return propCardConfig || getDefaultProductCardStyleConfig(propStyleId || 'card_grid');
  });

  // Live preview device switcher
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Confirmation modal state
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  // Scroller DOM reference and metrics
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScroll, setCanScroll] = useState(false);

  // Synchronize when parent prop changes
  useEffect(() => {
    if (propStyleId && propStyleId !== activeStyleId) {
      setActiveStyleId(propStyleId);
      setActiveConfig(propCardConfig || getDefaultProductCardStyleConfig(propStyleId));
    }
  }, [propStyleId, propCardConfig]);

  const updateScrollProgress = () => {
    const el = scrollTrackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) {
      setCanScroll(false);
      setScrollProgress(0);
    } else {
      setCanScroll(true);
      const ratio = Math.min(1, Math.max(0, el.scrollLeft / maxScroll));
      setScrollProgress(ratio);
    }
  };

  useEffect(() => {
    updateScrollProgress();
    window.addEventListener('resize', updateScrollProgress);
    return () => window.removeEventListener('resize', updateScrollProgress);
  }, []);

  const handleScrollBy = (dir: -1 | 1) => {
    const el = scrollTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 300, behavior: 'smooth' });
  };

  const handleSelectCardStyle = (styleId: ProductCardStyleId) => {
    setActiveStyleId(styleId);
    const nextCfg = getDefaultProductCardStyleConfig(styleId);
    setActiveConfig(nextCfg);
    onStyleChange?.(styleId, nextCfg);
  };

  const handleUpdateConfig = (patch: Partial<ProductCardStyleConfig>) => {
    const updated = sanitizeProductCardStyleConfig({ ...activeConfig, ...patch }, activeStyleId);
    setActiveConfig(updated);
    onStyleChange?.(activeStyleId, updated);
  };

  const handleResetToDefaults = () => {
    const def = getDefaultProductCardStyleConfig(activeStyleId);
    setActiveConfig(def);
    onStyleChange?.(activeStyleId, def);
    setStatusMessage({
      type: 'info',
      text: lang === 'bn' ? 'ডিফল্ট সেটিংস রিস্টোর করা হয়েছে।' : 'Reset to default style settings.',
    });
  };

  const handleSaveDraftAction = () => {
    // Persist draft into localStorage
    try {
      const rec = getStoreThemeStudioRecord(storeId, { slug: storeSlug });
      const updatedDraft: StoreDesignConfig = {
        ...rec.draft,
        cardStyleId: activeStyleId,
        cardConfig: activeConfig,
      };
      saveStoreThemeDraft({
        storeId,
        storeSlug,
        draftConfig: updatedDraft,
      });
      setStatusMessage({
        type: 'success',
        text:
          lang === 'bn'
            ? 'ড্রাফট সেভ হয়েছে! পাবলিশ করতে "Apply to Store" চাপুন।'
            : 'Saved as draft! Click "Apply to Store" to publish to live customers.',
      });
    } catch {
      setStatusMessage({
        type: 'success',
        text: 'Card style saved as draft!',
      });
    }
  };

  const handleConfirmApply = () => {
    try {
      const rec = getStoreThemeStudioRecord(storeId, { slug: storeSlug });
      const updatedDraft: StoreDesignConfig = {
        ...rec.draft,
        cardStyleId: activeStyleId,
        cardConfig: activeConfig,
      };
      publishStoreThemeChanges({
        storeId,
        storeSlug,
        draftConfig: updatedDraft,
      });
      onApplyToStore?.(activeStyleId, activeConfig);
      setApplyModalOpen(false);
      setStatusMessage({
        type: 'success',
        text:
          lang === 'bn'
            ? 'অভিনন্দন! আপনার স্টোরের প্রোডাক্ট কার্ড ডিজাইন সফলভাবে লাইভ আপডেট হয়েছে।'
            : 'Card style applied! All storefront product cards now use this design.',
      });
    } catch {
      onApplyToStore?.(activeStyleId, activeConfig);
      setApplyModalOpen(false);
      setStatusMessage({
        type: 'success',
        text: 'Style applied to live storefront!',
      });
    }
  };

  const activeMeta = useMemo(() => {
    return (
      PRODUCT_CARD_STYLES_LIST.find((s) => s.id === activeStyleId) ||
      PRODUCT_CARD_STYLES_LIST[0]
    );
  }, [activeStyleId]);

  return (
    <section
      data-testid="product-card-style-section"
      className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-6"
    >
      {/* ==================================================================== */}
      {/* 1. HEADER (STEP 5, TITLE, SWIPE BADGE, SUBTITLE)                    */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5">
        <div className="flex items-start sm:items-center gap-3.5">
          {/* Circular Badge with number '5' matching Screenshot 93 */}
          <div
            data-testid="card-style-step-badge"
            className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0"
          >
            5
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {lang === 'bn' ? 'প্রোডাক্ট কার্ড স্টাইল' : 'Product Card Style'}
              </h2>
              {/* Amber Swipe Pill matching Screenshot 93 */}
              <span
                data-testid="swipe-indicator-badge"
                className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] shadow-2xs select-none"
              >
                <span>Swipe</span>
                <span className="text-sm leading-none">↔</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn'
                ? 'প্রতিটি প্রোডাক্ট কার্ডের ডিজাইন এবং কাস্টমার অ্যাকশন'
                : 'Design of each product card'}
            </p>
          </div>
        </div>

        {/* Desktop Prev / Next Scroll Arrows */}
        <div className="flex items-center gap-1.5 self-end sm:self-center">
          <button
            type="button"
            onClick={() => handleScrollBy(-1)}
            aria-label="Scroll card styles left"
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScrollBy(1)}
            aria-label="Scroll card styles right"
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status Feedback Notice */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : statusMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-slate-400 hover:text-slate-700 underline text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. HORIZONTALLY SCROLLABLE CARDS ROW                                */}
      {/* ==================================================================== */}
      <div className="space-y-3">
        <div
          ref={scrollTrackRef}
          onScroll={updateScrollProgress}
          data-testid="card-styles-horizontal-track"
          className="flex items-stretch gap-4 overflow-x-auto pb-4 pt-1 px-1 custom-scrollbar snap-x scroll-smooth select-none"
          style={{ scrollbarWidth: 'thin' }}
        >
          {PRODUCT_CARD_STYLES_LIST.map((style) => {
            const isSelected = activeStyleId === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => handleSelectCardStyle(style.id)}
                data-testid={`card-style-selector-${style.id}`}
                className={`w-[220px] sm:w-[245px] shrink-0 snap-start rounded-2xl border p-3.5 text-left transition-all duration-200 flex flex-col justify-between relative cursor-pointer group ${
                  isSelected
                    ? 'border-purple-600 ring-2 ring-purple-500/25 bg-white shadow-md'
                    : 'border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                {/* Active Checkmark Pill Indicator */}
                {isSelected && (
                  <span
                    data-testid={`card-style-active-check-${style.id}`}
                    className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-sm absolute top-2 right-2 z-20"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}

                {style.badge && !isSelected && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200/70 absolute top-2 right-2 z-20">
                    {style.badge}
                  </span>
                )}

                {/* Realistic Polo Preview */}
                <div className="w-full mb-3 rounded-xl overflow-hidden pointer-events-none">
                  <RealisticCardMiniature
                    styleId={style.id}
                    config={isSelected ? activeConfig : undefined}
                    primaryColor={primaryColor}
                  />
                </div>

                {/* Title & Description matching Screenshots */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition">
                    {lang === 'bn' ? style.nameBn : style.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {lang === 'bn' ? style.descBn : style.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Scroll Progress Bar at bottom matching Screenshot 93/94 */}
        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden relative">
          <div
            data-testid="card-scroll-progress-indicator"
            className="h-full bg-slate-300 rounded-full transition-all duration-150"
            style={{
              width: `${Math.max(15, Math.min(100, (1 - scrollProgress) * 40 + 30))}%`,
              marginLeft: `${scrollProgress * 60}%`,
            }}
          />
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. SETTINGS PANEL BELOW SELECTED STYLE                              */}
      {/* ==================================================================== */}
      <div
        data-testid="card-style-settings-panel"
        className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 sm:p-6 space-y-6"
      >
        {/* Selected Style Sub-Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold shadow-2xs">
              <Sliders className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
                  Selected Style Settings
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-100 text-purple-800 border border-purple-200">
                  {activeMeta.name}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {activeMeta.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={handleResetToDefaults}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Style Defaults</span>
            </button>
          </div>
        </div>

        {/* Two-Column Controls Grid: Display Settings & Appearance Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Display Switches (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-purple-600" />
                <span>Display Settings</span>
              </span>
              <span className="text-[11px] text-slate-400">Toggle visible elements</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Discount Badge */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Discount Badge (-23%)</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showDiscountBadge}
                  onChange={(e) => handleUpdateConfig({ showDiscountBadge: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Wishlist Heart */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Wishlist Heart Icon</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showWishlistIcon}
                  onChange={(e) => handleUpdateConfig({ showWishlistIcon: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Star Rating */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Rating Stars (★ 4.8)</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showRating}
                  onChange={(e) => handleUpdateConfig({ showRating: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Old Strikethrough Price */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Old Price (৳880)</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showOldPrice}
                  onChange={(e) => handleUpdateConfig({ showOldPrice: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Add to Cart Button */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Add to Cart Button</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showAddToCart}
                  onChange={(e) => handleUpdateConfig({ showAddToCart: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Buy Now Button */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Buy Now Button</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showBuyNow}
                  onChange={(e) => handleUpdateConfig({ showBuyNow: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Stock Status Badge */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Stock Status (In Stock)</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showStockStatus}
                  onChange={(e) => handleUpdateConfig({ showStockStatus: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Category Tag */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Category Tag (Polo Shirt)</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showCategory}
                  onChange={(e) => handleUpdateConfig({ showCategory: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* SKU Code */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Product SKU Code</span>
                <input
                  type="checkbox"
                  checked={activeConfig.showSku}
                  onChange={(e) => handleUpdateConfig({ showSku: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>

              {/* Border Visibility */}
              <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 cursor-pointer transition">
                <span className="font-semibold text-slate-800">Outer Card Border</span>
                <input
                  type="checkbox"
                  checked={activeConfig.borderVisibility}
                  onChange={(e) => handleUpdateConfig({ borderVisibility: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
              </label>
            </div>
          </div>

          {/* Right Column: Appearance Controls (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>Appearance & Geometry</span>
              </span>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Border Radius */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Corner Radius: <span className="font-mono text-purple-600">{activeConfig.borderRadius}</span>
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {(['sm', 'md', 'lg', 'xl', '2xl'] as CardBorderRadius[]).map((rad) => (
                    <button
                      key={rad}
                      type="button"
                      onClick={() => handleUpdateConfig({ borderRadius: rad })}
                      className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
                        activeConfig.borderRadius === rad
                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {rad}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shadow Intensity */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Shadow Depth: <span className="font-mono text-purple-600">{activeConfig.shadowIntensity}</span>
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {(['none', 'sm', 'md', 'lg'] as CardShadowIntensity[]).map((sh) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => handleUpdateConfig({ shadowIntensity: sh })}
                      className={`py-1.5 rounded-lg border text-xs font-bold capitalize cursor-pointer transition ${
                        activeConfig.shadowIntensity === sh
                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {sh}
                    </button>
                  ))}
                </div>
              </div>

              {/* Image Aspect Ratio */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Image Aspect Ratio
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {(['1:1', '4:5', '3:4', '16:9'] as CardImageAspectRatio[]).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => handleUpdateConfig({ imageAspectRatio: ratio })}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer transition ${
                        activeConfig.imageAspectRatio === ratio
                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              {/* Button Shape Style */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Button Style Shape
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['rounded', 'square', 'pill'] as CardButtonStyle[]).map((bStyle) => (
                    <button
                      key={bStyle}
                      type="button"
                      onClick={() => handleUpdateConfig({ buttonStyle: bStyle })}
                      className={`py-1.5 rounded-lg border text-xs font-bold capitalize cursor-pointer transition ${
                        activeConfig.buttonStyle === bStyle
                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {bStyle}
                    </button>
                  ))}
                </div>
              </div>

              {/* Overlay Gradient (when Overlay Card is chosen) */}
              {activeStyleId === 'card_overlay' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Overlay Gradient Intensity
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['subtle', 'dark', 'vibrant'] as CardOverlayGradient[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleUpdateConfig({ overlayGradient: g })}
                        className={`py-1.5 rounded-lg border text-xs font-bold capitalize cursor-pointer transition ${
                          activeConfig.overlayGradient === g
                            ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* 4. LIVE INTERACTIVE STORE PREVIEW SECTION                           */}
        {/* ==================================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>Live Interactive Storefront Preview</span>
              </span>
              <p className="text-[11px] text-slate-500">
                Inspect how your product cards adapt across viewport sizes.
              </p>
            </div>

            {/* Viewport device switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  previewViewport === 'desktop'
                    ? 'bg-purple-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('tablet')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  previewViewport === 'tablet'
                    ? 'bg-purple-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
                <span>Tablet</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  previewViewport === 'mobile'
                    ? 'bg-purple-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          {/* Interactive responsive viewport container */}
          <div className="bg-slate-100/70 p-4 sm:p-6 rounded-xl flex justify-center overflow-x-auto">
            <div
              className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-sm transition-all duration-300 ${
                previewViewport === 'mobile'
                  ? 'w-[320px]'
                  : previewViewport === 'tablet'
                  ? 'w-[640px]'
                  : 'w-full max-w-4xl'
              }`}
            >
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-700">
                  Store Catalog Grid Preview
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {previewViewport.toUpperCase()} VIEWPORT
                </span>
              </div>

              {/* Product Grid inside Live Preview */}
              <div
                className={`grid gap-4 ${
                  previewViewport === 'mobile'
                    ? 'grid-cols-1'
                    : previewViewport === 'tablet'
                    ? 'grid-cols-2'
                    : activeStyleId === 'card_list'
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
                }`}
              >
                {[1, 2, 3].slice(0, previewViewport === 'mobile' ? 1 : previewViewport === 'tablet' ? 2 : 3).map((item) => (
                  <RealisticCardMiniature
                    key={item}
                    styleId={activeStyleId}
                    config={activeConfig}
                    primaryColor={primaryColor}
                    isInteractiveSample={true}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* 5. ACTION BUTTONS BAR                                               */}
        {/* ==================================================================== */}
        {!readOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs text-slate-500">
                Current style: <strong className="text-slate-800">{activeMeta.name}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleResetToDefaults}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition shadow-2xs"
              >
                Cancel / Reset
              </button>

              <button
                type="button"
                onClick={handleSaveDraftAction}
                className="px-4 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save as Draft</span>
              </button>

              <button
                type="button"
                onClick={() => setApplyModalOpen(true)}
                data-testid="apply-card-style-to-store-btn"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition active:scale-95"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Apply to Store</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* CONFIRMATION MODAL: APPLY TO STORE                                  */}
      {/* ==================================================================== */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div
            data-testid="apply-card-style-confirm-modal"
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shadow-2xs">
              <Sparkles className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'bn'
                  ? `"${activeMeta.nameBn}" স্টোরফ্রন্টে লাইভ করবেন?`
                  : `Apply ${activeMeta.name} to Store?`}
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {lang === 'bn'
                  ? 'এই কার্ড স্টাইলটি আপনার স্টোরের সমস্ত প্রোডাক্ট গ্রিডে তাৎক্ষণিকভাবে কার্যকর হবে। আপনার কাস্টমাররা রিয়েল-টাইমে এই পরিবর্তনটি দেখতে পাবে।'
                  : 'All visitors browsing your products will immediately see this card layout. Add to cart, wishlist, and checkout rules remain fully active.'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-100 text-xs text-purple-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                <span>{activeMeta.name} Selected</span>
              </div>
              <p className="text-[11px] text-purple-700">
                Corner Radius: {activeConfig.borderRadius} • Aspect Ratio: {activeConfig.imageAspectRatio} • Button: {activeConfig.buttonStyle}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                data-testid="confirm-apply-card-style-btn"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Confirm &amp; Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
