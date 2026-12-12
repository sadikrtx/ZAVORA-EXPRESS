import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, PieChart as PieChartIcon } from 'lucide-react';
import { LanguageCode } from '../utils/businessRules';
import { loadLossDamageWorkspace } from '../utils/lossDamageStore';
import { AdminChartsGrid } from './AdminSmartCharts';
import {
  ResellerChartsWorkspaceInput,
  buildResellerTabCharts,
} from '../utils/resellerDashboardCharts';

export const ResellerTabChartsPanel: React.FC<{
  tab: string;
  workspace: ResellerChartsWorkspaceInput;
  lang: LanguageCode;
}> = ({ tab, workspace, lang }) => {
  const [collapsed, setCollapsed] = useState(false);

  const enrichedWorkspace = useMemo<ResellerChartsWorkspaceInput>(() => {
    const next: ResellerChartsWorkspaceInput = { ...workspace };

    if (tab.startsWith('accounting') && !next.accountingSummary && typeof window !== 'undefined') {
      try {
        const uid = workspace.user?.uid || 'default';
        const prefix = `reseller_accounting_${uid}`;
        const readArr = (suffix: string) => {
          const raw = window.localStorage.getItem(`${prefix}_${suffix}`);
          const parsed = raw ? JSON.parse(raw) : [];
          return Array.isArray(parsed) ? parsed : [];
        };
        next.accountingSummary = {
          spends: readArr('spends'),
          incomes: readArr('incomes'),
          partners: readArr('partners'),
          investments: readArr('investments'),
        };
      } catch {
        // ignore storage errors
      }
    }

    if (tab.startsWith('lossDamage') && !next.lossDamageSummary && typeof window !== 'undefined') {
      try {
        const resellerId = String(workspace.user?.uid || workspace.store?.ownerUid || 'reseller_demo_1');
        const sellerName = String(workspace.store?.name || workspace.user?.fullName || 'Reseller Store');
        const ldState = loadLossDamageWorkspace(resellerId, sellerName, workspace.products || []);
        const incidents = Array.isArray(ldState?.incidents) ? ldState.incidents : [];
        let lossCount = 0;
        let damageCount = 0;
        let lossValueBdt = 0;
        let damageValueBdt = 0;
        for (const inc of incidents as any[]) {
          const qty = Number(inc?.quantity || 0);
          const val = Number(inc?.totalLossBdt || inc?.estimatedValueBdt || 0);
          if (String(inc?.incidentType || inc?.type || '').toUpperCase().includes('LOST')) {
            lossCount += qty;
            lossValueBdt += val;
          } else {
            damageCount += qty;
            damageValueBdt += val;
          }
        }
        next.lossDamageSummary = {
          records: incidents,
          lossCount,
          damageCount,
          lossValueBdt,
          damageValueBdt,
        };
      } catch {
        // ignore storage errors
      }
    }

    return next;
  }, [tab, workspace]);

  const specs = useMemo(
    () => buildResellerTabCharts(tab, enrichedWorkspace, lang),
    [tab, enrichedWorkspace, lang]
  );

  if (!specs || specs.length === 0) return null;

  return (
    <section
      data-testid={`reseller-tab-charts-${tab}`}
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 min-w-0">
          <PieChartIcon className="w-4 h-4 text-[#990000] shrink-0" />
          <span className="truncate">
            {lang === 'bn'
              ? `ভিজ্যুয়াল পাই ও গ্রাফ অ্যানালিটিক্স (${specs.length}টি চার্ট)`
              : `Visual Pie & Graph Analytics (${specs.length} charts)`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          data-testid="reseller-toggle-tab-charts-btn"
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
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
