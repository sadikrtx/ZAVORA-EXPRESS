import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  Save,
  Clock,
  Percent,
  Truck,
  ShieldCheck,
  MessageSquare,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Phone,
  Banknote,
  DollarSign,
  ArrowLeft,
  ListChecks,
  Lock,
} from 'lucide-react';
import {
  loadTrackOrderAdminPolicyLocal,
  loadResellerTrackOrderSettingsLocal,
  saveResellerTrackOrderSettingsLocal,
  resolveEffectiveTrackOrderPermissions,
  sanitizeTrackOrderAdminPolicy,
  sanitizeResellerTrackOrderSettings,
  TrackOrderAdminPermissionPolicy,
  ResellerTrackOrderStoreSettings,
} from '../utils/trackOrderPermissions';

export interface OrderProtectionSettings {
  mobileVerification: boolean;
  locationFields: boolean;
  vpnProtection: boolean;
  orderConfirmationSms: boolean;
  duplicateOrderBlock: boolean;
  duplicateOrderBlockTimeMinutes: number;
  courierProtection: boolean;
  courierSuccessRatio: number;
}

export const DEFAULT_ORDER_PROTECTION_SETTINGS: OrderProtectionSettings = {
  mobileVerification: false,
  locationFields: true,
  vpnProtection: false,
  orderConfirmationSms: true,
  duplicateOrderBlock: true,
  duplicateOrderBlockTimeMinutes: 15,
  courierProtection: true,
  courierSuccessRatio: 70,
};

interface ResellerOrderSettingsViewProps {
  lang: 'en' | 'bn';
  store: any;
  token?: string;
  apiBasePrefix?: string;
  onSave: (payload: any) => Promise<boolean | void>;
  onBackToOrders?: () => void;
}

export const ResellerOrderSettingsView: React.FC<ResellerOrderSettingsViewProps> = ({
  lang,
  store,
  token,
  apiBasePrefix = '/api/reseller',
  onSave,
  onBackToOrders,
}) => {
  // Extract initial protection settings from store.landingPageConfigJson or store
  const getInitialProtection = (): OrderProtectionSettings => {
    let protection = DEFAULT_ORDER_PROTECTION_SETTINGS;
    try {
      if (store?.orderProtectionSettings) {
        protection = { ...DEFAULT_ORDER_PROTECTION_SETTINGS, ...store.orderProtectionSettings };
      } else if (store?.landingPageConfigJson) {
        const parsed = JSON.parse(store.landingPageConfigJson);
        if (parsed.orderProtectionSettings) {
          protection = { ...DEFAULT_ORDER_PROTECTION_SETTINGS, ...parsed.orderProtectionSettings };
        }
      }
    } catch (e) {}
    return protection;
  };

  const [protection, setProtection] = useState<OrderProtectionSettings>(getInitialProtection);
  const [deliveryInsideDhaka, setDeliveryInsideDhaka] = useState<number>(
    store?.deliveryInsideDhakaBdt ?? 70
  );
  const [deliveryOutsideDhaka, setDeliveryOutsideDhaka] = useState<number>(
    store?.deliveryOutsideDhakaBdt ?? 130
  );
  const [freeDeliveryMin, setFreeDeliveryMin] = useState<number>(
    store?.freeDeliveryMinBdt ?? 2500
  );
  const [minOrderValue, setMinOrderValue] = useState<number>(
    store?.minOrderValueBdt ?? 0
  );
  const [advanceRequired, setAdvanceRequired] = useState<boolean>(
    Boolean(store?.advancePaymentRequired)
  );
  const [advanceAmount, setAdvanceAmount] = useState<number>(
    store?.advanceAmountBdt ?? 130
  );
  const [advanceBkash, setAdvanceBkash] = useState<string>(
    store?.advanceBkashNumber || store?.bkashMerchant || '01712889900'
  );
  const [advanceNagad, setAdvanceNagad] = useState<string>(
    store?.advanceNagadNumber || store?.nagadMerchant || '01812889900'
  );
  const [autoSms, setAutoSms] = useState<boolean>(
    store?.autoConfirmSms ?? true
  );
  const [orderNotes, setOrderNotes] = useState<string>(
    store?.orderSettingsNotes ||
      'প্রিয় {customer_name}, আপনার অর্ডার #{order_number} সফলভাবে কনফার্ম করা হয়েছে। মোট মূল্য: ৳{total_amount}। পণ্য গ্রহণে ধন্যবাদ!'
  );

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Track Your Order — Cancel & Return Request Checkbox State
  const [trackOrderAdminPolicy, setTrackOrderAdminPolicy] =
    useState<TrackOrderAdminPermissionPolicy>(() => loadTrackOrderAdminPolicyLocal());
  const [resellerTrackSettings, setResellerTrackSettings] =
    useState<ResellerTrackOrderStoreSettings>(() => loadResellerTrackOrderSettingsLocal());

  useEffect(() => {
    const syncPerms = async () => {
      setTrackOrderAdminPolicy(loadTrackOrderAdminPolicyLocal());
      setResellerTrackSettings(loadResellerTrackOrderSettingsLocal());
      try {
        const res = await fetch('/api/public/track-order-permissions');
        if (res.ok) {
          const data = await res.json();
          if (data.adminPolicy) {
            setTrackOrderAdminPolicy(sanitizeTrackOrderAdminPolicy(data.adminPolicy));
          }
          if (data.resellerSettingsMap && store?.ownerUid) {
            const targetUid = store.ownerUid;
            const found =
              data.resellerSettingsMap[targetUid] || data.resellerSettingsMap['DEFAULT'];
            if (found) {
              setResellerTrackSettings(sanitizeResellerTrackOrderSettings(found));
            }
          }
        }
      } catch {
        // ignore
      }
    };
    syncPerms();
  }, [store?.ownerUid]);

  const handleToggleResellerTrackSetting = async (
    field: keyof ResellerTrackOrderStoreSettings,
    checked: boolean
  ) => {
    const next: ResellerTrackOrderStoreSettings = {
      ...resellerTrackSettings,
      [field]: checked,
    };
    setResellerTrackSettings(next);
    saveResellerTrackOrderSettingsLocal(next);
    try {
      const tok = token || localStorage.getItem('kenax_session_token') || '';
      await fetch(`${apiBasePrefix}/track-order-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        },
        body: JSON.stringify({
          resellerUid: store?.ownerUid || '',
          settings: next,
        }),
      });
    } catch {
      // localStorage already updated
    }
  };

  useEffect(() => {
    if (store) {
      setProtection(getInitialProtection());
      if (store.deliveryInsideDhakaBdt !== undefined) {
        setDeliveryInsideDhaka(store.deliveryInsideDhakaBdt);
      }
      if (store.deliveryOutsideDhakaBdt !== undefined) {
        setDeliveryOutsideDhaka(store.deliveryOutsideDhakaBdt);
      }
      if (store.freeDeliveryMinBdt !== undefined) {
        setFreeDeliveryMin(store.freeDeliveryMinBdt);
      }
      if (store.minOrderValueBdt !== undefined) {
        setMinOrderValue(store.minOrderValueBdt);
      }
      if (store.advancePaymentRequired !== undefined) {
        setAdvanceRequired(Boolean(store.advancePaymentRequired));
      }
      if (store.advanceAmountBdt !== undefined) {
        setAdvanceAmount(store.advanceAmountBdt);
      }
      if (store.advanceBkashNumber || store.bkashMerchant) {
        setAdvanceBkash(store.advanceBkashNumber || store.bkashMerchant);
      }
      if (store.advanceNagadNumber || store.nagadMerchant) {
        setAdvanceNagad(store.advanceNagadNumber || store.nagadMerchant);
      }
      if (store.autoConfirmSms !== undefined) {
        setAutoSms(Boolean(store.autoConfirmSms));
      }
      if (store.orderSettingsNotes) {
        setOrderNotes(store.orderSettingsNotes);
      }
    }
  }, [store]);

  const handleResetDefault = () => {
    setProtection(DEFAULT_ORDER_PROTECTION_SETTINGS);
    setDeliveryInsideDhaka(70);
    setDeliveryOutsideDhaka(130);
    setFreeDeliveryMin(2500);
    setMinOrderValue(0);
    setAdvanceRequired(false);
    setAdvanceAmount(130);
    setAutoSms(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    try {
      await onSave({
        orderProtectionSettings: protection,
        deliveryInsideDhakaBdt: deliveryInsideDhaka,
        deliveryOutsideDhakaBdt: deliveryOutsideDhaka,
        freeDeliveryMinBdt: freeDeliveryMin,
        minOrderValueBdt: minOrderValue,
        advancePaymentRequired: advanceRequired,
        advanceAmountBdt: advanceAmount,
        advanceBkashNumber: advanceBkash,
        advanceNagadNumber: advanceNagad,
        autoConfirmSms: autoSms,
        orderSettingsNotes: orderNotes,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* ====================================================================
          HEADER: ORDER SETTINGS & PROTECTION (EXACT MATCH TO REFERENCE SCREENSHOT)
      ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-[#990000] flex items-center justify-center shrink-0 border border-red-100">
            <SlidersHorizontal className="w-5 h-5 text-[#990000]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Order Settings & Protection</span>
              <span className="hidden md:inline-block text-xs font-normal text-slate-400">
                ({lang === 'bn' ? 'অর্ডার সেটিংস ও সুরক্ষা' : 'Store Checkout Controls'})
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'bn'
                ? 'আপনার স্টোরের চেকআউট সুরক্ষা, ওটিপি, ভিপিএন, ডুপ্লিকেট রোধ ও ডেলিভারি রুলস'
                : 'Configure checkout anti-fraud protection, courier safety, and shipping rules'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end sm:self-center">
          {onBackToOrders && (
            <button
              type="button"
              onClick={onBackToOrders}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'অর্ডারে ফিরুন' : 'Orders'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center gap-1.5 transition shadow-2xs"
            title="Reset to default settings"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={handleFormSubmit}
            disabled={saving}
            data-testid="save-order-settings-main-btn"
            className="flex-1 sm:flex-initial px-4 sm:px-5 py-2 rounded-xl bg-[#990000] hover:bg-[#800000] text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 transition shadow-xs disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? (lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {lang === 'bn'
              ? 'অর্ডার সেটিংস ও প্রোটেকশন কনফিগারেশন সফলভাবে সংরক্ষিত হয়েছে!'
              : 'Order settings and protection rules have been saved successfully!'}
          </span>
        </div>
      )}

      {/* ====================================================================
          SECTION 1: ORDER PROTECTION TOGGLES (100% MATCH TO SCREENSHOT)
      ==================================================================== */}
      <div className="space-y-3">
        {/* 1. Mobile number verification */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center justify-between gap-4 transition hover:border-slate-300">
          <div className="space-y-0.5">
            <h3 className="font-bold text-[#990000] text-sm sm:text-base tracking-tight">
              Mobile number verification
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'অর্ডার প্লেস করার সময় কাস্টমারের মোবাইলে ওটিপি (OTP) কোড যাচাই নিশ্চিত করুন'
                : 'Verify customer mobile number via SMS OTP code before placing the order'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={protection.mobileVerification}
            onClick={() =>
              setProtection({ ...protection, mobileVerification: !protection.mobileVerification })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#990000] focus:ring-offset-2 ${
              protection.mobileVerification ? 'bg-[#990000]' : 'bg-slate-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                protection.mobileVerification ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 2. Location fields */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center justify-between gap-4 transition hover:border-slate-300">
          <div className="space-y-0.5">
            <h3 className="font-bold text-[#990000] text-sm sm:text-base tracking-tight">
              Location fields
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'চেকআউট ফর্মে বিভাগ, জেলা ও থানার সুনির্দিষ্ট ড্রপডাউন নির্বাচন প্রদর্শন করুন'
                : 'Display structured division, district, and thana fields during checkout'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={protection.locationFields}
            onClick={() =>
              setProtection({ ...protection, locationFields: !protection.locationFields })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#990000] focus:ring-offset-2 ${
              protection.locationFields ? 'bg-[#990000]' : 'bg-slate-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                protection.locationFields ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 3. VPN protection */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center justify-between gap-4 transition hover:border-slate-300">
          <div className="space-y-0.5">
            <h3 className="font-bold text-[#990000] text-sm sm:text-base tracking-tight">
              VPN protection
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'ভিপিএন (VPN), টর (Tor) অথবা বেনামী প্রক্সি আইপি থেকে ফেক অর্ডার প্রদান প্রতিরোধ করুন'
                : 'Block anonymous proxies, VPN tunnels, and high-risk IP addresses from ordering'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={protection.vpnProtection}
            onClick={() =>
              setProtection({ ...protection, vpnProtection: !protection.vpnProtection })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#990000] focus:ring-offset-2 ${
              protection.vpnProtection ? 'bg-[#990000]' : 'bg-slate-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                protection.vpnProtection ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 4. Order confirmation SMS */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center justify-between gap-4 transition hover:border-slate-300">
          <div className="space-y-0.5">
            <h3 className="font-bold text-[#990000] text-sm sm:text-base tracking-tight">
              Order confirmation SMS
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'অর্ডার সফলভাবে তৈরি হওয়া মাত্র কাস্টমারের মোবাইলে স্বয়ংক্রিয় এসএমএস কনফার্মেশন পাঠান'
                : 'Send instant automated confirmation SMS to customer right after checkout'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={protection.orderConfirmationSms}
            onClick={() =>
              setProtection({
                ...protection,
                orderConfirmationSms: !protection.orderConfirmationSms,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#990000] focus:ring-offset-2 ${
              protection.orderConfirmationSms ? 'bg-[#990000]' : 'bg-slate-200'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                protection.orderConfirmationSms ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 5. Duplicate order block (With expanded time input matching screenshot) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 transition hover:border-slate-300">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h3 className="font-bold text-[#990000] text-sm sm:text-base tracking-tight">
                Duplicate order block
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'একই কাস্টমার বা ফোন নম্বর থেকে অল্প সময়ের মধ্যে একাধিক ফেক/ভুল অর্ডার রোধ করুন'
                  : 'Prevent multiple duplicate orders submitted in rapid succession from the same phone/IP'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={protection.duplicateOrderBlock}
              onClick={() =>
                setProtection({
                  ...protection,
                  duplicateOrderBlock: !protection.duplicateOrderBlock,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#990000] focus:ring-offset-2 ${
                protection.duplicateOrderBlock ? 'bg-[#990000]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  protection.duplicateOrderBlock ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {protection.duplicateOrderBlock && (
            <div className="pt-2 border-t border-slate-100 max-w-sm">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Order block time (minutes) *
              </label>
              <div className="relative rounded-xl shadow-2xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Clock className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={protection.duplicateOrderBlockTimeMinutes}
                  onChange={(e) =>
                    setProtection({
                      ...protection,
                      duplicateOrderBlockTimeMinutes: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="block w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-900 font-medium focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {lang === 'bn'
                  ? `একই নম্বর থেকে অর্ডার করার পর পরবর্তী ${protection.duplicateOrderBlockTimeMinutes} মিনিট নতুন অর্ডার গ্রহণ হবে না`
                  : `Block repeat orders from same phone within ${protection.duplicateOrderBlockTimeMinutes} minutes`}
              </p>
            </div>
          )}
        </div>

        {/* 6. Courier protection (With expanded ratio input matching screenshot) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 transition hover:border-slate-300">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h3 className="font-bold text-[#990000] text-sm sm:text-base tracking-tight">
                Courier protection
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'পূর্ববর্তী ডেলিভারি সাকসেস রেশিও যাচাই করে সম্ভাব্য পার্সেল রিটার্ন ঝুঁকি কমান'
                  : 'Screen customer delivery track record across courier networks to minimize parcel returns'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={protection.courierProtection}
              onClick={() =>
                setProtection({
                  ...protection,
                  courierProtection: !protection.courierProtection,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#990000] focus:ring-offset-2 ${
                protection.courierProtection ? 'bg-[#990000]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  protection.courierProtection ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {protection.courierProtection && (
            <div className="pt-2 border-t border-slate-100 max-w-sm">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Success ratio
              </label>
              <div className="relative rounded-xl shadow-2xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <span className="text-slate-400 font-bold text-sm">%</span>
                </div>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={protection.courierSuccessRatio}
                  onChange={(e) =>
                    setProtection({
                      ...protection,
                      courierSuccessRatio: Math.max(1, Math.min(100, Number(e.target.value) || 70)),
                    })
                  }
                  className="block w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-900 font-medium focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 bg-white"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {lang === 'bn'
                  ? `কাস্টমারের কুরিয়ার ডেলিভারি সফলতার হার ${protection.courierSuccessRatio}% এর নিচে হলে অগ্রিম বুকিং ফি চাওয়া হবে`
                  : `Flag or require advance payment if customer courier delivery rate is under ${protection.courierSuccessRatio}%`}
              </p>
            </div>
          )}
        </div>

        {/* 7. Track Your Order — Cancel Request & Return Request Permissions (Checkboxes) */}
        {(() => {
          const effPerms = resolveEffectiveTrackOrderPermissions(
            trackOrderAdminPolicy,
            resellerTrackSettings,
            store?.ownerUid || 'reseller_demo_1',
            store?.planId || null
          );
          return (
            <div
              data-testid="reseller-order-settings-track-permissions-card"
              className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-2xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#990000]">
                    <ListChecks className="w-3.5 h-3.5" />
                    {lang === 'bn'
                      ? 'ট্র্যাক ইউর অর্ডার পেজ — কাস্টমার পারমিশন'
                      : 'Track Your Order Page — Customer Permissions'}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                    {lang === 'bn'
                      ? 'ক্যানসেল রিকোয়েস্ট এবং রিটার্ন রিকোয়েস্ট কন্ট্রোল (টিকমার্ক)'
                      : 'Cancel Request & Return Request Controls (Checkboxes)'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'কাস্টমাররা Track Your Order পেজে কখন Cancel Request এবং Return Request বাটন দেখতে পারবে তা টিকমার্ক দিয়ে চালু/বন্ধ করুন।'
                      : 'Use the checkboxes below to enable or disable Cancel Request and Return Request buttons on your store’s Track Your Order page.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* Checkbox 1: Cancel Request */}
                <label
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
                    !effPerms.adminAllowsCancel
                      ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                      : resellerTrackSettings.enableCancelRequest
                      ? 'bg-rose-50/40 border-rose-200 cursor-pointer'
                      : 'bg-white border-slate-200 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!effPerms.adminAllowsCancel}
                    checked={
                      effPerms.adminAllowsCancel && resellerTrackSettings.enableCancelRequest
                    }
                    onChange={(e) =>
                      handleToggleResellerTrackSetting('enableCancelRequest', e.target.checked)
                    }
                    data-testid="reseller-order-settings-cancel-checkbox"
                    className="mt-0.5 w-4 h-4 rounded text-[#990000] focus:ring-[#990000]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {lang === 'bn'
                          ? 'Cancel Request চালু রাখুন'
                          : 'Enable Cancel Request'}
                      </span>
                      {!effPerms.adminAllowsCancel && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                          <Lock className="w-2.5 h-2.5" />
                          {lang === 'bn' ? 'অ্যাডমিন লকড' : 'Admin Locked'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {lang === 'bn'
                        ? 'অর্ডার স্ট্যাটাস শুধুমাত্র Confirmed অথবা Processing থাকা অবস্থায় কাস্টমার ক্যানসেল রিকোয়েস্ট পাঠাতে পারবে।'
                        : 'Allows customers to submit a Cancel Request ONLY while order status is Confirmed or Processing.'}
                    </p>
                  </div>
                </label>

                {/* Checkbox 2: Return Request */}
                <label
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
                    !effPerms.adminAllowsReturn
                      ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                      : resellerTrackSettings.enableReturnRequest
                      ? 'bg-amber-50/40 border-amber-200 cursor-pointer'
                      : 'bg-white border-slate-200 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!effPerms.adminAllowsReturn}
                    checked={
                      effPerms.adminAllowsReturn && resellerTrackSettings.enableReturnRequest
                    }
                    onChange={(e) =>
                      handleToggleResellerTrackSetting('enableReturnRequest', e.target.checked)
                    }
                    data-testid="reseller-order-settings-return-checkbox"
                    className="mt-0.5 w-4 h-4 rounded text-[#990000] focus:ring-[#990000]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {lang === 'bn'
                          ? 'Return Request চালু রাখুন'
                          : 'Enable Return Request'}
                      </span>
                      {!effPerms.adminAllowsReturn && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                          <Lock className="w-2.5 h-2.5" />
                          {lang === 'bn' ? 'অ্যাডমিন লকড' : 'Admin Locked'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {lang === 'bn'
                        ? 'অর্ডারটি ডেলিভারি (Delivered) সম্পন্ন হওয়ার পর কাস্টমার রিটার্ন রিকোয়েস্ট পাঠাতে পারবে।'
                        : 'Allows customers to submit a Return Request ONLY after the order is marked Delivered.'}
                    </p>
                  </div>
                </label>

                {/* Checkbox 3: Specific Product / Item-Level Cancel & Return */}
                <label
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
                    !effPerms.adminAllowsItemLevel
                      ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                      : resellerTrackSettings.allowSpecificProductCancelReturn
                      ? 'bg-emerald-50/40 border-emerald-200 cursor-pointer'
                      : 'bg-white border-slate-200 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!effPerms.adminAllowsItemLevel}
                    checked={
                      effPerms.adminAllowsItemLevel &&
                      resellerTrackSettings.allowSpecificProductCancelReturn
                    }
                    onChange={(e) =>
                      handleToggleResellerTrackSetting(
                        'allowSpecificProductCancelReturn',
                        e.target.checked
                      )
                    }
                    data-testid="reseller-order-settings-item-level-checkbox"
                    className="mt-0.5 w-4 h-4 rounded text-[#990000] focus:ring-[#990000]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {lang === 'bn'
                          ? 'নির্দিষ্ট প্রোডাক্ট ক্যানসেল/রিটার্ন'
                          : 'Specific Product Cancel / Return'}
                      </span>
                      {!effPerms.adminAllowsItemLevel && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                          <Lock className="w-2.5 h-2.5" />
                          {lang === 'bn' ? 'অ্যাডমিন লকড' : 'Admin Locked'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {lang === 'bn'
                        ? 'একাধিক প্রোডাক্টের অর্ডারে সম্পূর্ণ অর্ডার অথবা নির্দিষ্ট প্রোডাক্ট সিলেক্ট করে ক্যানসেল/রিটার্ন করার সুবিধা।'
                        : 'Lets customers choose whether to cancel/return the entire order or specific items.'}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ====================================================================
          SECTION 2: DELIVERY CHARGES & MINIMUM ORDER RULES (PRESERVED)
      ==================================================================== */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Truck className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'ডেলিভারি চার্জ ও ফ্রি ডেলিভারি সীমা' : 'Delivery Charges & Free Shipping Threshold'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'ঢাকার ভেতরে ও বাইরে কাস্টমারদের জন্য প্রযোজ্য ডেলিভারি ফি নির্ধারণ করুন'
                : 'Configure standard shipping rates and free delivery qualification amount'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'ঢাকার ভেতরে ডেলিভারি চার্জ (৳)' : 'Inside Dhaka Delivery (BDT)'}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
              <input
                type="number"
                min="0"
                value={deliveryInsideDhaka}
                onChange={(e) => setDeliveryInsideDhaka(Number(e.target.value))}
                className="w-full pl-8 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'ঢাকার বাইরে ডেলিভারি চার্জ (৳)' : 'Outside Dhaka Delivery (BDT)'}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
              <input
                type="number"
                min="0"
                value={deliveryOutsideDhaka}
                onChange={(e) => setDeliveryOutsideDhaka(Number(e.target.value))}
                className="w-full pl-8 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'ফ্রি ডেলিভারি ন্যূনতম অর্ডার (৳)' : 'Free Delivery Min Order (BDT)'}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
              <input
                type="number"
                min="0"
                value={freeDeliveryMin}
                onChange={(e) => setFreeDeliveryMin(Number(e.target.value))}
                className="w-full pl-8 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'সর্বনিম্ন অর্ডার মূল্য (৳)' : 'Minimum Order Value (BDT)'}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
              <input
                type="number"
                min="0"
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(Number(e.target.value))}
                className="w-full pl-8 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          SECTION 3: COD ADVANCE BOOKING RULES & PAYMENT ACCOUNTS (PRESERVED)
      ==================================================================== */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'সিওডি অ্যাডভান্স পেমেন্ট রুল' : 'COD Advance Booking Rules'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'ডেলিভারি চার্জ আগে নিয়ে অর্ডার কনফার্ম করার সুবিধা'
                  : 'Require customer to pay shipping fee in advance before dispatch'}
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer self-start sm:self-auto bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={advanceRequired}
              onChange={(e) => setAdvanceRequired(e.target.checked)}
              className="w-4 h-4 rounded text-red-600 focus:ring-red-500 border-slate-300"
            />
            <span className="text-xs font-bold text-slate-800">
              {lang === 'bn' ? 'অগ্রিম পেমেন্ট বাধ্যতামূলক' : 'Require Advance Payment'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'অগ্রিম বুকিং ফি (৳)' : 'Advance Booking Fee (BDT)'}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
              <input
                type="number"
                min="0"
                value={advanceAmount}
                onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                className="w-full pl-8 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'বিকাশ নম্বর (bKash Account)' : 'bKash Account Number'}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-pink-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={advanceBkash}
                onChange={(e) => setAdvanceBkash(e.target.value)}
                placeholder="01712889900"
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'নগদ নম্বর (Nagad Account)' : 'Nagad Account Number'}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-amber-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={advanceNagad}
                onChange={(e) => setAdvanceNagad(e.target.value)}
                placeholder="01812889900"
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-slate-900 font-semibold focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          SECTION 4: ORDER CONFIRMATION SMS & INVOICE FOOTER NOTES (PRESERVED)
      ==================================================================== */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'অর্ডার কনফার্মেশন মেসেজ ও ইনভয়েস নোট'
                  : 'Order Confirmation SMS & Invoice Footer Note'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'কাস্টমারকে পাঠানো এসএমএস ও ইনভয়েসের নিচে প্রদর্শিত শুভেচ্ছা বার্তা'
                  : 'Customize the automated message sent to the customer upon order confirmation'}
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer self-start sm:self-auto bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              checked={autoSms}
              onChange={(e) => setAutoSms(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
            />
            <span className="text-xs font-bold text-slate-800">
              {lang === 'bn' ? 'অটো কনফার্মেশন এসএমএস চালু' : 'Auto Confirmation SMS Enabled'}
            </span>
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="font-semibold">{lang === 'bn' ? 'ব্যবহারযোগ্য ভ্যারিয়েবল:' : 'Available variables:'}</span>
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono">
              &#123;customer_name&#125;
            </code>
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono">
              &#123;order_number&#125;
            </code>
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono">
              &#123;total_amount&#125;
            </code>
          </div>

          <textarea
            rows={3}
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value)}
            className="w-full p-3.5 border border-slate-200 rounded-xl bg-white text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium leading-relaxed"
            placeholder="প্রিয় {customer_name}, আপনার অর্ডার #{order_number} সফলভাবে কনফার্ম করা হয়েছে..."
          />
        </div>
      </div>

      {/* Save Settings Sticky Bar at bottom for convenience */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <p className="text-xs text-slate-400">
          {lang === 'bn'
            ? '* সেটিংস সংরক্ষণ করলে আপনার স্টোরফ্রন্টের চেকআউট সাথে সাথে আপডেট হয়ে যাবে'
            : '* Changes take effect on your storefront checkout immediately upon saving'}
        </p>
        <button
          type="button"
          onClick={handleFormSubmit}
          disabled={saving}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#990000] hover:bg-[#800000] text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-2 transition shadow-xs disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? (lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : 'Save Settings'}</span>
        </button>
      </div>
    </div>
  );
};
