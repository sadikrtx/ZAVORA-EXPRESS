import React from 'react';

interface XadikFooterCreditProps {
  className?: string;
}

export const XadikFooterCredit: React.FC<XadikFooterCreditProps> = ({ className = '' }) => {
  return (
    <footer
      data-testid="xadik-footer-credit"
      className={`w-full pt-8 pb-4 flex items-center justify-center gap-3 select-none ${className}`}
    >
      <span className="h-px flex-1 max-w-[96px] bg-slate-200" aria-hidden="true" />
      <a
        href="https://xadik-bd.web.app"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 rounded px-1"
      >
        <span>Developed by</span>
        <span className="inline-flex items-center font-bold tracking-[0.14em] text-slate-900">
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="mr-0.5 shrink-0"
          >
            <defs>
              <linearGradient id="xadik-grad-x" x1="0" y1="0" x2="16" y2="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="50%" stopColor="#4F46E5" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            <path
              d="M2.5 2.5L13.5 13.5M13.5 2.5L2.5 13.5"
              stroke="url(#xadik-grad-x)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>
          <span>ADIK</span>
        </span>
      </a>
      <span className="h-px flex-1 max-w-[96px] bg-slate-200" aria-hidden="true" />
    </footer>
  );
};
