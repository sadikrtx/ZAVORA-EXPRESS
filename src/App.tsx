import React, { useState, useEffect } from 'react';
import {
  Store,
  ShieldCheck,
  Lock,
  Layers,
  ArrowRight,
  CheckCircle2,
  Globe,
  LogIn,
  UserPlus,
  LayoutDashboard,
  ShieldAlert,
  ExternalLink,
  Sparkles,
  BookOpen,
  X,
  KeyRound,
  Building2,
  Package,
  Clock,
  Ban,
  LogOut,
} from 'lucide-react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  LanguageCode,
  formatBdt,
  formatNumber,
  normalizeAppRole,
  getRoleBadgeBn,
  getRoleDashboardRoute,
} from './utils/businessRules';
import { t } from './locales/translations';
import {
  SessionRole,
  routeTypeToSessionRole,
  getRoleToken,
  setRoleToken,
  clearRoleToken,
  getLegacyMigrationToken,
  getOtherActiveSessionRoles,
} from './utils/roleSession';
import { STUDIO_VISUALS } from './utils/productVisuals';
import { ProductVisual } from './components/ProductVisual';
import { PublicStorefrontView } from './components/PublicStorefrontView';
import { ResellerDashboardView } from './components/ResellerDashboardView';
import { SuperAdminConsoleView } from './components/SuperAdminConsoleView';
import { CustomerMarketplaceView } from './components/CustomerMarketplaceView';
import { FullCheckoutView } from './components/FullCheckoutView';
import { ZavoraLogo } from './components/ZavoraLogo';
import { AccessDeniedPage } from './components/AccessDeniedPage';
import { AdminLoginPage } from './components/AdminLoginPage';
import { SellerEntryPage } from './components/SellerEntryPage';
import { PartnerResellerEntryPage } from './components/PartnerResellerEntryPage';
import { PublicPolicyPageView } from './components/PublicPolicyPageView';
import { NotFoundPage } from './components/NotFoundPage';
import { ErrorBoundary } from './components/ErrorBoundary';

type ActiveRoute =
  | { type: 'CUSTOMER_MARKETPLACE'; productParam?: string | null }
  | { type: 'PLATFORM_HOME' }
  | { type: 'STOREFRONT'; slug: string }
  | { type: 'POLICY'; slug: string }
  | { type: 'FULL_CHECKOUT'; storeSlug: string; productId?: number; variant?: string; quantity?: number }
  | { type: 'SELLER_ENTRY'; tab?: 'login' | 'signup' }
  | { type: 'PARTNER_RESELLER_ENTRY'; tab?: 'login' | 'signup' }
  | { type: 'SELLER_DASHBOARD' }
  | { type: 'RESELLER_DASHBOARD' }
  | { type: 'BLOCKED_ROUTE' }
  | { type: 'NOT_FOUND' }
  | { type: 'ADMIN_LOGIN' }
  | { type: 'SUPER_ADMIN' };

const REMOVED_VENDOR_SUBPATH_REGEX =
  /^\/(?:(?:seller|reseller)\/)?(?:suppliers|dealers|dropshipper|hr|hr-staff|hr-roles|b2b|wholesale|theme-design|services|accounting|loss-damage|drop-[a-z-]+|erp)(?:\/|$)/i;

const BLOCKED_CUSTOMER_WALLET_ROUTE_REGEX =
  /^\/(?:wallet|statement|withdraw|accounts|topup)(?:\/|$)/i;

function parseRouteFromPathname(rawPath: string): ActiveRoute {
  const path = String(rawPath || '/');
  if (REMOVED_VENDOR_SUBPATH_REGEX.test(path) || BLOCKED_CUSTOMER_WALLET_ROUTE_REGEX.test(path)) {
    return { type: 'BLOCKED_ROUTE' };
  }
  if (path.startsWith('/checkout')) {
    const parts = path.replace('/checkout', '').split('/').filter(Boolean);
    const storeSlug = parts[0] || 'dhaka-style-studio';
    return { type: 'FULL_CHECKOUT', storeSlug };
  }
  if (path.startsWith('/store/')) {
    const slug = path.replace('/store/', '').split('/')[0];
    if (slug) return { type: 'STOREFRONT', slug };
  }
  if (path.startsWith('/s/')) {
    const slug = path.replace('/s/', '').split('/')[0];
    if (slug) return { type: 'STOREFRONT', slug };
  }
  if (path === '/seller-entry' || path.startsWith('/seller-entry/')) {
    return { type: 'SELLER_ENTRY' };
  }
  if (path === '/partner' || path.startsWith('/partner/')) {
    return { type: 'PARTNER_RESELLER_ENTRY' };
  }
  if (path === '/admin/login' || path.startsWith('/admin/login/')) {
    return { type: 'ADMIN_LOGIN' };
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { type: 'SUPER_ADMIN' };
  }
  if (path === '/seller' || path.startsWith('/seller/')) {
    return { type: 'SELLER_DASHBOARD' };
  }
  if (path === '/reseller' || path.startsWith('/reseller/')) {
    return { type: 'RESELLER_DASHBOARD' };
  }
  if (path.startsWith('/policy/')) {
    const slug = path.replace('/policy/', '').split('/')[0] || 'privacy';
    return { type: 'POLICY', slug };
  }
  if (path === '/policy') return { type: 'POLICY', slug: 'privacy' };
  if (path.startsWith('/product/')) {
    const productParam = path.replace('/product/', '').split('/')[0];
    if (productParam) return { type: 'CUSTOMER_MARKETPLACE', productParam };
  }
  if (path === '/marketplace' || path.startsWith('/marketplace/')) {
    return { type: 'CUSTOMER_MARKETPLACE', productParam: null };
  }
  if (path === '/' || path === '') {
    return { type: 'CUSTOMER_MARKETPLACE', productParam: null };
  }
  return { type: 'NOT_FOUND' };
}

export default function App() {
  // Default language is Bengali ('bn') per specification, persisted in localStorage
  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('kenax_lang');
      return saved === 'en' || saved === 'bn' ? saved : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [route, setRoute] = useState<ActiveRoute>(() =>
    parseRouteFromPathname(window.location.pathname)
  );
  const activeSessionRole: SessionRole = routeTypeToSessionRole(route.type);

  const [token, setToken] = useState<string | null>(() => {
    const initialRoute = parseRouteFromPathname(window.location.pathname);
    const initialRole = routeTypeToSessionRole(initialRoute.type);
    return getRoleToken(initialRole) || getLegacyMigrationToken() || null;
  });
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(() => {
    const initialRoute = parseRouteFromPathname(window.location.pathname);
    const initialRole = routeTypeToSessionRole(initialRoute.type);
    return !(getRoleToken(initialRole) || getLegacyMigrationToken());
  });

  // Public homepage data & marketplace master switch
  const [publicStores, setPublicStores] = useState<any[]>([]);
  const [publicPlans, setPublicPlans] = useState<any[]>([]);
  const [loadingHome, setLoadingHome] = useState(true);
  const [marketplaceEnabled, setMarketplaceEnabled] = useState<boolean>(true);
  const [marketplaceStatusLoaded, setMarketplaceStatusLoaded] = useState<boolean>(false);

  // Auth Modal State (preserved across language switches)
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER' | 'RESET'>('LOGIN');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration Form State
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regBusinessName, setRegBusinessName] = useState('');
  const [regStoreName, setRegStoreName] = useState('');
  const [regStoreSlug, setRegStoreSlug] = useState('');
  const [regPlanId, setRegPlanId] = useState('plan_starter');

  // Forgot Password / Email OTP State
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<'EMAIL' | 'VERIFY_CODE' | 'NEW_PASSWORD'>('EMAIL');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [resetDemoCode, setResetDemoCode] = useState<string | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [authSuccessMessage, setAuthSuccessMessage] = useState<string | null>(null);

  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const i18n = t(lang);

  const handleToggleLang = () => {
    const next: LanguageCode = lang === 'bn' ? 'en' : 'bn';
    setLang(next);
    localStorage.setItem('kenax_lang', next);
    document.documentElement.lang = next;
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const navigateTo = (nextRoute: ActiveRoute, replace = false) => {
    setRoute(nextRoute);
    let url = '/';
    if (nextRoute.type === 'STOREFRONT') url = `/store/${nextRoute.slug}`;
    else if (nextRoute.type === 'POLICY') url = `/policy/${nextRoute.slug}`;
    else if (nextRoute.type === 'FULL_CHECKOUT') url = `/checkout/${nextRoute.storeSlug}`;
    else if (nextRoute.type === 'SELLER_ENTRY') {
      url = nextRoute.tab === 'login' ? '/seller-entry?tab=login' : '/seller-entry';
    } else if (nextRoute.type === 'PARTNER_RESELLER_ENTRY') {
      url = nextRoute.tab === 'login' ? '/partner?tab=login' : '/partner';
    }
    else if (nextRoute.type === 'SELLER_DASHBOARD') url = '/seller';
    else if (nextRoute.type === 'RESELLER_DASHBOARD') url = '/reseller';
    else if (nextRoute.type === 'ADMIN_LOGIN') url = '/admin/login';
    else if (nextRoute.type === 'SUPER_ADMIN') url = '/admin';
    else if (nextRoute.type === 'PLATFORM_HOME') url = '/partner';
    else if (nextRoute.type === 'CUSTOMER_MARKETPLACE') {
      url = nextRoute.productParam ? `/product/${nextRoute.productParam}` : '/';
    }
    if (replace) {
      window.history.replaceState({}, '', url);
    } else {
      window.history.pushState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRouteFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const loadPublicHome = async () => {
    setLoadingHome(true);
    try {
      const res = await fetch('/api/public/home');
      if (res.ok) {
        const data = await res.json();
        setPublicStores(data.stores || []);
        setPublicPlans(data.plans || []);
      }
    } catch (e) {
      console.error('Failed to fetch public home:', e);
    } finally {
      setLoadingHome(false);
    }
  };

  useEffect(() => {
    loadPublicHome();
    fetch('/api/public/marketplace-status')
      .then((r) => (r.ok ? r.json() : { marketplaceEnabled: true }))
      .then((d) => {
        setMarketplaceEnabled(d?.marketplaceEnabled !== false);
      })
      .catch(() => setMarketplaceEnabled(true))
      .finally(() => setMarketplaceStatusLoaded(true));
    fetch('/api/public/brand')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const b = d?.brand;
        if (!b) return;
        if (b.faviconUrl) {
          const link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
          if (link) link.href = b.faviconUrl;
        }
      })
      .catch(() => {});
  }, []);

  // Switch active token whenever navigating between role-scoped routes (customer / seller / reseller / admin)
  useEffect(() => {
    const roleToken = getRoleToken(activeSessionRole);
    const nextToken = roleToken || null;
    if (nextToken !== token) {
      setToken(nextToken);
      setCurrentUser(null);
      setAuthChecked(!nextToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionRole]);

  useEffect(() => {
    let cancelled = false;
    const verifyExistingSession = async () => {
      if (!token) {
        if (!cancelled) {
          setCurrentUser(null);
          setAuthChecked(true);
        }
        return;
      }
      if (!cancelled) setAuthChecked(false);
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          const verifiedRole = normalizeAppRole(data?.user?.role) as SessionRole;
          // Persist verified token into its TRUE role slot (migrates legacy tokens cleanly)
          setRoleToken(verifiedRole, token);
          if (verifiedRole === activeSessionRole) {
            setCurrentUser(data.user);
          } else {
            // Never let one role's token authenticate a different role's route/gate
            setCurrentUser(null);
            setToken(getRoleToken(activeSessionRole));
          }
        } else if (res.status === 401) {
          clearRoleToken(activeSessionRole);
          setToken(null);
          setCurrentUser(null);
        }
      } catch (e) {
        console.error('Session check failed:', e);
        // Keep stored token on transient network/cold-start errors so reload does not log user out
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
        }
      }
    };
    verifyExistingSession();
    return () => {
      cancelled = true;
    };
  }, [token, activeSessionRole]);

  // Synchronize browser URL when guest opens /admin or admin opens /admin/login
  useEffect(() => {
    if (!authChecked) return;
    if (route.type === 'SUPER_ADMIN' && (!currentUser || !token)) {
      window.history.replaceState({}, '', '/admin/login');
      setRoute({ type: 'ADMIN_LOGIN' });
    } else if (
      route.type === 'ADMIN_LOGIN' &&
      currentUser &&
      token &&
      normalizeAppRole(currentUser.role) === 'admin'
    ) {
      window.history.replaceState({}, '', '/admin');
      setRoute({ type: 'SUPER_ADMIN' });
    }
  }, [authChecked, route.type, currentUser, token]);

  const navigateForAuthenticatedUser = (userObj: any) => {
    const role = normalizeAppRole(userObj?.role);
    if (role === 'admin') {
      navigateTo({ type: 'SUPER_ADMIN' });
    } else if (role === 'seller') {
      navigateTo({ type: 'SELLER_DASHBOARD' });
    } else if (role === 'reseller') {
      navigateTo({ type: 'RESELLER_DASHBOARD' });
    } else {
      navigateTo({ type: 'CUSTOMER_MARKETPLACE' });
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।');
      } else {
        const roleKey = normalizeAppRole(data.user?.role) as SessionRole;
        setRoleToken(roleKey, data.token);
        setToken(data.token);
        setCurrentUser(data.user);
        setAuthChecked(true);
        setAuthModalOpen(false);
        navigateForAuthenticatedUser(data.user);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regFullName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
          businessName: regBusinessName || regStoreName,
          storeName: regStoreName,
          storeSlug: regStoreSlug,
          planId: regPlanId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Registration failed.');
      } else {
        const roleKey = normalizeAppRole(data.user?.role) as SessionRole;
        setRoleToken(roleKey, data.token);
        localStorage.setItem('zavora_last_registration', String(Date.now()));
        try {
          const bc = new BroadcastChannel('zavora_registration_channel');
          bc.postMessage({ type: 'NEW_USER_REGISTERED', user: data.user, timestamp: Date.now() });
          bc.close();
        } catch {}
        setToken(data.token);
        setCurrentUser(data.user);
        setAuthChecked(true);
        setAuthModalOpen(false);
        await loadPublicHome();
        navigateForAuthenticatedUser(data.user);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Registration error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Google authentication failed.');
      } else {
        const roleKey = normalizeAppRole(data.user?.role) as SessionRole;
        setRoleToken(roleKey, idToken);
        setToken(idToken);
        setCurrentUser(data.user);
        setAuthChecked(true);
        setAuthModalOpen(false);
        navigateForAuthenticatedUser(data.user);
      }
    } catch (err: any) {
      setAuthError(
        lang === 'bn'
          ? 'গুগল পপআপ লগইন সম্পন্ন হয়নি। আপনি ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করতে পারেন।'
          : 'Google sign-in popup was closed or blocked. You can sign in using email and password below.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = (roleOverride?: SessionRole) => {
    const roleToClear = roleOverride || activeSessionRole;
    clearRoleToken(roleToClear);
    signOut(auth).catch(() => {});
    setToken(null);
    setCurrentUser(null);
    setAuthChecked(true);
    if (roleToClear === 'admin') {
      navigateTo({ type: 'ADMIN_LOGIN' }, true);
    } else if (roleToClear === 'seller') {
      navigateTo({ type: 'SELLER_ENTRY' }, true);
    } else if (roleToClear === 'reseller') {
      navigateTo({ type: 'PARTNER_RESELLER_ENTRY' }, true);
    } else {
      navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true);
    }
  };

  const activeUserRole = currentUser ? normalizeAppRole(currentUser.role) : null;

  // Loading gate for protected routes so zero dashboard UI or data flashes before session verification
  if (
    !authChecked &&
    (route.type === 'SUPER_ADMIN' ||
      route.type === 'ADMIN_LOGIN' ||
      route.type === 'SELLER_DASHBOARD' ||
      route.type === 'RESELLER_DASHBOARD')
  ) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <ZavoraLogo variant="compact" />
          <div className="w-6 h-6 border-2 border-[#061A40] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-[#475569]">অনুমতি যাচাই করা হচ্ছে...</p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 0: WHITE-LABEL CUSTOMER MARKETPLACE (/, /marketplace, /product/:id)
  // When admin switches marketplace OFF, main domain renders /partner landing
  // and /marketplace /product/:id show a clean Bangla notice.
  // ============================================================================
  if (route.type === 'POLICY') {
    return (
      <PublicPolicyPageView
        slug={route.slug}
        onSelectSlug={(nextSlug) => navigateTo({ type: 'POLICY', slug: nextSlug })}
        onBackHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE', productParam: null })}
      />
    );
  }

  if (route.type === 'CUSTOMER_MARKETPLACE') {
    if (marketplaceStatusLoaded && !marketplaceEnabled) {
      const currentPath = window.location.pathname || '/';
      const isDirectMarketplacePath =
        currentPath.startsWith('/marketplace') || currentPath.startsWith('/product/');
      if (isDirectMarketplacePath) {
        return (
          <div
            data-testid="marketplace-disabled-notice"
            className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 text-center"
          >
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-xs p-8 space-y-5">
              <ZavoraLogo variant="compact" className="mx-auto" />
              <div className="space-y-2">
                <h1 className="text-xl font-bold text-slate-900">
                  মার্কেটপ্লেস বর্তমানে বন্ধ আছে
                </h1>
                <p className="text-sm text-slate-600">
                  এই মুহূর্তে Zavora Express মার্কেটপ্লেস রক্ষণাবেক্ষণ বা আপডেটের জন্য বন্ধ রাখা হয়েছে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo({ type: 'PARTNER_RESELLER_ENTRY' })}
                className="px-5 py-2.5 rounded-xl bg-[#061A40] hover:bg-[#0F2C65] text-white text-sm font-semibold cursor-pointer"
              >
                রিসেলার পার্টনার পেজে যান
              </button>
            </div>
          </div>
        );
      }
      return (
        <PartnerResellerEntryPage
          currentUser={currentUser}
          token={token}
          onAuthenticated={(newToken, newUser) => {
            setRoleToken('reseller', newToken);
            setToken(newToken);
            setCurrentUser(newUser);
            setAuthChecked(true);
          }}
          onGoHome={() => navigateTo({ type: 'PARTNER_RESELLER_ENTRY' })}
          onOpenResellerDashboard={() => navigateTo({ type: 'RESELLER_DASHBOARD' })}
        />
      );
    }

    return (
      <CustomerMarketplaceView
        lang={lang}
        onToggleLang={handleToggleLang}
        sessionToken={token}
        sessionUser={currentUser}
        initialProductParam={route.productParam || null}
        onProductUrlChange={(prod) => {
          if (prod) {
            const slugBase = String(prod.title || 'product')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 48);
            const param = slugBase ? `${slugBase}-${prod.id}` : String(prod.id);
            navigateTo({ type: 'CUSTOMER_MARKETPLACE', productParam: param });
          } else {
            navigateTo({ type: 'CUSTOMER_MARKETPLACE', productParam: null });
          }
        }}
        onAuthSuccess={({ token: newToken, user: newUser }) => {
          setRoleToken('customer', newToken);
          setToken(newToken);
          setCurrentUser(newUser);
          setAuthChecked(true);
        }}
        onLogout={() => handleLogout('customer')}
        onNavigateWorkspace={(target) => navigateTo({ type: target })}
      />
    );
  }

  // ============================================================================
  // VIEW 1: INDEPENDENT PUBLIC STOREFRONT (/s/:slug or /store/:slug)
  // ============================================================================
  if (route.type === 'STOREFRONT') {
    return (
      <PublicStorefrontView
        slug={route.slug}
        lang={lang}
        onToggleLang={handleToggleLang}
        onExitToPlatform={() => {
          if (activeUserRole === 'seller') {
            navigateTo({ type: 'SELLER_DASHBOARD' });
          } else if (activeUserRole === 'reseller') {
            navigateTo({ type: 'RESELLER_DASHBOARD' });
          } else {
            navigateTo({ type: 'CUSTOMER_MARKETPLACE' });
          }
        }}
        onOpenCheckout={(params) => navigateTo({ type: 'FULL_CHECKOUT', ...params })}
      />
    );
  }

  // ============================================================================
  // VIEW 1B: DEDICATED FULL-PAGE CHECKOUT (/checkout / /checkout/:storeSlug)
  // Dedicated new checkout page (no popup / no modal)
  // ============================================================================
  if (route.type === 'FULL_CHECKOUT') {
    return (
      <FullCheckoutView
        storeSlug={route.storeSlug}
        lang={lang}
        initialProductId={route.productId}
        initialVariant={route.variant}
        initialQuantity={route.quantity}
        onNavigateBack={() => navigateTo({ type: 'STOREFRONT', slug: route.storeSlug })}
      />
    );
  }

  // ============================================================================
  // VIEW 1C: HIDDEN SELLER ENTRY PORTAL (/seller-entry)
  // ============================================================================
  if (route.type === 'SELLER_ENTRY') {
    return (
      <SellerEntryPage
        currentUser={currentUser}
        token={token}
        initialTab={route.tab === 'login' ? 'EXISTING_LOGIN' : undefined}
        onAuthenticated={(newToken, newUser) => {
          setRoleToken('seller', newToken);
          setToken(newToken);
          setCurrentUser(newUser);
          setAuthChecked(true);
        }}
        onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
        onOpenSellerDashboard={() => navigateTo({ type: 'SELLER_DASHBOARD' })}
      />
    );
  }

  // ============================================================================
  // VIEW 1D: RESELLER ENTRY LANDING (/partner)
  // ============================================================================
  if (route.type === 'PARTNER_RESELLER_ENTRY') {
    return (
      <PartnerResellerEntryPage
        currentUser={currentUser}
        token={token}
        initialTab={route.tab === 'login' ? 'EXISTING_LOGIN' : undefined}
        onAuthenticated={(newToken, newUser) => {
          setRoleToken('reseller', newToken);
          setToken(newToken);
          setCurrentUser(newUser);
          setAuthChecked(true);
        }}
        onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
        onOpenResellerDashboard={() => navigateTo({ type: 'RESELLER_DASHBOARD' })}
      />
    );
  }

  if (route.type === 'BLOCKED_ROUTE') {
    return <AccessDeniedPage onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)} />;
  }

  if (route.type === 'NOT_FOUND') {
    return <NotFoundPage onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)} />;
  }

  // ============================================================================
  // VIEW 2A: SELLER DASHBOARD (/seller) — Strictly 'seller' role only
  // ============================================================================
  if (route.type === 'SELLER_DASHBOARD') {
    if (!currentUser || !token || activeUserRole !== 'seller') {
      const otherActiveRoles =
        activeUserRole && activeUserRole !== 'seller'
          ? [activeUserRole]
          : getOtherActiveSessionRoles('seller');
      return (
        <AccessDeniedPage
          targetGate="seller"
          otherActiveRoles={otherActiveRoles}
          onGoToGateLogin={() => navigateTo({ type: 'SELLER_ENTRY', tab: 'login' }, true)}
          onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)}
        />
      );
    }
    if (currentUser.accountStatus === 'PENDING' || currentUser.accountStatus === 'INFO_REQUESTED') {
      return (
        <div
          data-testid="seller-waiting-page"
          className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-xs p-8 space-y-5">
            <ZavoraLogo variant="compact" className="mx-auto" />
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900">
                আপনার সেলার আবেদন অনুমোদনের অপেক্ষায় আছে
              </h1>
              <p className="text-sm text-slate-600">
                অ্যাডমিন অনুমোদন দেওয়ার পরই আপনার স্টোর এবং সেলার ড্যাশবোর্ড চালু হবে।
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => handleLogout('seller')}
                data-testid="seller-waiting-logout-btn"
                className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>লগআউট</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                হোমে ফিরুন
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (currentUser.accountStatus === 'SUSPENDED') {
      return (
        <div
          data-testid="seller-suspended-page"
          className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl shadow-xs p-8 space-y-5">
            <ZavoraLogo variant="compact" className="mx-auto" />
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Ban className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900">
                আপনার স্টোর সাময়িকভাবে বন্ধ আছে। সাপোর্টে যোগাযোগ করুন।
              </h1>
              <p className="text-sm text-slate-600">
                বর্তমানে আপনার সেলার স্টোর ও ড্যাশবোর্ড অ্যাক্সেস স্থগিত রয়েছে।
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => handleLogout('seller')}
                data-testid="seller-suspended-logout-btn"
                className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>লগআউট</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (currentUser.accountStatus !== 'APPROVED') {
      return <AccessDeniedPage onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)} />;
    }
    return (
      <ErrorBoundary
        titleBn="সেলার ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে"
        descriptionBn="সেলার ড্যাশবোর্ড দেখানোর সময় একটি ত্রুটি ঘটেছে। আবার চেষ্টা করুন।"
        onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)}
      >
        <ResellerDashboardView
          token={token}
          lang={lang}
          portalMode="seller"
          apiBasePrefix="/api/seller"
          onToggleLang={handleToggleLang}
          onOpenStorefront={(slug) => navigateTo({ type: 'STOREFRONT', slug })}
          onOpenCustomerMarketplace={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
          onSwitchToken={(newToken, newUser) => {
            setRoleToken('seller', newToken);
            setToken(newToken);
            setCurrentUser(newUser);
          }}
          onLogout={() => handleLogout('seller')}
        />
      </ErrorBoundary>
    );
  }

  // ============================================================================
  // VIEW 2B: RESELLER DASHBOARD & PRIVATE MARKETPLACE (/reseller) — Strictly 'reseller' role only
  // ============================================================================
  if (route.type === 'RESELLER_DASHBOARD') {
    if (!currentUser || !token || activeUserRole !== 'reseller') {
      const otherActiveRoles =
        activeUserRole && activeUserRole !== 'reseller'
          ? [activeUserRole]
          : getOtherActiveSessionRoles('reseller');
      return (
        <AccessDeniedPage
          targetGate="reseller"
          otherActiveRoles={otherActiveRoles}
          onGoToGateLogin={() => navigateTo({ type: 'PARTNER_RESELLER_ENTRY', tab: 'login' }, true)}
          onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)}
        />
      );
    }
    if (currentUser.accountStatus === 'PENDING' || currentUser.accountStatus === 'INFO_REQUESTED') {
      return (
        <div
          data-testid="reseller-waiting-page"
          className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-xs p-8 space-y-5">
            <ZavoraLogo variant="compact" className="mx-auto" />
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900">
                আপনার রিসেলার আবেদন অনুমোদনের অপেক্ষায় আছে
              </h1>
              <p className="text-sm text-slate-600">
                অ্যাডমিন অনুমোদন দেওয়ার পরই আপনার স্টোর এবং রিসেলার ড্যাশবোর্ড চালু হবে।
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => handleLogout('reseller')}
                data-testid="reseller-waiting-logout-btn"
                className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>লগআউট</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                হোমে ফিরুন
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (currentUser.accountStatus === 'SUSPENDED') {
      return (
        <div
          data-testid="reseller-suspended-page"
          className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl shadow-xs p-8 space-y-5">
            <ZavoraLogo variant="compact" className="mx-auto" />
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Ban className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900">
                আপনার স্টোর সাময়িকভাবে বন্ধ আছে। সাপোর্টে যোগাযোগ করুন।
              </h1>
              <p className="text-sm text-slate-600">
                বর্তমানে আপনার রিসেলার স্টোর ও ড্যাশবোর্ড অ্যাক্সেস স্থগিত রয়েছে।
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => handleLogout('reseller')}
                data-testid="reseller-suspended-logout-btn"
                className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>লগআউট</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (currentUser.accountStatus !== 'APPROVED') {
      return <AccessDeniedPage onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)} />;
    }
    return (
      <ErrorBoundary
        titleBn="রিসেলার ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে"
        descriptionBn="রিসেলার ড্যাশবোর্ড দেখানোর সময় একটি ত্রুটি ঘটেছে। আবার চেষ্টা করুন।"
        onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)}
      >
        <ResellerDashboardView
          token={token}
          lang={lang}
          portalMode="reseller"
          apiBasePrefix="/api/reseller"
          onToggleLang={handleToggleLang}
          onOpenStorefront={(slug) => navigateTo({ type: 'STOREFRONT', slug })}
          onOpenCustomerMarketplace={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
          onSwitchToken={(newToken, newUser) => {
            setRoleToken('reseller', newToken);
            setToken(newToken);
            setCurrentUser(newUser);
          }}
          onLogout={() => handleLogout('reseller')}
        />
      </ErrorBoundary>
    );
  }

  // ============================================================================
  // VIEW 3A: DEDICATED ADMIN LOGIN (/admin/login)
  // ============================================================================
  if (route.type === 'ADMIN_LOGIN') {
    return (
      <AdminLoginPage
        onAdminAuthenticated={({ token: newToken, user: adminUser }) => {
          setRoleToken('admin', newToken);
          setToken(newToken);
          setCurrentUser(adminUser);
          setAuthChecked(true);
          navigateTo({ type: 'SUPER_ADMIN' }, true);
        }}
        onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)}
      />
    );
  }

  // ============================================================================
  // VIEW 3B: SUPER ADMIN CONSOLE (/admin) — Strictly 'admin' role only
  // ============================================================================
  if (route.type === 'SUPER_ADMIN') {
    if (!currentUser || !token) {
      return (
        <AdminLoginPage
          onAdminAuthenticated={({ token: newToken, user: adminUser }) => {
            setRoleToken('admin', newToken);
            setToken(newToken);
            setCurrentUser(adminUser);
            setAuthChecked(true);
            navigateTo({ type: 'SUPER_ADMIN' }, true);
          }}
          onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)}
        />
      );
    }
    if (activeUserRole !== 'admin') {
      return <AccessDeniedPage onGoHome={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' }, true)} />;
    }
    return (
      <SuperAdminConsoleView
        token={token}
        lang={lang}
        onToggleLang={handleToggleLang}
        onOpenStorefront={(slug) => navigateTo({ type: 'STOREFRONT', slug })}
        onSwitchToken={(newToken, newUser) => {
          setRoleToken('admin', newToken);
          setToken(newToken);
          setCurrentUser(newUser);
        }}
        onLogout={() => handleLogout('admin')}
      />
    );
  }

  // ============================================================================
  // VIEW 4: PLATFORM HOMEPAGE (/)
  // Clean platform landing with Login, Reseller Registration, Plan Comparison,
  // Public Store Discovery, and Architecture Docs. Never exposes private marketplace!
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Identity */}
          <div className="flex items-center gap-3">
            <ZavoraLogo
              variant="header"
              onClick={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
            />
          </div>

          {/* Zone 2: Primary Navigation (4 clean text links) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]">
            <a href="#public-stores" className="hover:text-[#061A40] transition-colors">
              {i18n.nav.stores}
            </a>
            <a href="#plans-comparison" className="hover:text-[#061A40] transition-colors">
              {i18n.nav.plans}
            </a>
            <a href="#dual-architecture" className="hover:text-[#061A40] transition-colors">
              {i18n.nav.architecture}
            </a>
            <a href="#platform-docs" className="hover:text-[#061A40] transition-colors">
              {i18n.nav.support}
            </a>
          </nav>

          {/* Zone 3: Language Switcher & Auth / Workspace Actions */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleToggleLang}
              data-testid="lang-toggle-btn"
              className="h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A] flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Switch Language / ভাষা পরিবর্তন করুন"
            >
              <Globe className="w-3.5 h-3.5 text-[#4F46E5]" />
              <span>{lang === 'bn' ? 'বাংলা / EN' : 'EN / বাংলা'}</span>
            </button>

            {currentUser && token ? (
              <div className="flex items-center gap-2">
                <span
                  data-testid="platform-header-user-badge"
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                >
                  <span className="max-w-[120px] truncate">{currentUser.fullName}</span>
                  <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 text-[10px] font-bold">
                    {getRoleBadgeBn(currentUser.role)}
                  </span>
                </span>
                {activeUserRole === 'admin' && (
                  <button
                    onClick={() => navigateTo({ type: 'SUPER_ADMIN' })}
                    data-testid="header-admin-portal-btn"
                    className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <ShieldAlert className="w-4 h-4 text-slate-950" />
                    <span>অ্যাডমিন প্যানেল</span>
                  </button>
                )}
                {activeUserRole === 'seller' && (
                  <button
                    onClick={() => navigateTo({ type: 'SELLER_DASHBOARD' })}
                    className="h-9 px-3.5 rounded-lg bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>সেলার ড্যাশবোর্ড</span>
                  </button>
                )}
                {activeUserRole === 'reseller' && (
                  <button
                    onClick={() => navigateTo({ type: 'RESELLER_DASHBOARD' })}
                    className="h-9 px-3.5 rounded-lg bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>রিসেলার ড্যাশবোর্ড</span>
                  </button>
                )}
                <button
                  onClick={() => handleLogout()}
                  className="h-9 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer"
                >
                  লগআউট
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setAuthMode('LOGIN');
                    setAuthError(null);
                    setAuthModalOpen(true);
                  }}
                  data-testid="open-login-modal-btn"
                  className="h-9 px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#475569]" />
                  <span>{i18n.nav.login}</span>
                </button>
                <button
                  onClick={() => {
                    setAuthMode('REGISTER');
                    setAuthError(null);
                    setAuthModalOpen(true);
                  }}
                  data-testid="open-register-modal-btn"
                  className="h-9 px-4 rounded-lg bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{i18n.nav.register}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Asymmetric Editorial Split */}
      <section className="relative bg-white border-b border-[#E2E8F0] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left 7 Columns: Value Proposition & Primary Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              <Layers className="w-4 h-4" />
              <span>{i18n.hero.kicker}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0F172A] tracking-tight leading-[1.18]">
              {i18n.hero.title}
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-[62ch]">
              {i18n.hero.subtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  if (currentUser && token && (activeUserRole === 'seller' || activeUserRole === 'reseller')) {
                    navigateTo({ type: activeUserRole === 'seller' ? 'SELLER_DASHBOARD' : 'RESELLER_DASHBOARD' });
                  } else {
                    setAuthMode('REGISTER');
                    setAuthError(null);
                    setAuthModalOpen(true);
                  }
                }}
                className="h-11 px-6 rounded-lg bg-[#1E1B4B] hover:bg-[#312E81] text-white text-sm font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Store className="w-4 h-4" />
                <span>{i18n.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigateTo({ type: 'STOREFRONT', slug: 'dhaka-style-studio' })}
                data-testid="hero-demo-store-btn"
                className="h-11 px-5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-4 h-4 text-[#4F46E5]" />
                <span>{i18n.hero.exploreStoreCta}</span>
              </button>

              <a
                href="#plans-comparison"
                className="h-11 px-4 rounded-lg text-sm font-semibold text-[#475569] hover:text-[#0F172A] flex items-center"
              >
                {i18n.hero.secondaryCta}
              </a>
            </div>

            {/* Key Architectural Guarantees */}
            <div className="pt-6 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#475569]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#0F172A] block">
                    {lang === 'bn' ? 'স্বতন্ত্র ব্র্যান্ডেড স্টোর ইউআরএল' : 'Independent Store URLs'}
                  </strong>
                  <span>
                    {lang === 'bn'
                      ? 'প্রতিটি স্টোরের নিজস্ব ক্যাটালগ, কার্ট ও চেকআউট'
                      : 'Isolated catalog, cart, and customer checkout'}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#0F172A] block">
                    {lang === 'bn' ? 'নিজস্ব ও মার্কেটপ্লেস পণ্য' : 'Own + Sourced Catalog'}
                  </strong>
                  <span>
                    {lang === 'bn'
                      ? 'নিজের পণ্য কখনো অন্য রিসেলারের কাছে উন্মুক্ত হয় না'
                      : 'Reseller-owned items stay strictly private to your store'}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#0F172A] block">
                    {lang === 'bn' ? 'পারমিশন-ভিত্তিক রিসেলিং' : 'Permission-Gated Sourcing'}
                  </strong>
                  <span>
                    {lang === 'bn'
                      ? 'KenaX BD ও ভেরিফাইড ব্র্যান্ডের অনুমোদন নিয়ে বিক্রি'
                      : 'Approve-first workflow for KenaX BD & partner brands'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Interactive Dual-Commerce Architecture Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] block">
                    {lang === 'bn' ? 'লাইভ স্টোরফ্রন্ট প্রিভিউ' : 'LIVE STOREFRONT ARCHITECTURE'}
                  </span>
                  <h3 className="text-sm font-bold text-[#0F172A] mt-0.5">
                    Dhaka Style Studio · <span className="font-mono text-xs text-[#4F46E5]">/store/dhaka-style-studio</span>
                  </h3>
                </div>
                <button
                  onClick={() => navigateTo({ type: 'STOREFRONT', slug: 'dhaka-style-studio' })}
                  className="text-xs font-semibold text-[#4F46E5] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>{lang === 'bn' ? 'স্টোর খুলুন' : 'Open Store'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="relative rounded-lg overflow-hidden border border-[#E2E8F0] h-44 bg-[#1E1B4B]">
                <ProductVisual
                  src={STUDIO_VISUALS.jamdaniSaree}
                  alt="Dhaka Style Atelier"
                  category="Jamdani & Saree"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex flex-col justify-end p-4 text-white">
                  <span className="text-[11px] font-medium text-indigo-200">
                    {lang === 'bn' ? 'রিসেলারের নিজস্ব ব্র্যান্ডেড স্টোর' : 'Reseller Independent Branded Store'}
                  </span>
                  <p className="text-base font-bold leading-snug">
                    {lang === 'bn'
                      ? 'ঢাকা স্টাইল অ্যাটেলিয়ার — জামদানি ও চামড়াজাত পণ্য'
                      : 'Dhaka Style Atelier — Artisanal Jamdani & Leather'}
                  </p>
                </div>
              </div>

              {/* Dual Source Indicator inside the Reseller's Store */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-white p-3.5 border border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] mb-1">
                    <span>{lang === 'bn' ? 'টাইপ A: নিজস্ব পণ্য' : 'Type A: Own Products'}</span>
                    <Store className="w-3.5 h-3.5 text-[#059669]" />
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    {lang === 'bn'
                      ? 'রিসেলারের নিজস্ব তৈরি পণ্য ও প্রাইভেট ক্রয়মূল্য কেবল এই স্টোরেই সীমাবদ্ধ।'
                      : 'Created by reseller; private cost & inventory isolated to this store.'}
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3.5 border border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] mb-1">
                    <span>{lang === 'bn' ? 'টাইপ B: অনুমোদিত ব্র্যান্ড' : 'Type B: Partner Brands'}</span>
                    <Lock className="w-3.5 h-3.5 text-[#4F46E5]" />
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    {lang === 'bn'
                      ? 'KenaX BD থেকে পারমিশন নিয়ে স্টোরে যুক্ত করা ভেরিফাইড পণ্য।'
                      : 'Imported from KenaX BD after explicit reselling permission approval.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Dual-Commerce Business Model Explanation */}
      <section id="dual-architecture" className="py-14 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] block">
              {lang === 'bn' ? 'কোর বিজনেস আর্কিটেকচার' : 'CORE BUSINESS ARCHITECTURE'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 tracking-tight">
              {i18n.concepts.sectionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Type A Card */}
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#059669] flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">{i18n.concepts.typeATitle}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{i18n.concepts.typeADesc}</p>
              </div>
              <div className="pt-4 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B] font-mono">
                <span>ownership_type = 'RESELLER_OWNED'</span>
                <span className="text-[#059669] font-semibold">
                  {lang === 'bn' ? 'মার্কেটপ্লেসে অটো-পাবলিশ নিষিদ্ধ' : 'Never Auto-Leaked'}
                </span>
              </div>
            </div>

            {/* Type B Card */}
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-6 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">{i18n.concepts.typeBTitle}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{i18n.concepts.typeBDesc}</p>
              </div>
              <div className="pt-4 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B] font-mono">
                <span>ownership_type = 'MARKETPLACE_IMPORTED'</span>
                <span className="text-[#4F46E5] font-semibold">
                  {lang === 'bn' ? 'পারমিশন যাচাই বাধ্যতামূলক' : 'Permission Gated'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Public Storefront Discovery (Strictly Independent Storefronts Only) */}
      <section id="public-stores" className="py-14 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] block">
                {lang === 'bn' ? 'স্বতন্ত্র রিসেলার স্টোর ডিরেক্টরি' : 'INDEPENDENT RESELLER STOREFRONTS'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 tracking-tight">
                {lang === 'bn'
                  ? 'অনুমোদিত রিসেলারদের স্বাধীন ব্র্যান্ডেড স্টোরসমূহ'
                  : 'Explore Live Independent Branded Storefronts'}
              </h2>
              <p className="text-sm text-[#64748B] mt-1">
                {lang === 'bn'
                  ? 'যেকোনো স্টোরের নামে ক্লিক করলে শুধুমাত্র সেই রিসেলারের নিজস্ব স্টোরফ্রন্ট ও ক্যাটালগ ওপেন হবে।'
                  : 'Clicking any store below opens that reseller’s dedicated storefront, custom branding, and isolated shopping bag.'}
              </p>
            </div>
          </div>

          {loadingHome ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-60 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] animate-pulse p-6"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {publicStores.map((st) => {
                const categories: string[] = (() => {
                  try {
                    return JSON.parse(st.categoriesJson || '[]');
                  } catch {
                    return [];
                  }
                })();
                return (
                  <div
                    key={st.id}
                    onClick={() => navigateTo({ type: 'STOREFRONT', slug: st.slug })}
                    data-testid={`store-card-${st.slug}`}
                    className="group rounded-xl border border-[#E2E8F0] hover:border-[#4F46E5] bg-white p-6 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-5 h-full"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className="w-12 h-12 rounded-xl text-white flex items-center justify-center font-bold text-lg shadow-xs shrink-0"
                            style={{ backgroundColor: st.primaryColor || '#1E1B4B' }}
                          >
                            {st.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors truncate">
                              {lang === 'bn' ? st.nameBn || st.name : st.name}
                            </h3>
                            <p className="text-xs font-mono text-[#64748B] truncate">
                              /store/{st.slug}
                              {st.customDomain && st.domainVerified ? ` · ${st.customDomain}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#4F46E5] flex items-center gap-1 shrink-0">
                          <span className="hidden sm:inline">{lang === 'bn' ? 'ভিজিট' : 'Visit'}</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>

                      <p className="text-sm text-[#475569] line-clamp-2">
                        {lang === 'bn' ? st.taglineBn || st.tagline : st.tagline}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {categories.slice(0, 2).map((cat) => (
                          <span
                            key={cat}
                            className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155] font-medium text-[11px]"
                          >
                            {cat}
                          </span>
                        ))}
                      </div>
                      <span className="font-mono text-[11px]">
                        {lang === 'bn' ? 'ডেলিভারি:' : 'Dhaka:'}{' '}
                        {formatBdt(st.deliveryInsideDhakaBdt, lang)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 4: Plans & Subscription Comparison */}
      <section id="plans-comparison" className="py-14 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] block">
              {lang === 'bn' ? 'সাবস্ক্রিপশন ও ফিচার কন্ট্রোল' : 'PLANS & ENTITLEMENT HIERARCHY'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 tracking-tight">
              {lang === 'bn'
                ? 'আপনার ব্যবসার পরিধি অনুযায়ী রিসেলার প্ল্যান বেছে নিন'
                : 'Transparent Reseller Plans & Feature Entitlements'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {publicPlans.map((plan) => {
              const isPro = plan.id === 'plan_pro';
              return (
                <div
                  key={plan.id}
                  className={`rounded-xl bg-white p-6 flex flex-col justify-between border ${
                    isPro
                      ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/15 shadow-sm'
                      : 'border-[#E2E8F0] shadow-2xs'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#0F172A]">
                        {lang === 'bn' ? plan.nameBn : plan.nameEn}
                      </h3>
                      {isPro && (
                        <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-[#4F46E5]">
                          {lang === 'bn' ? 'জনপ্রিয়' : 'Popular'}
                        </span>
                      )}
                    </div>

                    <div className="pt-1">
                      <span className="text-3xl font-bold font-mono tabular-nums text-[#0F172A]">
                        {formatBdt(plan.monthlyPriceBdt, lang)}
                      </span>
                      <span className="text-xs text-[#64748B] ml-1">
                        / {lang === 'bn' ? 'মাসিক' : 'month'}
                      </span>
                    </div>

                    <ul className="space-y-2.5 pt-3 border-t border-[#F1F5F9] text-xs text-[#334155]">
                      <li className="flex items-center justify-between">
                        <span>{lang === 'bn' ? 'নিজস্ব পণ্য সীমা:' : 'Own Products Limit:'}</span>
                        <strong className="font-mono">
                          {formatNumber(plan.maxOwnProducts, lang)}
                        </strong>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>
                          {lang === 'bn' ? 'মার্কেটপ্লেস ইমপোর্ট:' : 'Marketplace Imports:'}
                        </span>
                        <strong className="font-mono">
                          {formatNumber(plan.maxImportedProducts ?? 20, lang)}
                        </strong>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>{lang === 'bn' ? 'সর্বোচ্চ স্টোর সংখ্যা:' : 'Max Branded Stores:'}</span>
                        <strong className="font-mono">
                          {formatNumber(plan.maxStores ?? 1, lang)}
                        </strong>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>{lang === 'bn' ? 'প্ল্যাটফর্ম কমিশন:' : 'Platform Commission:'}</span>
                        <strong className="font-mono text-[#059669]">
                          {formatNumber(plan.commissionRatePercent, lang)}%
                        </strong>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>{lang === 'bn' ? 'প্রাইভেট মার্কেটপ্লেস:' : 'Private Marketplace:'}</span>
                        <strong className={plan.allowMarketplaceAccess ? 'text-[#059669]' : 'text-[#64748B]'}>
                          {plan.allowMarketplaceAccess
                            ? lang === 'bn'
                              ? 'অন্তর্ভুক্ত'
                              : 'Included'
                            : lang === 'bn'
                            ? 'অনুমোদিত নয়'
                            : 'Not Included'}
                        </strong>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>{lang === 'bn' ? 'কাস্টম ডোমেইন:' : 'Custom Domain:'}</span>
                        <strong className={plan.allowCustomDomain ? 'text-[#059669]' : 'text-[#64748B]'}>
                          {plan.allowCustomDomain
                            ? lang === 'bn'
                              ? 'সমর্থিত'
                              : 'Supported'
                            : '—'}
                        </strong>
                      </li>
                    </ul>
                  </div>

                  <button
                    onClick={() => {
                      setRegPlanId(plan.id);
                      setAuthMode('REGISTER');
                      setAuthError(null);
                      setAuthModalOpen(true);
                    }}
                    className={`mt-6 w-full h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isPro
                        ? 'bg-[#1E1B4B] hover:bg-[#312E81] text-white'
                        : 'border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A]'
                    }`}
                  >
                    {lang === 'bn' ? 'এই প্ল্যানে শুরু করুন' : 'Select Plan'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Documentation & Security Guarantees */}
      <section id="platform-docs" className="py-14 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-xl border border-[#E2E8F0] p-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <BookOpen className="w-4 h-4 text-[#4F46E5]" />
              <span>
                {lang === 'bn'
                  ? '১. সম্পূর্ণ স্টোরফ্রন্ট আইসোলেশন'
                  : '1. Strict Storefront Isolation'}
              </span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              {lang === 'bn'
                ? 'ক্রেতারা যখন কোনো রিসেলারের স্টোর লিংকে প্রবেশ করেন, তারা শুধুমাত্র সেই রিসেলারের প্রকাশিত পণ্য এবং ব্র্যান্ডিং দেখতে পান। প্রাইভেট মার্কেটপ্লেস বা পাইকারি মূল্য কখনোই পাবলিক এপিআই-তে প্রকাশ পায় না।'
                : 'Public visitors browsing /store/:slug only see products published by that store owner. Private marketplace catalogs and wholesale transfer prices are stripped at the database query layer.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] p-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <KeyRound className="w-4 h-4 text-[#4F46E5]" />
              <span>
                {lang === 'bn'
                  ? '২. ৪-স্তরের ফিচার ও পারমিশন কন্ট্রোল'
                  : '2. 4-Level Feature & Permission Hierarchy'}
              </span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              {lang === 'bn'
                ? 'গ্লোবাল প্ল্যাটফর্ম টগল → সাবস্ক্রিপশন প্ল্যান → অ্যাকাউন্ট স্ট্যাটাস → ব্যক্তিগত ইউজার ওভাররাইড—প্রতিটি সংবেদনশীল অ্যাকশন সার্ভার-সাইডে যাচাই করা হয়।'
                : 'Every protected route evaluates Global Platform Status -> Plan Entitlement -> Role & Approval Status -> Per-User Override on the server before executing.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] p-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <Building2 className="w-4 h-4 text-[#4F46E5]" />
              <span>
                {lang === 'bn'
                  ? '৩. এক্সটার্নাল ব্র্যান্ড ও KenaX BD সিঙ্ক'
                  : '3. External Brand & KenaX BD Sync'}
              </span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              {lang === 'bn'
                ? 'সুপার অ্যাডমিন সিএসভি, এক্সএমএল/জেসন ফিড এবং অনুমোদিত এপিআই কানেক্টরের মাধ্যমে KenaX BD ও ভেরিফাইড ব্র্যান্ডের পণ্য প্রাইভেট মার্কেটপ্লেসে সিঙ্ক ও নিয়ন্ত্রণ করতে পারেন।'
                : 'Super Admins connect external product sources via CSV, JSON/XML feeds, or REST connectors with transparent sync logs and zero fake scraping claims.'}
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white text-slate-600 py-8 border-t border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <ZavoraLogo
              variant="compact"
              onClick={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
            />
            <span className="text-slate-500">· Multi-Vendor E-Commerce Marketplace &amp; Branded Reseller Hub</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigateTo({ type: 'CUSTOMER_MARKETPLACE' })}
              className="hover:text-[#061A40] font-medium transition-colors cursor-pointer"
            >
              Marketplace Home
            </button>
            <button
              onClick={() => navigateTo({ type: 'STOREFRONT', slug: 'dhaka-style-studio' })}
              className="hover:text-[#061A40] font-medium transition-colors cursor-pointer"
            >
              /store/dhaka-style-studio
            </button>
            <button
              onClick={() => navigateTo({ type: 'STOREFRONT', slug: 'nusrat-tech-haven' })}
              className="hover:text-[#061A40] font-medium transition-colors cursor-pointer"
            >
              /store/nusrat-tech-haven
            </button>
          </div>
        </div>
      </footer>

      {/* Authentication, Registration & Password Reset Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl max-w-md w-full overflow-hidden my-8 p-6 sm:p-7 space-y-5">
            <button
              onClick={() => {
                setAuthModalOpen(false);
                setAuthError(null);
                setAuthSuccessMessage(null);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Centered Official ZAVORA Express Logo Above Heading */}
            <div className="flex flex-col items-center text-center pt-1 space-y-2">
              <ZavoraLogo variant="auth" />
              <div className="space-y-1 pt-1">
                <h3 className="font-extrabold text-base sm:text-lg text-[#061A40] tracking-tight">
                  {authMode === 'LOGIN'
                    ? lang === 'bn'
                      ? 'সাইন ইন করুন (Sign In)'
                      : 'Sign In to ZAVORA Express'
                    : authMode === 'REGISTER'
                    ? lang === 'bn'
                      ? 'নতুন রিসেলার ও স্টোর সাইন আপ'
                      : 'Sign Up — Create Seller Account'
                    : lang === 'bn'
                    ? 'পাসওয়ার্ড রিসেট (Forgot Password)'
                    : 'Forgot Your Password?'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {authMode === 'LOGIN'
                    ? lang === 'bn'
                      ? 'আপনার ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন'
                      : 'Enter your email and password to sign in'
                    : authMode === 'REGISTER'
                    ? lang === 'bn'
                      ? 'আপনার ব্র্যান্ডেড স্টোর খুলতে নিচের ফর্মটি পূরণ করুন'
                      : 'Complete the form below to register your account'
                    : lang === 'bn'
                    ? 'ইমেইলে পাঠানো ৬-ডিজিট ভেরিফিকেশন কোড দিয়ে পাসওয়ার্ড রিসেট করুন'
                    : 'Verify your email with a 6-digit code to reset your password'}
                </p>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {authError}
              </div>
            )}

            {authSuccessMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
                {authSuccessMessage}
              </div>
            )}

            {authMode === 'LOGIN' && (
              <div className="space-y-4">
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      {lang === 'bn' ? 'ইমেইল বা মোবাইল নাম্বার' : 'Email or Mobile Number'}
                    </label>
                    <input
                      type="text"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="reseller@kenaxhub.bd / 017XXXXXXXX"
                      className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#061A40]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#334155]">
                        {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (loginEmail.trim()) setResetEmail(loginEmail.trim());
                          setResetStep('EMAIL');
                          setResetOtpCode('');
                          setResetDemoCode(null);
                          setResetNewPassword('');
                          setResetConfirmPassword('');
                          setAuthError(null);
                          setAuthSuccessMessage(null);
                          setAuthMode('RESET');
                        }}
                        className="text-[11px] font-semibold text-[#EA580C] hover:text-orange-700 hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'Forgot password?' : 'Forgot password?'}
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#061A40]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {authSubmitting
                      ? lang === 'bn'
                        ? 'যাচাই করা হচ্ছে...'
                        : 'Authenticating...'
                      : lang === 'bn'
                      ? 'সাইন ইন (Sign In)'
                      : 'Sign In'}
                  </button>
                </form>

                {/* Google Sign-In via Firebase Auth */}
                <div className="pt-2 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={authSubmitting}
                    className="w-full h-9 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#334155] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
                    <span>
                      {lang === 'bn'
                        ? 'Google অ্যাকাউন্ট দিয়ে কন্টিনিউ করুন'
                        : 'Continue with Google Sign-In'}
                    </span>
                  </button>
                </div>

                {/* Don't have an account? Sign up */}
                <div className="pt-3 border-t border-[#E2E8F0] text-center text-xs text-[#475569]">
                  <span>Don't have an account? </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthSuccessMessage(null);
                      setAuthMode('REGISTER');
                    }}
                    className="font-extrabold text-[#EA580C] hover:text-orange-700 hover:underline cursor-pointer"
                  >
                    Sign up
                  </button>
                </div>
              </div>
            )}

            {authMode === 'REGISTER' && (
              <div className="space-y-4">
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Sabrina Rahman"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
                      </label>
                      <input
                        type="text"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="01711000000"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'ইমেইল ঠিকানা' : 'Email Address'}
                      </label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="owner@mystore.bd"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                      </label>
                      <input
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'আপনার ব্র্যান্ডেড স্টোরের নাম' : 'Branded Store Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={regStoreName}
                        onChange={(e) => {
                          setRegStoreName(e.target.value);
                          if (!regStoreSlug) {
                            setRegStoreSlug(
                              e.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, '-')
                                .replace(/^-|-$/g, '')
                            );
                          }
                        }}
                        placeholder="Bengal Heritage Boutique"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'স্টোর ইউআরএল স্লাগ (Slug)' : 'Unique Store URL Slug'}
                      </label>
                      <input
                        type="text"
                        required
                        value={regStoreSlug}
                        onChange={(e) => setRegStoreSlug(e.target.value)}
                        placeholder="bengal-heritage"
                        className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      {lang === 'bn' ? 'সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' : 'Select Initial Plan'}
                    </label>
                    <select
                      value={regPlanId}
                      onChange={(e) => setRegPlanId(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs bg-white"
                    >
                      <option value="plan_free">Free Tier (৳0/mo)</option>
                      <option value="plan_starter">Starter Storefront (৳990/mo)</option>
                      <option value="plan_pro">Pro Reseller & Marketplace (৳2,490/mo)</option>
                      <option value="plan_vip">VIP Enterprise Brand Partner (৳5,990/mo)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {authSubmitting
                      ? lang === 'bn'
                        ? 'স্টোর তৈরি হচ্ছে...'
                        : 'Creating Storefront...'
                      : lang === 'bn'
                      ? 'সাইন আপ সম্পন্ন করুন (Sign Up)'
                      : 'Sign Up & Create Storefront'}
                  </button>
                </form>

                {/* Already have an account? Sign in */}
                <div className="pt-3 border-t border-[#E2E8F0] text-center text-xs text-[#475569]">
                  <span>Already have an account? </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthSuccessMessage(null);
                      setAuthMode('LOGIN');
                    }}
                    className="font-extrabold text-[#061A40] hover:text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              </div>
            )}

            {authMode === 'RESET' && (
              <div className="space-y-4">
                {resetStep === 'EMAIL' && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthError(null);
                      setAuthSuccessMessage(null);
                      setAuthSubmitting(true);
                      try {
                        const res = await fetch('/api/auth/send-reset-code', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ email: resetEmail.trim() }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setAuthError(data.error || 'Failed to send verification code.');
                        } else {
                          setResetDemoCode(null);
                          setResetStep('VERIFY_CODE');
                          setAuthSuccessMessage(data.message);
                        }
                      } catch {
                        setAuthError('Network error while sending code.');
                      } finally {
                        setAuthSubmitting(false);
                      }
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'রেজিস্টার্ড ইমেইল ঠিকানা *' : 'Registered Email Address *'}
                      </label>
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {authSubmitting ? 'Sending...' : 'Send Verification Code'}
                    </button>
                  </form>
                )}

                {resetStep === 'VERIFY_CODE' && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthError(null);
                      setAuthSuccessMessage(null);
                      setAuthSubmitting(true);
                      try {
                        const res = await fetch('/api/auth/verify-reset-code', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            email: resetEmail.trim(),
                            code: resetOtpCode.trim(),
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setAuthError(data.error || 'Invalid verification code.');
                        } else {
                          setResetStep('NEW_PASSWORD');
                          setAuthSuccessMessage(data.message);
                        }
                      } catch {
                        setAuthError('Failed to verify code.');
                      } finally {
                        setAuthSubmitting(false);
                      }
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'ভেরিফিকেশন কোড দিন *' : 'Verification Code *'}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={resetOtpCode}
                        onChange={(e) => setResetOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="123456"
                        className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] font-mono text-center text-sm font-bold tracking-[0.3em]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting || resetOtpCode.length < 6}
                      className="w-full h-10 rounded-xl bg-[#061A40] hover:bg-slate-900 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {authSubmitting ? 'Verifying...' : 'Verify Code'}
                    </button>
                  </form>
                )}

                {resetStep === 'NEW_PASSWORD' && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (resetConfirmPassword && resetNewPassword !== resetConfirmPassword) {
                        setAuthError('Passwords do not match.');
                        return;
                      }
                      setAuthError(null);
                      setAuthSubmitting(true);
                      try {
                        const res = await fetch('/api/auth/reset-password', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            email: resetEmail.trim(),
                            code: resetOtpCode.trim(),
                            newPassword: resetNewPassword,
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setAuthError(data.error || 'Failed to reset password.');
                        } else {
                          setAuthSuccessMessage(data.message);
                          setLoginEmail(resetEmail.trim());
                          setLoginPassword('');
                          setAuthMode('LOGIN');
                        }
                      } catch {
                        setAuthError('Failed to reset password.');
                      } finally {
                        setAuthSubmitting(false);
                      }
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'নতুন পাসওয়ার্ড *' : 'New Password *'}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#334155] mb-1">
                        {lang === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন *' : 'Confirm New Password *'}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {authSubmitting ? 'Resetting...' : 'Reset Password'}
                    </button>
                  </form>
                )}

                <div className="pt-3 border-t border-[#E2E8F0] text-center text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthSuccessMessage(null);
                      setAuthMode('LOGIN');
                    }}
                    className="font-bold text-[#061A40] hover:text-[#EA580C] hover:underline cursor-pointer"
                  >
                    ← Back to Sign in
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
