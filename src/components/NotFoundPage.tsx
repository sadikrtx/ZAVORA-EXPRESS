import React from 'react';
import { FileQuestion, Home } from 'lucide-react';
import { ZavoraLogo } from './ZavoraLogo';

interface NotFoundPageProps {
  onGoHome?: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onGoHome }) => {
  const handleGoHome = () => {
    if (onGoHome) {
      onGoHome();
    } else {
      window.location.assign('/');
    }
  };

  return (
    <div
      data-testid="not-found-page"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center px-4 py-10"
    >
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8 text-center space-y-6">
        <div className="flex justify-center">
          <ZavoraLogo variant="compact" onClick={handleGoHome} />
        </div>

        <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[#990000]">
          <FileQuestion className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold tracking-widest text-slate-400">404</div>
          <h1
            data-testid="not-found-heading"
            className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight"
          >
            এই পেজটি পাওয়া যায়নি
          </h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            আপনি যে লিংকটি খুঁজছেন তা সরানো হয়েছে বা ভুল আছে। অনুগ্রহ করে মূল মার্কেটপ্লেসে ফিরে যান।
          </p>
        </div>

        <button
          type="button"
          data-testid="not-found-home-btn"
          onClick={handleGoHome}
          className="w-full h-11 px-5 rounded-xl bg-[#990000] hover:bg-[#7f0000] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>হোমে ফিরুন</span>
        </button>
      </div>
    </div>
  );
};
