import React from 'react';
import { LanguageCode, formatNumber } from '../utils/businessRules';

export interface CourierMultiSegmentDonutChartProps {
  title?: string;
  badgeText?: string;
  badgeBg?: string;
  logoText?: string;
  isConfigured?: boolean;
  onConfigureClick?: () => void;
  successRate: number;
  cancelRate: number;
  unsuccessRate?: number;
  returnRate?: number;
  deliveredCount?: number;
  cancelledCount?: number;
  returnedCount?: number;
  totalParcels?: number;
  lang: LanguageCode;
  centerLabel?: string;
  centerSublabel?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CourierMultiSegmentDonutChart: React.FC<CourierMultiSegmentDonutChartProps> = ({
  title,
  badgeText,
  badgeBg,
  logoText,
  isConfigured = true,
  onConfigureClick,
  successRate,
  cancelRate,
  deliveredCount,
  cancelledCount,
  totalParcels,
  lang,
  centerLabel,
  centerSublabel,
  size = 'md',
  className = '',
}) => {
  const s = Math.max(0, Number(successRate) || 0);
  const c = Math.max(0, Number(cancelRate) || 0);
  const totalRate = s + c || 100;

  const svgSize = size === 'sm' ? 76 : size === 'lg' ? 104 : 88;
  const strokeWidth = size === 'sm' ? 8 : size === 'lg' ? 10.5 : 9;
  const center = svgSize / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;

  const lSuccess = (s / totalRate) * circumference;
  const lCancel = (c / totalRate) * circumference;

  const offsetSuccess = 0;
  const offsetCancel = -lSuccess;

  const resolvedBadgeText = !isConfigured
    ? lang === 'bn'
      ? 'নট কনফিগারড'
      : 'Not Configured'
    : badgeText === 'Configured'
    ? lang === 'bn'
      ? 'কনফিগারড'
      : 'Configured'
    : badgeText;

  return (
    <div
      data-testid={`courier-card-${(logoText || title || 'courier').toLowerCase()}`}
      className={`rounded-2xl p-3.5 shadow-2xs space-y-2.5 transition ${
        isConfigured
          ? 'bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-xs'
          : 'bg-slate-50/70 border border-dashed border-slate-300'
      } ${className}`}
    >
      {title && (
        <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-slate-100">
          <div className="flex items-center gap-1.5 min-w-0">
            {logoText && (
              <span
                className={`w-6 h-6 rounded font-mono font-bold text-[10px] flex items-center justify-center shrink-0 shadow-2xs ${
                  isConfigured
                    ? 'bg-indigo-950 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {logoText}
              </span>
            )}
            <span className="font-bold text-slate-900 text-xs truncate max-w-[140px]">{title}</span>
          </div>
          {resolvedBadgeText && (
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                !isConfigured
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : badgeBg || 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {resolvedBadgeText}
            </span>
          )}
        </div>
      )}

      {!isConfigured ? (
        <div className="flex items-center gap-3 py-1">
          <div
            className="relative shrink-0 flex items-center justify-center"
            style={{ width: svgSize, height: svgSize }}
          >
            <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${svgSize} ${svgSize}`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={strokeWidth - 2}
                strokeDasharray="4 4"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-[10px] font-bold font-mono text-slate-400 leading-none">
                N/A
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="text-xs font-bold text-slate-700 leading-tight">
              {lang === 'bn' ? 'নট কনফিগারড' : 'Not Configured'}
            </div>
            <p className="text-[10px] text-slate-500 leading-snug">
              {lang === 'bn'
                ? 'এই কুরিয়ারের API কি ও সিক্রেট কনফিগার করা নেই।'
                : 'Courier API key & secret are not configured.'}
            </p>
            {onConfigureClick && (
              <button
                type="button"
                onClick={onConfigureClick}
                className="mt-1 inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold transition cursor-pointer"
              >
                {lang === 'bn' ? 'কনফিগার করুন' : 'Configure API'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          {/* 2-Segment Ring Circle (Successful Delivery + Cancel Rate) */}
          <div
            className="relative shrink-0 flex items-center justify-center"
            style={{ width: svgSize, height: svgSize }}
          >
            <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${svgSize} ${svgSize}`}>
              {/* Background Circle Track */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              {/* 1. Successful Delivery Segment (Emerald) */}
              {lSuccess > 0 && (
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${lSuccess.toFixed(2)} ${(circumference - lSuccess).toFixed(2)}`}
                  strokeDashoffset={offsetSuccess.toFixed(2)}
                />
              )}
              {/* 2. Cancel Segment (Red) */}
              {lCancel > 0 && (
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${lCancel.toFixed(2)} ${(circumference - lCancel).toFixed(2)}`}
                  strokeDashoffset={offsetCancel.toFixed(2)}
                />
              )}
            </svg>

            {/* Center Text inside the Donut Ring */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-0.5 pointer-events-none">
              <span className="text-xs font-extrabold font-mono text-slate-800 leading-none">
                {centerLabel || `${formatNumber(s, lang)}%`}
              </span>
              <span className="text-[9px] font-bold text-emerald-700 leading-tight mt-0.5">
                {centerSublabel || (lang === 'bn' ? 'ডেলিভারি' : 'Success')}
              </span>
            </div>
          </div>

          {/* Legend beside the Circle: Total Orders + Successful Delivery Rate + Cancel Rate */}
          <div className="flex-1 min-w-0 space-y-1.5 text-[11px]">
            {totalParcels !== undefined && (
              <div className="pb-1 border-b border-slate-100 flex items-center justify-between gap-1">
                <span className="text-slate-600 font-semibold truncate">
                  {lang === 'bn' ? 'মোট অর্ডার' : 'Total Orders'}
                </span>
                <span className="font-bold font-mono text-slate-900 shrink-0">
                  {formatNumber(totalParcels, lang)} {lang === 'bn' ? 'টি' : ''}
                </span>
              </div>
            )}

            {/* 1. Successful Delivery Rate */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-slate-600 truncate">
                  {lang === 'bn' ? 'সাকসেসফুল রেট' : 'Success Rate'}
                </span>
              </div>
              <span className="font-bold font-mono text-emerald-700 shrink-0">
                {formatNumber(s, lang)}%
                {deliveredCount !== undefined
                  ? ` (${formatNumber(deliveredCount, lang)}${lang === 'bn' ? 'টি' : ''})`
                  : ''}
              </span>
            </div>

            {/* 2. Cancel Rate */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span className="text-slate-600 truncate">
                  {lang === 'bn' ? 'ক্যানসেল রেট' : 'Cancel Rate'}
                </span>
              </div>
              <span className="font-bold font-mono text-rose-600 shrink-0">
                {formatNumber(c, lang)}%
                {cancelledCount !== undefined
                  ? ` (${formatNumber(cancelledCount, lang)}${lang === 'bn' ? 'টি' : ''})`
                  : ''}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

