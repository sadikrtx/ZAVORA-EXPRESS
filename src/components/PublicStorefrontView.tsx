import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Search,
  ArrowLeft,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Phone,
  MapPin,
  Plus,
  Minus,
  X,
  Globe,
} from 'lucide-react';
import { LanguageCode, formatBdt, formatNumber, formatResellerTelUrl, formatResellerWhatsAppUrl, parseGoogleDriveImageUrl } from '../utils/businessRules';
import { t } from '../locales/translations';
import { ProductVisual } from './ProductVisual';
import { CleanBrandingVideoPlayer } from './CleanBrandingVideoPlayer';
import { getStoreThemeStudioRecord } from '../utils/themeDesignStudio';
import { StorefrontDynamicRenderer } from './StorefrontDynamicRenderer';
import { getResellerStoreTheme } from '../utils/themeTemplates';
import { StorefrontTemplateEngine } from './storefront-templates/StorefrontTemplateEngine';
import { LandingPageTemplate01Renderer } from './LandingPageTemplate01Renderer';
import {
  createDefaultTemplate01Config,
  parseTemplate01FromLandingPageRecord,
  loadTemplate01ConfigLocal,
} from '../utils/landingPageTemplate01';

interface StorefrontProps {
  slug: string;
  lang: LanguageCode;
  onToggleLang: () => void;
  onExitToPlatform: () => void;
  onOpenCheckout?: (params: { storeSlug: string; productId?: number; variant?: string; quantity?: number }) => void;
}

export const PublicStorefrontView: React.FC<StorefrontProps> = ({
  slug,
  lang,
  onToggleLang,
  onExitToPlatform,
  onOpenCheckout,
}) => {
  const i18n = t(lang);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [store, setStore] = useState<any | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [landingPages, setLandingPages] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<any | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string>('Standard');

  // Shopping Bag & Checkout state
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<
    Array<{ product: any; quantity: number; variant: string }>
  >([]);
  const [checkoutStep, setCheckoutStep] = useState<'CART' | 'FORM' | 'CONFIRMED'>('CART');

  // Checkout Form fields (preserved across language switches)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [cityZone, setCityZone] = useState<'INSIDE_DHAKA' | 'OUTSIDE_DHAKA'>('INSIDE_DHAKA');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BKASH' | 'NAGAD'>('COD');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  // Order Tracking Modal
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingNumberInput, setTrackingNumberInput] = useState('KXH-2026-1041');
  const [trackedOrderResult, setTrackedOrderResult] = useState<any | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // Store-Isolated Product Review Form State
  const [reviewCustomerName, setReviewCustomerName] = useState('');
  const [reviewCustomerPhone, setReviewCustomerPhone] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleSubmitProductReview = async (e: React.FormEvent, productId: number) => {
    e.preventDefault();
    if (!reviewCustomerName.trim() || !reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewFeedback(null);
    try {
      const res = await fetch(
        `/api/public/stores/${encodeURIComponent(slug)}/products/${productId}/reviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: reviewCustomerName.trim(),
            customerPhone: reviewCustomerPhone.trim(),
            rating: reviewRating,
            comment: reviewComment.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setReviewFeedback({
          type: 'error',
          message: data.error || 'Could not submit review.',
        });
      } else {
        setReviewCustomerName('');
        setReviewCustomerPhone('');
        setReviewRating(5);
        setReviewComment('');
        setReviewFeedback({
          type: 'success',
          message:
            lang === 'bn'
              ? 'ধন্যবাদ! আপনার রিভিউটি জমা হয়েছে। স্টোর অ্যাডমিন অ্যাপ্রুভ করার পর এটি প্রদর্শিত হবে।'
              : 'Thank you! Your review has been submitted and will appear publicly once approved by the store.',
        });
      }
    } catch {
      setReviewFeedback({
        type: 'error',
        message: 'Network error submitting review.',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const fetchStorefront = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/stores/${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Storefront unavailable');
      } else {
        setStore(data.store);
        setProducts(data.products || []);
        setLandingPages(data.landingPages || []);
      }
    } catch {
      setError('Failed to load storefront.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStorefront();
  }, [slug]);

  useEffect(() => {
    if (!store) return;
    let pagePath = `/store/${slug}`;
    if (activeProduct?.title) {
      const pSlug = String(activeProduct.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 42);
      pagePath = `/store/${slug}/product/${pSlug}`;
    } else if (cartOpen) {
      pagePath = checkoutStep === 'FORM' ? '/checkout' : '/cart';
    } else if (selectedCategory && selectedCategory !== 'ALL') {
      const cSlug = String(selectedCategory)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      pagePath = `/store/${slug}/category/${cSlug}`;
    } else {
      return;
    }

    fetch(`/api/public/stores/${encodeURIComponent(slug)}/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page: pagePath,
        referrer: document.referrer || undefined,
        sessionId: localStorage.getItem('kx_session_id') || `sess_${Date.now()}`,
      }),
    }).catch(() => {});
  }, [slug, store, activeProduct, selectedCategory, cartOpen, checkoutStep]);

  const addToCart = (product: any, variantStr?: string) => {
    let parsedVariants: string[] = ['Standard'];
    try {
      parsedVariants = JSON.parse(product.variantsJson || '["Standard"]');
    } catch {
      // fallback
    }
    const chosenVariant = variantStr || parsedVariants[0] || 'Standard';

    // Fire background activity log for reseller analytics
    try {
      fetch(`/api/public/stores/${encodeURIComponent(slug)}/cart-activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          productTitle: product.title,
          productImage: product.imageUrl,
          selectedVariant: chosenVariant,
          quantity: 1,
          unitPriceBdt: product.sellingPriceBdt,
          sessionId: localStorage.getItem('kx_session_id') || `sess_${Date.now()}`,
          actionType: 'ADD_TO_CART',
        }),
      }).catch(() => {});
    } catch {
      // non-blocking
    }

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.product.id === product.id && item.variant === chosenVariant
      );
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx] = {
          ...copy[existingIdx],
          quantity: copy[existingIdx].quantity + 1,
        };
        return copy;
      }
      return [...prev, { product, quantity: 1, variant: chosenVariant }];
    });
    setCheckoutStep('CART');
    setCartOpen(true);
  };

  const updateCartQuantity = (idx: number, delta: number) => {
    setCart((prev) => {
      const copy = [...prev];
      const nextQty = copy[idx].quantity + delta;
      if (nextQty <= 0) {
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...copy[idx], quantity: nextQty };
      }
      return copy;
    });
  };

  const subtotalBdt = cart.reduce(
    (sum, item) => sum + item.product.sellingPriceBdt * item.quantity,
    0
  );
  const baseDeliveryBdt =
    cityZone === 'INSIDE_DHAKA'
      ? store?.deliveryInsideDhakaBdt ?? 70
      : store?.deliveryOutsideDhakaBdt ?? 130;
  const deliveryFeeBdt =
    cart.length === 0
      ? 0
      : store?.freeDeliveryMinBdt && subtotalBdt >= store.freeDeliveryMinBdt
      ? 0
      : baseDeliveryBdt;
  const totalPayableBdt = subtotalBdt + deliveryFeeBdt;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!customerName.trim() || !customerPhone.trim() || !shippingAddress.trim()) {
      setCheckoutError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার নাম, মোবাইল নম্বর এবং সম্পূর্ণ ঠিকানা প্রদান করুন।'
          : 'Please fill in your full name, phone number, and delivery address.'
      );
      return;
    }

    setSubmittingOrder(true);
    try {
      const res = await fetch(`/api/public/stores/${encodeURIComponent(slug)}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          cityZone,
          paymentMethod,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            variant: item.variant,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || 'Checkout failed.');
      } else {
        setConfirmedOrder(data);
        setCart([]);
        setCheckoutStep('CONFIRMED');
        fetchStorefront();
      }
    } catch {
      setCheckoutError('Network error while submitting order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackingError(null);
    setTrackedOrderResult(null);
    if (!trackingNumberInput.trim()) return;
    try {
      const res = await fetch(
        `/api/public/orders/${encodeURIComponent(trackingNumberInput.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackingError(data.error || 'Order not found');
      } else {
        setTrackedOrderResult(data);
      }
    } catch {
      setTrackingError('Could not retrieve order status.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-6xl space-y-6 animate-pulse">
          <div className="h-14 bg-slate-100 rounded-lg w-full" />
          <div className="h-72 bg-slate-100 rounded-xl w-full" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-80 bg-slate-100 rounded-xl" />
            <div className="h-80 bg-slate-100 rounded-xl" />
            <div className="h-80 bg-slate-100 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          {lang === 'bn' ? 'স্টোরফ্রন্ট পাওয়া যায়নি' : 'Storefront Not Available'}
        </h1>
        <p className="text-slate-600 mb-6 max-w-md">{error}</p>
        <button
          onClick={onExitToPlatform}
          className="px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
        >
          {lang === 'bn' ? 'প্ল্যাটফর্ম হোমপেজে ফিরুন' : 'Return to Platform Home'}
        </button>
      </div>
    );
  }

  const categories = Array.from(
    new Set(products.map((p) => p.category).filter(Boolean))
  );

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.titleBn && p.titleBn.toLowerCase().includes(q)) ||
      p.brandName.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const cartItemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const studioRecord = getStoreThemeStudioRecord(store.id || slug, {
    slug: store.slug,
    name: store.name,
    tagline: store.tagline,
    logoUrl: store.logoUrl || store.avatarUrl,
    contactPhone: store.contactPhone,
    whatsappNumber: store.whatsappNumber,
    contactEmail: store.contactEmail,
    address: store.storeAddress,
    primaryColor: store.primaryColor,
    accentColor: store.accentColor,
    themeStudioRecord: store.themeStudioRecord,
  });

  const hasPublishedStudioTheme =
    Boolean(store.themeStudioRecord) || studioRecord.version >= 1;

  const landingTemplateBundle = getResellerStoreTheme(
    String(store.id || store.slug || slug),
    'PRO',
    store.storeName || store.name
  );
  const hasPublishedLandingTemplate =
    (landingTemplateBundle.versionHistory && landingTemplateBundle.versionHistory.length > 0) ||
    landingTemplateBundle.activeConfig.templateId !== 'tmpl_minimal';

  const lpMatch = window.location.pathname.match(/\/store\/[^/]+\/lp\/([^/?#]+)/);
  const activeLpSlug = lpMatch ? decodeURIComponent(lpMatch[1]) : null;
  const matchedLpRecord = activeLpSlug
    ? landingPages.find((lp) => String(lp.slug).toLowerCase() === activeLpSlug.toLowerCase()) ||
      landingPages[0]
    : null;

  if (activeLpSlug) {
    const parsedConfig =
      parseTemplate01FromLandingPageRecord(matchedLpRecord) ||
      loadTemplate01ConfigLocal(store.id || slug, activeLpSlug)?.current ||
      createDefaultTemplate01Config({
        connectedProductId: String(matchedLpRecord?.linkedProductId || products[0]?.id || ''),
        connectedProductName:
          matchedLpRecord?.title || products[0]?.titleBn || products[0]?.title || 'গরুর কিমার ঝালমুড়ি মসলা',
        connectedProductPrice: Number(matchedLpRecord?.promoPriceBdt || products[0]?.sellingPriceBdt || 1190),
      });

    return (
      <div className="min-h-screen bg-slate-100/70 text-slate-900 w-full overflow-x-hidden flex justify-center">
        <div className="w-full max-w-3xl bg-white shadow-xs min-h-screen">
          <LandingPageTemplate01Renderer
            config={parsedConfig}
            products={products}
            isEditorPreview={false}
            storeName={store.storeName || store.name}
          onOpenCheckoutModal={() => {
            if (onOpenCheckout) {
              onOpenCheckout({
                storeSlug: store.slug || slug,
                productId: Number(parsedConfig.connectedProductId) || products[0]?.id,
                quantity: 1,
              });
            }
          }}
          onOrderSubmit={async (orderPayload) => {
            const rawProdId = orderPayload.productId || matchedLpRecord?.linkedProductId;
            const targetProductId =
              rawProdId === 'CUSTOM_STANDALONE' || Number(rawProdId) === 0
                ? 0
                : Number(rawProdId) || Number(products[0]?.id) || 0;
            const orderItems =
              Array.isArray(orderPayload.selectedItems) && orderPayload.selectedItems.length > 0
                ? orderPayload.selectedItems.map((it) => ({
                    productId: targetProductId,
                    resellerProductId: targetProductId,
                    name: it.name || parsedConfig.connectedProductName,
                    quantity: Math.max(1, Number(it.quantity) || 1),
                    unitPrice: Number(it.unitPrice) || Number(parsedConfig.connectedProductPrice) || 1190,
                    variant: it.variantLabel || 'Standard',
                  }))
                : [
                    {
                      productId: targetProductId,
                      resellerProductId: targetProductId,
                      name: parsedConfig.connectedProductName,
                      quantity: Math.max(1, Number(orderPayload.quantity) || 1),
                      unitPrice: Number(parsedConfig.connectedProductPrice) || 1190,
                      variant: 'Standard',
                    },
                  ];
            const res = await fetch(`/api/public/stores/${encodeURIComponent(slug)}/checkout`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                customerName: orderPayload.customerName,
                customerPhone: orderPayload.customerPhone,
                alternativePhone: orderPayload.alternativePhone || '',
                district: orderPayload.district || '',
                thanaArea: orderPayload.thanaArea || '',
                shippingAddress: orderPayload.customerAddress,
                cityZone: orderPayload.deliveryArea,
                paymentMethod: orderPayload.paymentMethod,
                customerNotes: orderPayload.notes || '',
                deliveryCharge: orderPayload.deliveryCharge,
                discountAmount: orderPayload.discountAmount,
                totalAmount: orderPayload.totalAmount,
                sourceChannel: 'LANDING_PAGE',
                landingPageId: matchedLpRecord?.id || null,
                landingPageSlug: activeLpSlug,
                landingPageTitle: matchedLpRecord?.title || parsedConfig.connectedProductName,
                items: orderItems,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              throw new Error(data.error || 'অর্ডার সম্পন্ন করা যায়নি।');
            }
          }}
        />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {!activeProduct && hasPublishedLandingTemplate ? (
        <div>
          <div className="bg-slate-900 text-white text-xs px-4 py-2 flex items-center justify-between">
            <button
              type="button"
              onClick={onExitToPlatform}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}</span>
            </button>
            <span className="font-mono text-[11px] text-slate-400">
              {store.storeName || store.name}
            </span>
          </div>
          <StorefrontTemplateEngine
            config={landingTemplateBundle.activeConfig}
            products={products}
            lang={lang}
            onOpenCheckout={(params) => {
              if (onOpenCheckout) {
                onOpenCheckout({
                  storeSlug: store.slug || slug,
                  productId: params.productId,
                  variant: params.variant,
                  quantity: params.quantity,
                });
              }
            }}
            isPreview={false}
          />
        </div>
      ) : !activeProduct && hasPublishedStudioTheme ? (
        <StorefrontDynamicRenderer
          design={studioRecord.published}
          store={store}
          products={products}
          lang={lang}
          onToggleLang={onToggleLang}
          onExitToPlatform={onExitToPlatform}
          cartCount={cartItemCount}
          onOpenCart={() => {
            setCheckoutStep('CART');
            setCartOpen(true);
          }}
          onAddToCart={(prod) => addToCart(prod)}
          onSelectProduct={(prod) => setActiveProduct(prod)}
          onOpenCheckout={onOpenCheckout}
          onOpenTracking={() => setTrackingModalOpen(true)}
        />
      ) : (
        <>
      {/* Slim Top Storefront Context Bar */}
      <div
        className="text-white text-xs py-2 px-6 flex items-center justify-between"
        style={{ backgroundColor: store.primaryColor || '#1E1B4B' }}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <button
            onClick={onExitToPlatform}
            className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'প্ল্যাটফর্ম ডিরেক্টরি' : 'Platform Directory'}</span>
          </button>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="truncate text-slate-200">
            {i18n.storefront.freeDeliveryNotice}:{' '}
            <strong className="font-mono tabular-nums text-white">
              {formatBdt(store.freeDeliveryMinBdt || 3500, lang)}+
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {store.customDomain && store.domainVerified && (
            <span className="hidden sm:inline-flex items-center gap-1 text-slate-200 font-mono text-[11px]">
              <Globe className="w-3 h-3" />
              {store.customDomain}
            </span>
          )}
          <button
            onClick={() => setTrackingModalOpen(true)}
            className="text-slate-200 hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0"
          >
            {i18n.storefront.trackOrder}
          </button>
          <button
            onClick={onToggleLang}
            aria-label="Toggle Language"
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {lang === 'bn' ? 'বাংলা / EN' : 'EN / বাংলা'}
          </button>
        </div>
      </div>

      {/* Reseller Custom Announcement Ticker Bar */}
      {store.announcementEnabled && store.announcementText && (
        <div
          className="text-slate-900 text-xs font-semibold py-2 px-6 flex items-center justify-center gap-2 border-b border-amber-300"
          style={{ backgroundColor: '#FDE68A' }}
          data-testid="store-announcement-bar"
        >
          <span className="w-2 h-2 rounded-full bg-amber-600 animate-ping shrink-0" />
          <span className="text-center truncate">{store.announcementText}</span>
        </div>
      )}

      {/* Strict 3-Zone Top Navigation Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Wordmark with optional store avatar and logo */}
        <div className="flex items-center gap-3 shrink-0">
          {store.avatarUrl && (
            <img
              src={store.avatarUrl}
              alt={store.name}
              className="w-10 h-10 rounded-full object-cover border-2 border-indigo-200 shadow-xs shrink-0"
              data-testid="store-avatar-img"
            />
          )}
          {store.logoUrl && !store.avatarUrl && (
            <img
              src={store.logoUrl}
              alt={store.name}
              className="w-9 h-9 object-contain rounded-md shrink-0"
            />
          )}
          <button
            onClick={() => {
              setActiveProduct(null);
              setSelectedCategory('ALL');
            }}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap text-left cursor-pointer hover:opacity-90 transition-opacity"
          >
            {lang === 'bn' && store.nameBn ? store.nameBn : store.name}
          </button>
        </div>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            onClick={() => {
              setActiveProduct(null);
              setSelectedCategory('ALL');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'ALL' && !activeProduct
                ? 'text-slate-900 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            {i18n.storefront.allCategories}
          </button>
          {categories.slice(0, 4).map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setActiveProduct(null);
                setSelectedCategory(cat);
              }}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat && !activeProduct
                  ? 'text-slate-900 underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              {cat}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action (Shopping Bag) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              setCheckoutStep('CART');
              setCartOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: store.primaryColor || '#1E1B4B' }}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{i18n.storefront.cartTitle}</span>
            <span className="font-mono tabular-nums">({formatNumber(cartItemCount, lang)})</span>
          </button>
        </div>
      </header>

      {/* Main Content Area: Either Contiguous Product Detail View (PDP) or Storefront Catalog */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeProduct ? (
          /* Contiguous Purchase Module (PDP) */
          <div className="space-y-8">
            <button
              onClick={() => setActiveProduct(null)}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{i18n.storefront.backToStore}</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div
                  className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-50 cursor-zoom-in"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    const inner = e.currentTarget.querySelector('[data-zoom-layer="true"]') as HTMLElement | null;
                    if (inner) {
                      inner.style.transformOrigin = `${x}% ${y}%`;
                    }
                  }}
                >
                  <div
                    data-zoom-layer="true"
                    className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.85]"
                  >
                    <ProductVisual
                      src={activeProduct.imageUrl}
                      alt={activeProduct.title}
                      category={activeProduct.category}
                    />
                  </div>
                  <span className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-semibold backdrop-blur-xs opacity-90 group-hover:opacity-0 transition-opacity">
                    🔍 {lang === 'bn' ? 'হোভার করে জুম দেখুন' : 'Hover to Zoom'}
                  </span>
                </div>
                {activeProduct.videoUrl && (
                  <div className="pt-2" data-testid="pdp-video-container">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <span>{lang === 'bn' ? '🎥 ভিডিও প্রদর্শনী (Clean Video Showcase)' : '🎥 Product Video Showcase'}</span>
                    </div>
                    <CleanBrandingVideoPlayer
                      videoUrl={activeProduct.videoUrl}
                      videoSource={activeProduct.videoSource}
                      title={activeProduct.title}
                      aspectRatio="video"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-6 lg:p-8 bg-white space-y-6">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold uppercase tracking-wider text-slate-700">
                    {activeProduct.brandName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProduct.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">SKU: {activeProduct.sku}</span>
                </div>

                <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 leading-tight">
                  {lang === 'bn' && activeProduct.titleBn
                    ? activeProduct.titleBn
                    : activeProduct.title}
                </h1>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {formatBdt(activeProduct.sellingPriceBdt, lang)}
                  </span>
                  {activeProduct.compareAtPriceBdt && (
                    <span className="text-sm font-mono tabular-nums text-slate-400 line-through">
                      {formatBdt(activeProduct.compareAtPriceBdt, lang)}
                    </span>
                  )}
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs font-medium text-emerald-700">
                    {activeProduct.stockQuantity > 0
                      ? `${i18n.storefront.inStock} (${formatNumber(activeProduct.stockQuantity, lang)})`
                      : i18n.storefront.outOfStock}
                  </span>
                </div>

                <div
                  className="text-sm text-slate-600 leading-relaxed prose prose-sm max-w-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_table]:w-full [&_table]:border-collapse [&_img]:rounded-xl"
                  dangerouslySetInnerHTML={{ __html: activeProduct.description || '' }}
                />

                {/* Variant Selector */}
                {(() => {
                  let variants: string[] = ['Standard'];
                  try {
                    variants = JSON.parse(activeProduct.variantsJson || '["Standard"]');
                  } catch {
                    // fallback
                  }
                  return (
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        {lang === 'bn' ? 'ভ্যারিয়েন্ট নির্বাচন করুন' : 'Select Variant / Size'}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {variants.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setSelectedVariant(v)}
                            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                              selectedVariant === v
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Action Buttons: Add to Cart, Buy Now, Call & WhatsApp */}
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={activeProduct.stockQuantity <= 0}
                      onClick={() => addToCart(activeProduct, selectedVariant)}
                      className="w-full py-3 px-4 rounded-xl text-white font-bold text-xs transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer"
                      style={{ backgroundColor: store.primaryColor || '#1E1B4B' }}
                    >
                      {i18n.storefront.addToCart} — {formatBdt(activeProduct.sellingPriceBdt, lang)}
                    </button>

                    <button
                      type="button"
                      disabled={activeProduct.stockQuantity <= 0}
                      onClick={() => {
                        if (onOpenCheckout) {
                          onOpenCheckout({
                            storeSlug: slug,
                            productId: activeProduct.id,
                            variant: selectedVariant,
                            quantity: 1,
                          });
                        } else {
                          addToCart(activeProduct, selectedVariant);
                        }
                      }}
                      data-testid="pdp-buy-now-btn"
                      className="w-full py-3 px-4 rounded-xl text-white font-bold text-xs bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {lang === 'bn' ? 'অর্ডার করুন (Buy Now)' : 'Buy Now'}
                    </button>
                  </div>

                  {/* Reseller Call & WhatsApp Direct Action Bar */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <a
                      href={formatResellerTelUrl(store.contactPhone || '01712889900')}
                      data-testid="pdp-call-btn"
                      className="py-2.5 px-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{lang === 'bn' ? 'কল করুন' : 'Call Seller'}</span>
                    </a>

                    <a
                      href={formatResellerWhatsAppUrl(
                        store.whatsappNumber || store.contactPhone || '01712889900',
                        activeProduct.title,
                        selectedVariant,
                        activeProduct.sellingPriceBdt
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="pdp-whatsapp-btn"
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
                    </a>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <Truck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>{activeProduct.shippingDetails}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>{activeProduct.returnPolicy}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Store-Isolated Customer Reviews & Write a Review Section */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {lang === 'bn'
                        ? `ভেরিফাইড কাস্টমার রিভিউ (${(activeProduct.approvedReviews || []).length})`
                        : `Verified Customer Reviews (${(activeProduct.approvedReviews || []).length})`}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {lang === 'bn'
                        ? `শুধুমাত্র ${store.name}-এর ভেরিফাইড কাস্টমারদের অ্যাপ্রুভকৃত রিভিউ`
                        : `Verified customer reviews approved by ${store.name}`}
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-mono text-xs font-bold">
                    ★ {activeProduct.ratingAverage || '5.0'} / 5.0
                  </div>
                </div>

                <div className="space-y-3">
                  {(activeProduct.approvedReviews || []).map((rev: any) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-xs text-slate-900">{rev.customerName}</div>
                        <div className="text-amber-500 text-xs font-bold">
                          {'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating || 5))))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">“{rev.comment}”</p>
                      {rev.replyText && (
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                          <span className="font-bold text-slate-800">{store.name} Reply:</span>{' '}
                          {rev.replyText}
                        </div>
                      )}
                    </div>
                  ))}

                  {(!activeProduct.approvedReviews ||
                    activeProduct.approvedReviews.length === 0) && (
                    <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                      {lang === 'bn'
                        ? 'এই পণ্যে এখনো কোনো রিভিউ প্রকাশিত হয়নি। প্রথম রিভিউটি আপনি দিন!'
                        : 'No approved reviews yet for this product. Be the first to write a review!'}
                    </div>
                  )}
                </div>
              </div>

              {/* Write a Review Form */}
              <div className="lg:col-span-5">
                <form
                  onSubmit={(e) => handleSubmitProductReview(e, activeProduct.id)}
                  className="p-6 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4"
                >
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {lang === 'bn' ? 'এই পণ্য সম্পর্কে রিভিউ লিখুন' : 'Write a Product Review'}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lang === 'bn'
                        ? 'আপনার রিভিউটি স্টোর অ্যাডমিন অ্যাপ্রুভ করার পর এই পেজে যুক্ত হবে।'
                        : 'Your review will be published on this store page after verification.'}
                    </p>
                  </div>

                  {reviewFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-medium border ${
                        reviewFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      {reviewFeedback.message}
                    </div>
                  )}

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={reviewCustomerName}
                        onChange={(e) => setReviewCustomerName(e.target.value)}
                        placeholder={lang === 'bn' ? 'আপনার নাম লিখুন' : 'Enter your full name'}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
                        </label>
                        <input
                          type="text"
                          value={reviewCustomerPhone}
                          onChange={(e) => setReviewCustomerPhone(e.target.value)}
                          placeholder="017..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'রেটিং (১-৫ স্টার)' : 'Rating'}
                        </label>
                        <select
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value={5}>★★★★★ (5/5)</option>
                          <option value={4}>★★★★☆ (4/5)</option>
                          <option value={3}>★★★☆☆ (3/5)</option>
                          <option value={2}>★★☆☆☆ (2/5)</option>
                          <option value={1}>★☆☆☆☆ (1/5)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'আপনার মতামত *' : 'Your Review *'}
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder={
                          lang === 'bn'
                            ? 'পণ্যের মান ও ডেলিভারি সম্পর্কে আপনার অভিজ্ঞতা লিখুন...'
                            : 'Share your experience with this product...'
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview}
                      data-testid="submit-product-review-btn"
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
                    >
                      {submittingReview
                        ? lang === 'bn'
                          ? 'জমা হচ্ছে...'
                          : 'Submitting...'
                        : lang === 'bn'
                        ? 'রিভিউ জমা দিন'
                        : 'Submit Review'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        ) : (
          /* Storefront Hero + Featured Collection Grid */
          <div className="space-y-12">
            {/* Section 1: Split Storefront Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
              <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{i18n.storefront.independentBadge}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">/store/{store.slug}</span>
                  </div>
                  <h1
                    className="text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight"
                    style={{ textWrap: 'balance' } as React.CSSProperties}
                  >
                    {lang === 'bn' && store.nameBn ? store.nameBn : store.name}
                  </h1>
                  <p className="text-base text-slate-600 max-w-xl leading-relaxed">
                    {lang === 'bn' && store.taglineBn ? store.taglineBn : store.tagline}
                  </p>
                </div>

                {/* Search & Category Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={i18n.storefront.searchPlaceholder}
                      aria-label={i18n.storefront.searchPlaceholder}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                </div>

                {/* Store Trust Badges */}
                {(() => {
                  let badges: string[] = [];
                  try {
                    badges = typeof store.trustBadgesJson === 'string' ? JSON.parse(store.trustBadgesJson) : store.trustBadgesJson;
                  } catch {
                    badges = ['১০০% আসল প্রোডাক্ট', 'ক্যাশ অন ডেলিভারি', 'সারা বাংলাদেশে হোম ডেলিভারি'];
                  }
                  if (!Array.isArray(badges) || badges.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-2 pt-1" data-testid="store-trust-badges">
                      {badges.map((b, i) => (
                        <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{b}</span>
                        </span>
                      ))}
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-200/80">
                  {store.contactPhone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      {store.contactPhone}
                    </span>
                  )}
                  {store.storeAddress && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {store.storeAddress}
                    </span>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[260px] lg:h-full bg-slate-100">
                <ProductVisual
                  src={products[0]?.imageUrl}
                  alt={store.name}
                  category={products[0]?.category || 'Apparel'}
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {/* Section 2: Interactive Category Filter Bar & 3-Column Product Grid */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {lang === 'bn' ? 'স্টোর ক্যাটালগ ও কালেকশন' : 'Storefront Collection'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? `মোট ${formatNumber(filteredProducts.length, lang)}টি অনুমোদিত ও প্রকাশিত পণ্য`
                      : `Showing ${filteredProducts.length} published products in this store`}
                  </p>
                </div>

                {/* Interactive Filter Controls */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                  <button
                    onClick={() => setSelectedCategory('ALL')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategory === 'ALL'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {i18n.storefront.allCategories}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        selectedCategory === cat
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="border border-slate-200 rounded-xl p-12 text-center space-y-3">
                  <p className="text-sm text-slate-600">
                    {lang === 'bn'
                      ? 'আপনার অনুসন্ধানের সাথে মিলে এমন কোনো পণ্য পাওয়া যায়নি।'
                      : 'No products matched your current filter.'}
                  </p>
                  <button
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg"
                  >
                    {lang === 'bn' ? 'সকল পণ্য দেখুন' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredProducts.map((product) => (
                    <article
                      key={product.id}
                      className="group border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <div>
                        <div
                          onClick={() => {
                            let variants: string[] = ['Standard'];
                            try {
                              variants = JSON.parse(product.variantsJson || '["Standard"]');
                            } catch {
                              // ignore
                            }
                            setSelectedVariant(variants[0] || 'Standard');
                            setActiveProduct(product);
                          }}
                          className="aspect-[4/3] w-full bg-slate-50 overflow-hidden cursor-pointer border-b border-slate-100"
                        >
                          <ProductVisual
                            src={product.imageUrl}
                            alt={product.title}
                            category={product.category}
                          />
                        </div>

                        <div className="p-5 space-y-2">
                          {/* Unboxed Clean Metadata */}
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="uppercase tracking-wider font-medium text-slate-600">
                              {product.brandName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{product.category}</span>
                          </div>

                          <h3
                            onClick={() => setActiveProduct(product)}
                            className="text-base font-semibold text-slate-900 hover:text-indigo-900 cursor-pointer line-clamp-1"
                          >
                            {lang === 'bn' && product.titleBn ? product.titleBn : product.title}
                          </h3>

                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {String(product.description || '').replace(/<[^>]+>/g, ' ').trim()}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-4 border-t border-slate-100">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                            {formatBdt(product.sellingPriceBdt, lang)}
                          </span>
                          {product.compareAtPriceBdt && (
                            <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                              {formatBdt(product.compareAtPriceBdt, lang)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <a
                            href={formatResellerTelUrl(store.contactPhone || '01712889900')}
                            data-testid={`card-call-btn-${product.id}`}
                            className="p-2 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer"
                            title={lang === 'bn' ? 'কল করুন' : 'Call'}
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>

                          <a
                            href={formatResellerWhatsAppUrl(
                              store.whatsappNumber || store.contactPhone || '01712889900',
                              product.title,
                              'Standard',
                              product.sellingPriceBdt
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid={`card-wa-btn-${product.id}`}
                            className="p-2 text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                            title={lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              if (onOpenCheckout) {
                                onOpenCheckout({
                                  storeSlug: slug,
                                  productId: product.id,
                                  variant: 'Standard',
                                  quantity: 1,
                                });
                              } else {
                                addToCart(product);
                              }
                            }}
                            data-testid={`card-buy-now-btn-${product.id}`}
                            className="px-3 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
                          >
                            {lang === 'bn' ? 'বাই নাউ' : 'Buy Now'}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Storefront Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 mt-16 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">
              {lang === 'bn' && store.nameBn ? store.nameBn : store.name}
            </span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{i18n.storefront.independentBadge}</span>
          </div>
          <div className="flex items-center gap-4">
            <span>
              {lang === 'bn' ? 'ঢাকার ভেতরে ডেলিভারি:' : 'Inside Dhaka:'}{' '}
              <strong className="font-mono tabular-nums text-slate-700">
                {formatBdt(store.deliveryInsideDhakaBdt, lang)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'bn' ? 'ঢাকার বাইরে:' : 'Outside Dhaka:'}{' '}
              <strong className="font-mono tabular-nums text-slate-700">
                {formatBdt(store.deliveryOutsideDhakaBdt, lang)}
              </strong>
            </span>
          </div>
        </div>
      </footer>
        </>
      )}

      {/* Slide-Over Shopping Bag & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white h-full shadow-xl flex flex-col justify-between overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-lg font-bold text-slate-900">
                {checkoutStep === 'CONFIRMED'
                  ? i18n.storefront.orderConfirmedTitle
                  : i18n.storefront.cartTitle}
              </h2>
              <button
                onClick={() => setCartOpen(false)}
                aria-label="Close Shopping Bag"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex-1 space-y-6">
              {checkoutStep === 'CONFIRMED' && confirmedOrder ? (
                <div className="space-y-6">
                  <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>{i18n.storefront.orderConfirmedTitle}</span>
                    </div>
                    <p className="text-xs text-emerald-700">
                      {i18n.storefront.orderNumberLabel}:{' '}
                      <strong className="font-mono text-sm">{confirmedOrder.orderNumber}</strong>
                    </p>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{i18n.storefront.customerName}:</span>
                      <span className="font-medium text-slate-900">{confirmedOrder.customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{i18n.storefront.customerPhone}:</span>
                      <span className="font-mono text-slate-900">{confirmedOrder.customerPhone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{i18n.storefront.shippingAddress}:</span>
                      <span className="font-medium text-slate-900 text-right">
                        {confirmedOrder.shippingAddress}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-100">
                      <span className="font-semibold text-slate-900">{i18n.storefront.totalPayable}:</span>
                      <span className="font-bold font-mono tabular-nums text-slate-900 text-sm">
                        {formatBdt(confirmedOrder.totalAmountBdt, lang)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      setCheckoutStep('CART');
                    }}
                    className="w-full py-3 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                  >
                    {i18n.storefront.backToStore}
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto stroke-[1.5]" />
                  <p className="text-sm text-slate-500">{i18n.storefront.emptyCart}</p>
                </div>
              ) : checkoutStep === 'CART' ? (
                <div className="space-y-4">
                  {cart.map((item, idx) => (
                    <div
                      key={`${item.product.id}-${item.variant}`}
                      className="flex items-center justify-between gap-4 p-3.5 border border-slate-200 rounded-xl"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-100">
                        <ProductVisual
                          src={item.product.imageUrl}
                          alt={item.product.title}
                          category={item.product.category}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-slate-900 truncate">
                          {lang === 'bn' && item.product.titleBn
                            ? item.product.titleBn
                            : item.product.title}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {item.variant} · {formatBdt(item.product.sellingPriceBdt, lang)}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateCartQuantity(idx, -1)}
                            className="p-1 border border-slate-200 rounded hover:bg-slate-50"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-mono tabular-nums px-1.5">
                            {formatNumber(item.quantity, lang)}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateCartQuantity(idx, 1)}
                            className="p-1 border border-slate-200 rounded hover:bg-slate-50"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums text-xs font-bold text-slate-900">
                        {formatBdt(item.product.sellingPriceBdt * item.quantity, lang)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form id="storefront-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                  {checkoutError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                      {checkoutError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {i18n.storefront.customerName} *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Tanvir Ahmed"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {i18n.storefront.customerPhone} *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                      placeholder="017XXXXXXXX"
                      maxLength={11}
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm font-mono tracking-wider ${
                        customerPhone && (!/^01[3-9]/.test(customerPhone) || customerPhone.length < 11)
                          ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:border-rose-600'
                          : 'border-slate-200 focus:border-indigo-600'
                      }`}
                    />
                    {customerPhone && !/^01[3-9]/.test(customerPhone) && (
                      <p className="text-[10px] font-medium text-rose-600 mt-1">
                        {lang === 'bn'
                          ? 'মোবাইল নম্বর অবশ্যই 013-019 দিয়ে শুরু হতে হবে'
                          : 'Mobile number must start with 013-019'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {i18n.storefront.cityZone} *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCityZone('INSIDE_DHAKA')}
                        className={`py-2.5 px-3 text-xs font-medium rounded-lg border text-left ${
                          cityZone === 'INSIDE_DHAKA'
                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 font-semibold'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <div>{i18n.storefront.insideDhaka}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {formatBdt(store.deliveryInsideDhakaBdt, lang)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCityZone('OUTSIDE_DHAKA')}
                        className={`py-2.5 px-3 text-xs font-medium rounded-lg border text-left ${
                          cityZone === 'OUTSIDE_DHAKA'
                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 font-semibold'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <div>{i18n.storefront.outsideDhaka}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {formatBdt(store.deliveryOutsideDhakaBdt, lang)}
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {i18n.storefront.shippingAddress} *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder={lang === 'bn' ? 'বাসা/রোড নম্বর, এলাকা, থানা/জেলা' : 'House, Road, Area, City/Thana'}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {i18n.storefront.paymentMethod}
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm bg-white"
                    >
                      <option value="COD">{i18n.storefront.cod}</option>
                      <option value="BKASH">{i18n.storefront.bkash}</option>
                      <option value="NAGAD">{i18n.storefront.nagad}</option>
                    </select>
                  </div>
                </form>
              )}
            </div>

            {cart.length > 0 && checkoutStep !== 'CONFIRMED' && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>{i18n.storefront.subtotal}</span>
                    <span className="font-mono tabular-nums">{formatBdt(subtotalBdt, lang)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{i18n.storefront.deliveryFee}</span>
                    <span className="font-mono tabular-nums">
                      {deliveryFeeBdt === 0
                        ? lang === 'bn'
                          ? 'ফ্রি (৳০)'
                          : 'FREE (৳0)'
                        : formatBdt(deliveryFeeBdt, lang)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                    <span>{i18n.storefront.totalPayable}</span>
                    <span className="font-mono tabular-nums">{formatBdt(totalPayableBdt, lang)}</span>
                  </div>
                </div>

                {checkoutStep === 'CART' ? (
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('FORM')}
                    className="w-full py-3 px-5 rounded-lg text-white text-xs font-semibold transition-opacity hover:opacity-95 cursor-pointer"
                    style={{ backgroundColor: store.primaryColor || '#1E1B4B' }}
                  >
                    {i18n.storefront.proceedToCheckout}
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('CART')}
                      className="px-4 py-3 border border-slate-200 bg-white rounded-lg text-xs font-medium text-slate-700"
                    >
                      {lang === 'bn' ? 'পেছনে' : 'Back'}
                    </button>
                    <button
                      type="submit"
                      form="storefront-checkout-form"
                      disabled={submittingOrder}
                      className="flex-1 py-3 px-5 rounded-lg text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: store.accentColor || '#4F46E5' }}
                    >
                      {submittingOrder
                        ? '...'
                        : `${i18n.storefront.placeOrderBtn} (${formatBdt(totalPayableBdt, lang)})`}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Tracking Modal */}
      {trackingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{i18n.storefront.trackOrder}</h3>
              <button
                onClick={() => setTrackingModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleTrackOrder} className="flex gap-2">
              <input
                type="text"
                value={trackingNumberInput}
                onChange={(e) => setTrackingNumberInput(e.target.value)}
                placeholder="KXH-2026-1041"
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
              >
                {lang === 'bn' ? 'খুঁজুন' : 'Track'}
              </button>
            </form>
            {trackingError && <p className="text-xs text-red-600">{trackingError}</p>}
            {trackedOrderResult && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between font-mono">
                  <span className="font-bold">{trackedOrderResult.orderNumber}</span>
                  <span className="font-semibold text-indigo-700">
                    {trackedOrderResult.orderStatus}
                  </span>
                </div>
                <div className="text-slate-600">
                  {trackedOrderResult.customerName} · {trackedOrderResult.shippingAddress}
                </div>
                <div className="font-mono font-bold text-slate-900 pt-1 border-t border-slate-200">
                  {i18n.storefront.totalPayable}: {formatBdt(trackedOrderResult.totalAmountBdt, lang)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reseller Storefront Footer */}
      <footer className="bg-white border-t border-slate-200 mt-16 py-10 px-4 sm:px-8 text-xs text-slate-600">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              {store?.avatarUrl ? (
                <img src={parseGoogleDriveImageUrl(store.avatarUrl)} alt="Logo" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">
                  {(store?.name || 'S').slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="font-bold text-sm text-slate-900">{store?.name || 'Storefront'}</span>
            </div>
            <p className="text-slate-500 text-xs leading-relaxed">
              {store?.tagline || (lang === 'bn' ? 'আস্থা ও গুণগতমানের নিশ্চয়তায় আপনার বিশ্বস্ত অনলাইন শপ।' : 'Your trusted online shopping destination for authentic quality.')}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
              {lang === 'bn' ? 'যোগাযোগ ও কন্টাক্ট' : 'Contact Channels'}
            </h4>
            {store?.contactPhone && (
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-indigo-600" />
                <span>{store.contactPhone}</span>
              </div>
            )}
            {store?.contactEmail && (
              <div className="flex items-center gap-2 text-slate-700">
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                <span>{store.contactEmail}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-indigo-600" />
              <span>{store?.storeAddress || (lang === 'bn' ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh')}</span>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
              {lang === 'bn' ? 'সোশ্যাল মিডিয়া ও পেজ' : 'Social Media & Links'}
            </h4>
            <div className="flex flex-wrap gap-3 pt-1">
              {(() => {
                try {
                  const sl = typeof store?.socialLinksJson === 'string' ? JSON.parse(store.socialLinksJson || '{}') : (store?.socialLinksJson || {});
                  return (
                    <>
                      {sl.facebook && (
                        <a href={sl.facebook} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">
                          Facebook
                        </a>
                      )}
                      {sl.youtube && (
                        <a href={sl.youtube} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 font-semibold hover:bg-red-100">
                          YouTube
                        </a>
                      )}
                      {sl.instagram && (
                        <a href={sl.instagram} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-pink-50 text-pink-700 font-semibold hover:bg-pink-100">
                          Instagram
                        </a>
                      )}
                      {sl.tiktok && (
                        <a href={sl.tiktok} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 font-semibold hover:bg-slate-200">
                          TikTok
                        </a>
                      )}
                    </>
                  );
                } catch {
                  return null;
                }
              })()}
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-[11px] pb-16 sm:pb-0">
          <div>
            © 2026 {store?.name || 'Storefront'}. All rights reserved. Powered by KenaX BD.
          </div>
          <div className="flex gap-4">
            <span>Secure Cash on Delivery</span>
            <span>•</span>
            <span>7-Day Replacement Guarantee</span>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Quick Navigation & Direct Order Bottom Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 flex items-center justify-around shadow-2xl text-[10px] font-bold text-slate-700">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('ALL');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex flex-col items-center gap-0.5 text-slate-700 hover:text-purple-700"
        >
          <span className="text-base">🏠</span>
          <span>{lang === 'bn' ? 'হোম' : 'Home'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const searchEl = document.querySelector('input[type="text"]');
            if (searchEl) (searchEl as HTMLElement).focus();
            else window.scrollTo({ top: 300, behavior: 'smooth' });
          }}
          className="flex flex-col items-center gap-0.5 text-slate-700 hover:text-purple-700"
        >
          <Search className="w-4 h-4 text-purple-600" />
          <span>{lang === 'bn' ? 'খুঁজুন' : 'Search'}</span>
        </button>

        {store?.whatsappNumber || store?.contactPhone ? (
          <a
            href={formatResellerWhatsAppUrl(
              store?.whatsappNumber || store?.contactPhone,
              lang === 'bn'
                ? `হ্যালো ${store?.name || 'স্টোর'}, আমি প্রোডাক্ট দেখতে চাই`
                : `Hello ${store?.name || 'Store'}, I want to place an order.`
            )}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center gap-0.5 text-emerald-700 hover:text-emerald-900"
          >
            <span className="text-base">💬</span>
            <span>WhatsApp</span>
          </a>
        ) : null}

        {store?.contactPhone ? (
          <a
            href={formatResellerTelUrl(store.contactPhone)}
            className="flex flex-col items-center gap-0.5 text-blue-700 hover:text-blue-900"
          >
            <Phone className="w-4 h-4 text-blue-600" />
            <span>{lang === 'bn' ? 'কল করুন' : 'Call'}</span>
          </a>
        ) : null}

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center gap-0.5 text-purple-700 hover:text-purple-900"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4 text-purple-600" />
            {cart.reduce((s, i) => s + i.quantity, 0) > 0 && (
              <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <span>{lang === 'bn' ? 'কার্ট' : 'Cart'}</span>
        </button>
      </div>
    </div>
  );
};
