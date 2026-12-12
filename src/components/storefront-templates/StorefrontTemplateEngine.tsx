import React, { useState } from 'react';
import { ResellerStoreThemeConfig, getTemplateById, sanitizeCustomCss } from '../../utils/themeTemplates';
import { LanguageCode, formatBdt } from '../../utils/businessRules';
import { MinimalStorefrontLayout } from './MinimalStorefrontLayout';
import { PremiumStorefrontLayout } from './PremiumStorefrontLayout';
import { ModernShopLayout } from './ModernShopLayout';
import { TrendyStorefrontLayout } from './TrendyStorefrontLayout';
import {
  FashionStorefrontLayout,
  DealDiscountStoreLayout,
  CatalogFirstStoreLayout,
  CampaignShowcaseLayout,
} from './AdditionalStorefrontLayouts';
import { ProductVisual } from '../ProductVisual';
import { X, Plus, Minus, ShoppingBag, ArrowRight, CheckCircle2 } from 'lucide-react';

export interface StorefrontTemplateEngineProps {
  config: ResellerStoreThemeConfig;
  products: any[];
  lang: LanguageCode;
  onOpenCheckout?: (params: { productId?: number; variant?: string; quantity?: number }) => void;
  isPreview?: boolean;
}

export const StorefrontTemplateEngine: React.FC<StorefrontTemplateEngineProps> = ({
  config,
  products = [],
  lang,
  onOpenCheckout,
  isPreview = false,
}) => {
  // Local Cart State (functional in preview and live)
  const [cart, setCart] = useState<Array<{ product: any; quantity: number }>>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [quickViewQty, setQuickViewQty] = useState(1);
  const [orderConfirmedNotice, setOrderConfirmedNotice] = useState<string | null>(null);

  const cartCount = cart.reduce((acc, it) => acc + it.quantity, 0);
  const cartSubtotalBdt = cart.reduce((acc, it) => {
    const price = it.product.sellingPriceBdt || it.product.priceBdt || 0;
    return acc + price * it.quantity;
  }, 0);

  const handleAddToCart = (product: any, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id);
      if (idx > -1) {
        const next = [...prev];
        next[idx].quantity += qty;
        return next;
      }
      return [...prev, { product, quantity: qty }];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => {
          if (it.product.id === productId) {
            const nextQty = it.quantity + delta;
            return nextQty > 0 ? { ...it, quantity: nextQty } : null;
          }
          return it;
        })
        .filter(Boolean) as any
    );
  };

  const handleCheckoutFromCart = () => {
    if (isPreview) {
      setOrderConfirmedNotice(
        lang === 'bn'
          ? 'প্রিভিউ মোড: চেকআউট সফলভাবে অনুকরণ করা হয়েছে। রিয়েল স্টোরফ্রন্টে এটি কাস্টমার অর্ডার তৈরি করবে।'
          : 'Preview Mode: Checkout simulated successfully without modifying store inventory.'
      );
      setCartOpen(false);
      setCart([]);
      return;
    }
    if (onOpenCheckout && cart.length > 0) {
      onOpenCheckout({
        productId: cart[0].product.id,
        quantity: cart[0].quantity,
      });
      setCartOpen(false);
    }
  };

  // Render the matching storefront template (supports all 8 built-in templates + custom created templates)
  const renderTemplateLayout = () => {
    const templateId = config.templateId || 'tmpl_minimal';
    const masterMeta = getTemplateById(templateId);
    const arch = masterMeta?.layoutArchitecture;

    const sharedProps = {
      config,
      products,
      lang,
      cartCount,
      onAddToCart: handleAddToCart,
      onQuickView: (p: any) => {
        setQuickViewProduct(p);
        setQuickViewQty(1);
      },
      onOpenCart: () => setCartOpen(true),
      isPreview,
    };

    if (templateId === 'tmpl_premium' || arch === 'premium') {
      return <PremiumStorefrontLayout {...sharedProps} />;
    }
    if (templateId === 'tmpl_fashion' || arch === 'fashion') {
      return <FashionStorefrontLayout {...sharedProps} />;
    }
    if (templateId === 'tmpl_modern' || arch === 'electronics') {
      return <ModernShopLayout {...sharedProps} />;
    }
    if (templateId === 'tmpl_trendy' || arch === 'beauty') {
      return <TrendyStorefrontLayout {...sharedProps} />;
    }
    if (templateId === 'tmpl_deals' || arch === 'deals') {
      return <DealDiscountStoreLayout {...sharedProps} />;
    }
    if (templateId === 'tmpl_catalog' || arch === 'catalog') {
      return <CatalogFirstStoreLayout {...sharedProps} />;
    }
    if (templateId === 'tmpl_campaign' || arch === 'campaign') {
      return <CampaignShowcaseLayout {...sharedProps} />;
    }
    return <MinimalStorefrontLayout {...sharedProps} />;
  };

  const safeCss = sanitizeCustomCss(config.designTokens?.customCss || '');

  return (
    <div className="relative w-full h-full min-h-screen" data-template-id={config.templateId}>
      {safeCss ? <style>{safeCss}</style> : null}
      {renderTemplateLayout()}

      {/* Simulated Order Notification Toast (Safe Preview) */}
      {orderConfirmedNotice && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-800 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {lang === 'bn' ? 'অর্ডার প্রিভিউ সিমুলেশন' : 'Preview Simulation'}
            </h4>
            <p className="text-xs text-slate-300">{orderConfirmedNotice}</p>
          </div>
          <button
            type="button"
            onClick={() => setOrderConfirmedNotice(null)}
            className="text-slate-400 hover:text-white ml-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Slide-Over Shopping Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-slate-800" />
                <h3 className="font-bold text-sm text-slate-900">
                  {lang === 'bn' ? 'শপিং ব্যাগ' : 'Shopping Bag'} ({cartCount})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items List */}
            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              {cart.length === 0 ? (
                <div className="text-center py-16 text-slate-400 space-y-2">
                  <ShoppingBag className="w-10 h-10 mx-auto stroke-1 text-slate-300" />
                  <p className="text-xs">{lang === 'bn' ? 'আপনার ব্যাগটি খালি।' : 'Your bag is empty.'}</p>
                </div>
              ) : (
                cart.map((item) => {
                  const p = item.product;
                  const price = p.sellingPriceBdt || p.priceBdt || 0;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50"
                    >
                      <div className="w-14 h-14 rounded-lg bg-white overflow-hidden border border-slate-200 shrink-0">
                        <ProductVisual
                          imageUrl={p.imageUrl || p.photoUrl}
                          title={p.title}
                          category={p.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-slate-900 truncate">
                          {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                        </h4>
                        <div className="text-xs font-mono font-bold text-slate-700 mt-0.5">
                          {formatBdt(price, lang)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(p.id, -1)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-mono font-bold px-1.5">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(p.id, 1)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Summary & Checkout Action */}
            {cart.length > 0 && (
              <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                  <span className="text-base font-bold text-slate-900 font-mono">
                    {formatBdt(cartSubtotalBdt, lang)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckoutFromCart}
                  data-testid="proceed-checkout-btn"
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                >
                  <span>{lang === 'bn' ? 'অর্ডার করুন (ক্যাশ অন ডেলিভারি)' : 'Proceed to Checkout (COD)'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in duration-200">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase">
                {quickViewProduct.category || 'Product Details'}
              </span>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div className="aspect-square rounded-xl bg-slate-100 overflow-hidden border border-slate-200">
                <ProductVisual
                  imageUrl={quickViewProduct.imageUrl || quickViewProduct.photoUrl}
                  title={quickViewProduct.title}
                  category={quickViewProduct.category}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {lang === 'bn' && quickViewProduct.titleBn
                    ? quickViewProduct.titleBn
                    : quickViewProduct.title}
                </h3>
                <div className="text-xl font-black font-mono text-slate-900">
                  {formatBdt(quickViewProduct.sellingPriceBdt || quickViewProduct.priceBdt || 0, lang)}
                </div>
                <p className="text-xs text-slate-600 line-clamp-3">
                  {quickViewProduct.description || 'Premium quality guaranteed with fast delivery across Bangladesh.'}
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex items-center border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQuickViewQty((q) => Math.max(1, q - 1))}
                      className="px-2.5 py-1.5 text-slate-500 hover:text-slate-900 text-xs font-bold"
                    >
                      -
                    </button>
                    <span className="px-2 text-xs font-mono font-bold">{quickViewQty}</span>
                    <button
                      type="button"
                      onClick={() => setQuickViewQty((q) => q + 1)}
                      className="px-2.5 py-1.5 text-slate-500 hover:text-slate-900 text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleAddToCart(quickViewProduct, quickViewQty);
                      setQuickViewProduct(null);
                    }}
                    className="flex-1 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{lang === 'bn' ? 'ব্যাগে যোগ করুন' : 'Add to Bag'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
