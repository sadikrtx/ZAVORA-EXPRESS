import React from 'react';
import { ShieldAlert, Home, LogIn } from 'lucide-react';
import { ZavoraLogo } from './ZavoraLogo';

export type DeniedGateTarget = 'seller' | 'reseller' | 'admin' | null;

const ROLE_LABEL_BN: Record<string, string> = {
  customer: 'কাস্টমার',
  seller: 'সেলার',
  reseller: 'রিসেলার',
  admin: 'অ্যাডমিন',
};

interface AccessDeniedPageProps {
  onGoHome?: () => void;
  targetGate?: DeniedGateTarget;
  onGoToGateLogin?: () => void;
  otherActiveRoles?: string[];
  headingOverride?: string;
  descriptionOverride?: string;
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({
  onGoHome,
  targetGate = null,
  onGoToGateLogin,
  otherActiveRoles = [],
  headingOverride,
  descriptionOverride,
}) => {
  const handleGoHome = () => {
    if (onGoHome) {
      onGoHome();
    } else {
      window.location.assign('/');
    }
  };

  const gateConfig =
    targetGate === 'seller'
      ? {
          heading: 'সেলার ড্যাশবোর্ডে প্রবেশের জন্য সেলার লগইন প্রয়োজন',
          loginLabel: 'সেলার লগইন করুন',
          loginUrl: '/seller-entry?tab=login',
          neededRoleBn: 'সেলার',
        }
      : targetGate === 'reseller'
      ? {
          heading: 'রিসেলার ড্যাশবোর্ডে প্রবেশের জন্য রিসেলার লগইন প্রয়োজন',
          loginLabel: 'রিসেলার লগইন করুন',
          loginUrl: '/partner?tab=login',
          neededRoleBn: 'রিসেলার',
        }
      : targetGate === 'admin'
      ? {
          heading: 'অ্যাডমিন প্যানেলে প্রবেশের জন্য অ্যাডমিন লগইন প্রয়োজন',
          loginLabel: 'অ্যাডমিন লগইন করুন',
          loginUrl: '/admin/login',
          neededRoleBn: 'অ্যাডমিন',
        }
      : null;

  const uniqueRoleLabels = Array.from(
    new Set(
      otherActiveRoles
        .map((r) => ROLE_LABEL_BN[String(r).toLowerCase()] || '')
        .filter(Boolean)
    )
  );

  const computedDescription = (() => {
    if (descriptionOverride) return descriptionOverride;
    if (gateConfig) {
      if (uniqueRoleLabels.length > 0) {
        return `আপনি বর্তমানে ${uniqueRoleLabels.join(' / ')} অ্যাকাউন্টে লগইন আছেন। এই ড্যাশবোর্ডে প্রবেশ করতে একটি অনুমোদিত ${gateConfig.neededRoleBn} অ্যাকাউন্ট দিয়ে আলাদাভাবে লগইন করুন।`;
      }
      return `এই ড্যাশবোর্ডটি শুধুমাত্র অনুমোদিত ${gateConfig.neededRoleBn} অ্যাকাউন্টের জন্য সংরক্ষিত। প্রবেশ করতে নিচের বাটনে ক্লিক করে ${gateConfig.neededRoleBn} গেট দিয়ে লগইন করুন।`;
    }
    return 'আপনার অ্যাকাউন্টের বর্তমান ভূমিকার জন্য এই ড্যাশবোর্ড বা পেজটি নির্ধারিত নয়। অনুগ্রহ করে মূল মার্কেটপ্লেসে ফিরে যান।';
  })();

  const handleGateLogin = () => {
    if (onGoToGateLogin) {
      onGoToGateLogin();
    } else if (gateConfig) {
      window.location.assign(gateConfig.loginUrl);
    }
  };

  return (
    <div
      data-testid="access-denied-page"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center px-4 py-10"
    >
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8 text-center space-y-6">
        <div className="flex justify-center">
          <ZavoraLogo variant="compact" onClick={handleGoHome} />
        </div>

        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1
            data-testid="access-denied-heading"
            className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight"
          >
            {headingOverride || gateConfig?.heading || 'এই পেজে প্রবেশের অনুমতি নেই'}
          </h1>
          <p
            data-testid="access-denied-description"
            className="text-sm text-[#64748B] leading-relaxed"
          >
            {computedDescription}
          </p>
        </div>

        <div className="space-y-2.5">
          {gateConfig && (
            <button
              type="button"
              data-testid={`access-denied-${targetGate}-login-btn`}
              onClick={handleGateLogin}
              className="w-full h-11 px-5 rounded-xl bg-[#061A40] hover:bg-[#0F2B5E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{gateConfig.loginLabel}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="access-denied-home-btn"
            onClick={handleGoHome}
            className={`w-full h-11 px-5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              gateConfig
                ? 'border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#0F172A]'
                : 'bg-[#061A40] hover:bg-[#0F2B5E] text-white'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>হোমে ফিরুন</span>
          </button>
        </div>
      </div>
    </div>
  );
};
