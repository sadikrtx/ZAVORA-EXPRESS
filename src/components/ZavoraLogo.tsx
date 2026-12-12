import React from 'react';

export const ZAVORA_LOGO_URL = '/assets/aistudio/ZAVORA_Express_Speed_Logo_e069a2d8.png';
export const ZAVORA_LOGO_HORIZONTAL_URL = '/assets/aistudio/zavora_logo_horizontal_light.png';
export const ZAVORA_LOGO_TRIMMED_URL = '/assets/aistudio/zavora_logo_trimmed_light.png';
export const ZAVORA_LOGO_ICON_URL = '/assets/aistudio/zavora_logo_icon_light.png';

interface ZavoraLogoProps {
  variant?: 'header' | 'compact' | 'dark-surface' | 'auth' | 'footer';
  subtitle?: string;
  iconOnly?: boolean;
  className?: string;
  onClick?: () => void;
}

export const ZavoraLogo: React.FC<ZavoraLogoProps> = ({
  variant = 'header',
  subtitle,
  iconOnly = false,
  className = '',
  onClick,
}) => {
  if (iconOnly) {
    return (
      <div
        onClick={onClick}
        className={`inline-flex items-center justify-center select-none shrink-0 ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        <img
          src={ZAVORA_LOGO_ICON_URL}
          alt="ZAVORA Express"
          className="h-8 sm:h-9 w-auto object-contain block"
        />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex items-center select-none shrink-0 ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        <img
          src={ZAVORA_LOGO_HORIZONTAL_URL}
          alt="ZAVORA Express"
          className="h-7 sm:h-8 w-auto object-contain block"
        />
      </div>
    );
  }

  if (variant === 'auth') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex flex-col items-center justify-center select-none ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        <img
          src={ZAVORA_LOGO_TRIMMED_URL}
          alt="ZAVORA Express"
          className="h-14 sm:h-16 w-auto object-contain block"
        />
        {subtitle && (
          <span className="mt-1 text-[10px] font-bold uppercase tracking-widest text-[#EA580C]">
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex flex-col items-start select-none ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        <img
          src={ZAVORA_LOGO_HORIZONTAL_URL}
          alt="ZAVORA Express"
          className="h-9 sm:h-11 w-auto object-contain block"
        />
        {subtitle && (
          <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  if (variant === 'dark-surface') {
    return (
      <div
        onClick={onClick}
        className={`inline-flex items-center gap-2.5 select-none min-w-0 ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
      >
        <img
          src={ZAVORA_LOGO_HORIZONTAL_URL}
          alt="ZAVORA Express"
          className="h-8 sm:h-9 w-auto object-contain block shrink-0"
        />
        {subtitle && (
          <span className="hidden xl:inline-block text-[10px] font-bold uppercase tracking-wider text-[#EA580C] border-l border-slate-200 pl-2.5 truncate">
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  // Default: 'header' — seamless transparent horizontal brand lockup (zero card/box wrapper)
  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-3 select-none shrink-0 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <img
        src={ZAVORA_LOGO_HORIZONTAL_URL}
        alt="ZAVORA Express"
        className="h-8 sm:h-10 md:h-11 w-auto object-contain block shrink-0"
      />
      {subtitle && (
        <span className="hidden xl:inline-block text-[11px] font-semibold text-slate-500 border-l border-slate-200 pl-3 tracking-wide">
          {subtitle}
        </span>
      )}
    </div>
  );
};
