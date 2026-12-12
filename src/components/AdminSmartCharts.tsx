import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, ChevronDown, ChevronUp, PieChart as PieChartIcon } from 'lucide-react';
import { LanguageCode } from '../utils/businessRules';
import {
  AdminChartSpec,
  ChartValueFormat,
  SmartGraphChartSpec,
  SmartPieChartSpec,
  buildAdminTabCharts,
} from '../utils/adminDashboardCharts';

export function formatChartValue(value: number, format: ChartValueFormat, lang: LanguageCode): string {
  const num = Number(value || 0);
  if (format === 'bdt') {
    return `৳${Math.round(num).toLocaleString(lang === 'bn' ? 'en-US' : 'en-US')}`;
  }
  if (format === 'percent') {
    return `${num.toFixed(0)}%`;
  }
  return Math.round(num).toLocaleString('en-US');
}

export function formatCompactAxisTick(value: number, format: ChartValueFormat): string {
  const num = Number(value || 0);
  if (format === 'percent') return `${num}%`;
  const prefix = format === 'bdt' ? '৳' : '';
  if (Math.abs(num) >= 1_000_000) return `${prefix}${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `${prefix}${(num / 1_000).toFixed(0)}k`;
  return `${prefix}${num}`;
}

export function formatCompactCenterValue(value: number, format: ChartValueFormat, lang: LanguageCode): string {
  const num = Number(value || 0);
  if (format === 'bdt') {
    if (Math.abs(num) >= 1_000_000) return `৳${(num / 1_000_000).toFixed(2)}M`;
    if (Math.abs(num) >= 100_000) return `৳${(num / 1_000).toFixed(0)}k`;
  }
  return formatChartValue(num, format, lang);
}

export const SmartPieChartCard: React.FC<{
  spec: SmartPieChartSpec;
  lang: LanguageCode;
}> = ({ spec, lang }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const { pie } = spec;
  const activeSlice = activeIndex !== null ? pie.slices[activeIndex] || null : null;

  const centerPrimary = activeSlice
    ? activeSlice.percentLabel
    : pie.isEmpty
    ? '0'
    : formatCompactCenterValue(pie.total, spec.valueFormat, lang);

  const centerSecondary = activeSlice
    ? activeSlice.name
    : lang === 'bn'
    ? spec.centerLabelBn
    : spec.centerLabelEn;

  return (
    <div
      data-testid={`chart-card-${spec.id}`}
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4 min-w-0"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <PieChartIcon className="w-4 h-4 text-indigo-600 shrink-0" />
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
            {lang === 'bn' ? spec.titleBn : spec.titleEn}
          </h3>
        </div>
        <span className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums shrink-0">
          {formatChartValue(pie.total, spec.valueFormat, lang)}
        </span>
      </div>

      {pie.isEmpty ? (
        <div className="h-[200px] flex flex-col items-center justify-center gap-3 text-center">
          <div className="w-28 h-28 rounded-full border-[10px] border-slate-100 flex flex-col items-center justify-center">
            <span className="text-lg font-bold font-mono text-slate-400 tabular-nums">0</span>
          </div>
          <span className="text-xs text-slate-400">
            {lang === 'bn' ? 'এখনো কোনো ডেটা নেই' : 'No records yet'}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center min-w-0">
          {/* Interactive Donut with Smart Center Metric */}
          <div className="sm:col-span-6 relative h-[196px] min-w-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height={196} minWidth={0}>
              <PieChart>
                <Pie
                  data={pie.slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={pie.slices.length > 1 ? 2.5 : 0}
                  cornerRadius={4}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  isAnimationActive={false}
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {pie.slices.map((slice, idx) => {
                    const dimmed = activeIndex !== null && activeIndex !== idx;
                    return (
                      <Cell
                        key={slice.id}
                        fill={slice.color}
                        fillOpacity={dimmed ? 0.35 : 1}
                        className="cursor-pointer transition-opacity duration-150"
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0]?.payload;
                    if (!item) return null;
                    return (
                      <div className="bg-slate-900 text-white rounded-xl px-3 py-2 shadow-lg text-xs space-y-0.5 pointer-events-none">
                        <div className="font-semibold flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.name}</span>
                        </div>
                        <div className="font-mono text-slate-200 tabular-nums">
                          {formatChartValue(item.value, spec.valueFormat, lang)} · {item.percentLabel}
                        </div>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Centered Readout inside Donut Hole */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-7 text-center">
              <span className="text-[13px] sm:text-sm font-extrabold font-mono text-slate-900 tabular-nums leading-tight truncate max-w-[96px]">
                {centerPrimary}
              </span>
              <span className="text-[10px] font-medium text-slate-500 truncate max-w-[92px] mt-0.5">
                {centerSecondary}
              </span>
            </div>
          </div>

          {/* Interactive Smart Legend Breakdown */}
          <div className="sm:col-span-6 space-y-1.5 min-w-0">
            {pie.slices.map((slice, idx) => {
              const isHighlighted = activeIndex === idx;
              return (
                <button
                  key={slice.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={() => setActiveIndex(isHighlighted ? null : idx)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    isHighlighted ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="font-medium text-slate-700 truncate">{slice.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                    <span className="font-bold text-slate-900">
                      {formatChartValue(slice.value, spec.valueFormat, lang)}
                    </span>
                    <span className="text-[11px] text-slate-500 w-11 text-right">
                      {slice.percentLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const SmartGraphChartCard: React.FC<{
  spec: SmartGraphChartSpec;
  lang: LanguageCode;
}> = ({ spec, lang }) => {
  const isEmpty = !spec.data || spec.data.length === 0;
  const colSpanClass = spec.colSpan === 2 ? 'lg:col-span-2' : '';

  const renderTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;
    return (
      <div className="bg-slate-900 text-white rounded-xl px-3 py-2 shadow-lg text-xs space-y-1">
        <div className="font-semibold text-slate-200 border-b border-slate-700/80 pb-1">
          {label}
        </div>
        {payload.map((entry: any) => {
          const seriesCfg = spec.series.find((s) => s.key === entry.dataKey);
          const lbl = seriesCfg
            ? lang === 'bn'
              ? seriesCfg.labelBn
              : seriesCfg.labelEn
            : entry.name;
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4 font-mono tabular-nums">
              <span className="flex items-center gap-1.5 font-sans text-slate-300">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || seriesCfg?.color || '#4F46E5' }}
                />
                <span>{lbl}</span>
              </span>
              <span className="font-bold text-white">
                {formatChartValue(Number(entry.value || 0), spec.valueFormat, lang)}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      data-testid={`chart-card-${spec.id}`}
      className={`bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4 min-w-0 ${colSpanClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <BarChart3 className="w-4 h-4 text-indigo-600 shrink-0" />
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
            {lang === 'bn' ? spec.titleBn : spec.titleEn}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          {spec.series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: s.color }} />
              <span>{lang === 'bn' ? s.labelBn : s.labelEn}</span>
            </span>
          ))}
        </div>
      </div>

      {isEmpty ? (
        <div className="h-[200px] flex items-center justify-center rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-xs text-slate-400">
          {lang === 'bn' ? 'গ্রাফ দেখানোর জন্য পর্যাপ্ত ডেটা নেই' : 'Not enough data to plot trend yet'}
        </div>
      ) : (
        <div className="h-[205px] w-full min-w-0">
          <ResponsiveContainer width="100%" height={205} minWidth={0}>
            {spec.kind === 'area' ? (
              <AreaChart data={spec.data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  {spec.series.map((s) => (
                    <linearGradient key={s.key} id={`grad-${spec.id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={s.color} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey={spec.xKey}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactAxisTick(Number(v), spec.valueFormat)}
                />
                <Tooltip content={renderTooltip} />
                {spec.series.map((s) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill={`url(#grad-${spec.id}-${s.key})`}
                    isAnimationActive={false}
                  />
                ))}
              </AreaChart>
            ) : spec.kind === 'composed' ? (
              <ComposedChart data={spec.data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  {spec.series.map((s) => (
                    <linearGradient key={s.key} id={`grad-${spec.id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={s.color} stopOpacity={0.18} />
                      <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey={spec.xKey}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactAxisTick(Number(v), spec.valueFormat)}
                />
                <Tooltip content={renderTooltip} />
                {spec.series.map((s) =>
                  s.type === 'bar' ? (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      fill={s.color}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                      isAnimationActive={false}
                    />
                  ) : (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      stroke={s.color}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill={`url(#grad-${spec.id}-${s.key})`}
                      isAnimationActive={false}
                    />
                  )
                )}
              </ComposedChart>
            ) : (
              <BarChart data={spec.data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey={spec.xKey}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactAxisTick(Number(v), spec.valueFormat)}
                />
                <Tooltip content={renderTooltip} />
                {spec.series.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    fill={s.color}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export const AdminChartsGrid: React.FC<{
  specs: AdminChartSpec[];
  lang: LanguageCode;
  testId?: string;
}> = ({ specs, lang, testId }) => {
  if (!specs || specs.length === 0) return null;

  const hasExplicitSpan = specs.some((s) => s.kind !== 'pie' && s.colSpan === 2);
  const autoSpanOddGraph = specs.length === 3 && !hasExplicitSpan;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5" data-testid={testId}>
      {specs.map((spec) => {
        if (spec.kind === 'pie') {
          return <SmartPieChartCard key={spec.id} spec={spec} lang={lang} />;
        }
        const effectiveSpec =
          autoSpanOddGraph && !spec.colSpan ? { ...spec, colSpan: 2 as const } : spec;
        return <SmartGraphChartCard key={spec.id} spec={effectiveSpec} lang={lang} />;
      })}
    </div>
  );
};

export const AdminTabChartsPanel: React.FC<{
  tab: string;
  data: any;
  lang: LanguageCode;
  tutorials?: any[];
  footerCms?: any;
  themeDesignPermissionPolicy?: any;
}> = ({ tab, data, lang, tutorials, footerCms, themeDesignPermissionPolicy }) => {
  const [collapsed, setCollapsed] = useState(false);

  const specs = useMemo(
    () =>
      buildAdminTabCharts(tab, data, lang, {
        tutorials,
        footerCms,
        themeDesignPermissionPolicy,
      }),
    [tab, data, lang, tutorials, footerCms, themeDesignPermissionPolicy]
  );

  if (!specs || specs.length === 0) return null;

  return (
    <section
      data-testid={`admin-tab-charts-${tab.toLowerCase()}`}
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <PieChartIcon className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            {lang === 'bn'
              ? `ভিজ্যুয়াল পাই ও গ্রাফ অ্যানালিটিক্স (${specs.length}টি চার্ট)`
              : `Visual Pie & Graph Analytics (${specs.length} charts)`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          data-testid="toggle-tab-charts-btn"
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span>
            {collapsed
              ? lang === 'bn'
                ? 'চার্ট দেখুন'
                : 'Show Charts'
              : lang === 'bn'
              ? 'চার্ট সংকুচিত করুন'
              : 'Hide Charts'}
          </span>
          {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!collapsed && <AdminChartsGrid specs={specs} lang={lang} />}
    </section>
  );
};
