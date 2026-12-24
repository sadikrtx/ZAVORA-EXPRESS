import React from 'react';
import { ShieldAlert, Home } from 'lucide-react';
import { ZavoraLogo } from './ZavoraLogo';

interface AccessDeniedPageProps {
  onGoHome?: () => void;
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({ onGoHome }) => {
  const handleGoHome = () => {
    if (onGoHome) {
      onGoHome();
    } else {
      window.location.assign('/');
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
            এই পেজে প্রবেশের অনুমতি নেই
          </h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            আপনার অ্যাকাউন্টের বর্তমান ভূমিকার জন্য এই ড্যাশবোর্ড বা পেজটি নির্ধারিত নয়। অনুগ্রহ করে মূল মার্কেটপ্লেসে ফিরে যান।
          </p>
        </div>

        <button
          type="button"
          data-testid="access-denied-home-btn"
          onClick={handleGoHome}
          className="w-full h-11 px-5 rounded-xl bg-[#061A40] hover:bg-[#0F2B5E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>হোমে ফিরুন</span>
        </button>
      </div>
    </div>
  );
};
