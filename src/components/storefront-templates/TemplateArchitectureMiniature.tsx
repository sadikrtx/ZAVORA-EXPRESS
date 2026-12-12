import React from 'react';
import { StoreTemplateRecord } from '../../utils/themeTemplates';

export const TemplateArchitectureMiniature: React.FC<{
  template: StoreTemplateRecord;
  className?: string;
}> = ({ template, className = 'h-44' }) => {
  const c = template.defaultSettings.colors;
  const arch = template.layoutArchitecture || 'minimal';

  return (
    <div
      className={`w-full ${className} relative overflow-hidden border-b border-slate-200/80 select-none flex flex-col justify-between p-3`}
      style={{ backgroundColor: c.background, color: c.text }}
    >
      {/* Top Miniature Header */}
      <div
        className="w-full h-5 rounded-md px-2 flex items-center justify-between border"
        style={{ backgroundColor: c.surface, borderColor: c.border }}
      >
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: c.primary }} />
          <span className="w-12 h-1.5 rounded-full opacity-75" style={{ backgroundColor: c.text }} />
        </div>
        {arch === 'catalog' ? (
          <div className="w-24 h-2.5 rounded bg-slate-200/80 border border-slate-300/60" />
        ) : (
          <div className="flex items-center gap-1">
            <span className="w-5 h-1 rounded-full opacity-40" style={{ backgroundColor: c.mutedText }} />
            <span className="w-5 h-1 rounded-full opacity-40" style={{ backgroundColor: c.mutedText }} />
            <span className="w-5 h-1 rounded-full opacity-40" style={{ backgroundColor: c.mutedText }} />
          </div>
        )}
        <span className="w-4 h-2.5 rounded-xs" style={{ backgroundColor: c.accent }} />
      </div>

      {/* Center Architecture-Specific Wireframe */}
      <div className="flex-1 my-2 flex flex-col justify-between gap-1.5 overflow-hidden">
        {arch === 'minimal' && (
          <>
            <div
              className="w-full h-14 rounded-lg p-2.5 flex flex-col justify-center border"
              style={{ backgroundColor: c.surface, borderColor: c.border }}
            >
              <span className="w-10 h-1.5 rounded-full mb-1" style={{ backgroundColor: c.accent }} />
              <span className="w-28 h-2 rounded-full mb-1" style={{ backgroundColor: c.text }} />
              <span className="w-14 h-3 rounded mt-0.5" style={{ backgroundColor: c.primary }} />
            </div>
            <div className="grid grid-cols-4 gap-1.5 flex-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded border p-1 flex flex-col justify-between"
                  style={{ backgroundColor: c.surface, borderColor: c.border }}
                >
                  <div className="w-full h-7 rounded-xs bg-slate-200/70" />
                  <div className="w-3/4 h-1 rounded-full bg-slate-400/60" />
                </div>
              ))}
            </div>
          </>
        )}

        {arch === 'premium' && (
          <>
            <div
              className="w-full h-16 rounded-md p-2.5 flex flex-col items-center justify-center text-center"
              style={{ backgroundColor: c.primary, color: '#FFFFFF' }}
            >
              <span className="w-12 h-1 rounded-full mb-1" style={{ backgroundColor: c.accent }} />
              <span className="w-32 h-2.5 rounded-full bg-white/90 mb-1" />
              <span className="w-20 h-1.5 rounded-full bg-white/60" />
            </div>
            <div className="grid grid-cols-3 gap-2 flex-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded border p-1.5 flex flex-col justify-between"
                  style={{ backgroundColor: c.surface, borderColor: `${c.accent}40` }}
                >
                  <div className="w-full h-6 rounded-xs bg-amber-900/10" />
                  <div className="w-2/3 h-1 rounded-full mx-auto" style={{ backgroundColor: c.text }} />
                </div>
              ))}
            </div>
          </>
        )}

        {arch === 'fashion' && (
          <div className="grid grid-cols-12 gap-1.5 flex-1">
            <div
              className="col-span-6 rounded p-2 flex flex-col justify-center border"
              style={{ backgroundColor: c.surface, borderColor: c.border }}
            >
              <span className="w-8 h-1 rounded-full mb-1" style={{ backgroundColor: c.accent }} />
              <span className="w-20 h-2 rounded-full mb-1" style={{ backgroundColor: c.text }} />
              <span className="w-12 h-2.5 rounded-xs mt-1" style={{ backgroundColor: c.primary }} />
            </div>
            <div className="col-span-6 grid grid-cols-2 gap-1">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="rounded p-1 flex flex-col justify-end"
                  style={{ background: `linear-gradient(145deg, ${c.primary}, ${c.secondary})` }}
                >
                  <span className="w-full h-1 rounded-full bg-white/80" />
                </div>
              ))}
            </div>
          </div>
        )}

        {arch === 'electronics' && (
          <>
            <div
              className="w-full h-12 rounded-lg p-2 flex items-center justify-between"
              style={{ background: `linear-gradient(120deg, ${c.primary}, ${c.secondary})` }}
            >
              <div className="space-y-1">
                <div className="w-20 h-2 rounded-full bg-white" />
                <div className="w-14 h-1 rounded-full bg-cyan-300" />
              </div>
              <div className="w-10 h-7 rounded bg-white/15 border border-white/25" />
            </div>
            <div className="grid grid-cols-4 gap-1.5 flex-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded border p-1 flex flex-col justify-between"
                  style={{ backgroundColor: c.surface, borderColor: `${c.secondary}30` }}
                >
                  <div className="w-full h-6 rounded-xs bg-slate-900/10" />
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-1 rounded-full" style={{ backgroundColor: c.secondary }} />
                    <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: c.primary }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {arch === 'beauty' && (
          <>
            <div
              className="w-full h-14 rounded-2xl p-2.5 flex items-center justify-between"
              style={{ background: `linear-gradient(135deg, ${c.primary}22, ${c.secondary}30)` }}
            >
              <div className="space-y-1">
                <div className="w-10 h-1.5 rounded-full" style={{ backgroundColor: c.primary }} />
                <div className="w-24 h-2 rounded-full" style={{ backgroundColor: c.text }} />
              </div>
              <div className="w-9 h-9 rounded-full" style={{ backgroundColor: c.primary }} />
            </div>
            <div className="grid grid-cols-3 gap-1.5 flex-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border p-1 flex flex-col justify-between"
                  style={{ backgroundColor: c.surface, borderColor: `${c.primary}25` }}
                >
                  <div className="w-full h-6 rounded-lg bg-rose-100/70" />
                  <div className="w-8 h-1 rounded-full" style={{ backgroundColor: c.primary }} />
                </div>
              ))}
            </div>
          </>
        )}

        {arch === 'deals' && (
          <>
            <div
              className="w-full h-12 rounded-xl p-2 flex items-center justify-between"
              style={{ background: `linear-gradient(125deg, ${c.primary}, ${c.secondary})` }}
            >
              <div>
                <span className="inline-block px-1.5 py-0.5 rounded text-[7px] font-black bg-amber-300 text-slate-950">
                  SAVE %
                </span>
                <div className="w-24 h-2 rounded-full bg-white mt-1" />
              </div>
              <div className="w-12 h-5 rounded bg-amber-400" />
            </div>
            <div className="grid grid-cols-4 gap-1.5 flex-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-lg border p-1 flex flex-col justify-between relative"
                  style={{ backgroundColor: c.surface, borderColor: `${c.primary}35` }}
                >
                  <span
                    className="w-6 h-2 rounded-xs text-[6px] text-white flex items-center justify-center font-bold"
                    style={{ backgroundColor: c.primary }}
                  >
                    -%
                  </span>
                  <div className="w-full h-4 rounded-xs bg-red-50" />
                  <div className="w-full h-2 rounded-xs" style={{ backgroundColor: c.primary }} />
                </div>
              ))}
            </div>
          </>
        )}

        {arch === 'catalog' && (
          <div className="grid grid-cols-12 gap-1.5 flex-1">
            <div
              className="col-span-3 rounded border p-1 space-y-1"
              style={{ backgroundColor: c.surface, borderColor: c.border }}
            >
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="w-full h-2 rounded-xs"
                  style={{ backgroundColor: i === 0 ? c.secondary : `${c.mutedText}25` }}
                />
              ))}
            </div>
            <div className="col-span-9 grid grid-cols-4 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={i}
                  className="rounded border p-0.5 flex flex-col justify-between"
                  style={{ backgroundColor: c.surface, borderColor: c.border }}
                >
                  <div className="w-full h-3.5 rounded-xs bg-slate-200/70" />
                  <div className="w-full h-1.5 rounded-xs" style={{ backgroundColor: c.primary }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {arch === 'campaign' && (
          <>
            <div
              className="w-full h-11 rounded-xl p-2 flex items-center justify-between"
              style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}
            >
              <div className="w-24 h-2 rounded-full bg-white" />
              <div className="w-10 h-3 rounded-full" style={{ backgroundColor: c.accent }} />
            </div>
            <div className="grid grid-cols-2 gap-1.5 flex-1">
              <div className="rounded-lg p-1.5 flex flex-col justify-end" style={{ backgroundColor: c.primary }}>
                <div className="w-16 h-1.5 rounded-full bg-white/90" />
              </div>
              <div className="rounded-lg p-1.5 flex flex-col justify-end" style={{ backgroundColor: c.secondary }}>
                <div className="w-16 h-1.5 rounded-full bg-white/90" />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Swatch Bar */}
      <div className="flex items-center justify-between pt-1 border-t border-black/5">
        <span className="text-[9px] font-mono uppercase tracking-wider opacity-60">
          {template.primaryCategory || template.categories[0]}
        </span>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: c.primary }} />
          <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: c.secondary }} />
          <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: c.accent }} />
        </div>
      </div>
    </div>
  );
};
