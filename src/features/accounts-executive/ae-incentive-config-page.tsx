import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Coins, IndianRupee, Layers, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardStatCard } from "@/components/dashboard/cards/dashboard-stat-card";
import { getRevenueColor } from "@/config/revenue-colors";
import { paths } from "@/config/paths";
import {
  computeUserBreakdown,
  formatCurrencyINR,
  useAccountsExecutiveStore,
} from "@/data/accounts-executive-store";
import { IncentiveConfigTab } from "./incentive-config-tab";

export default function AeIncentiveConfigPage() {
  const navigate = useNavigate();
  const { configs, users, setConfigs } = useAccountsExecutiveStore();

  const metrics = useMemo(() => {
    const enabledCount = configs.filter((c) => c.enabled).length;
    const avgRate = enabledCount
      ? Math.round(
          configs.filter((c) => c.enabled).reduce((s, c) => s + c.amountPerQualifiedLead, 0) /
            enabledCount,
        )
      : 0;
    const toBePaidPool = users
      .filter((u) => u.status === "To be Paid")
      .reduce((sum, u) => sum + computeUserBreakdown(u, configs).totalIncentive, 0);

    const perModuleCounts = configs.map((c) => {
      let qualified = 0;
      for (const u of users) {
        qualified += u.leads.filter((l) => l.submoduleId === c.submoduleId && l.qualified).length;
      }
      return {
        ...c,
        qualified,
        color: getRevenueColor(c.submoduleName),
      };
    });

    return { enabledCount, avgRate, toBePaidPool, perModuleCounts };
  }, [configs, users]);

  return (
    <>
      <PageHeader>
        <div>
          <h1 className="mt-2 text-[25px] font-semibold tracking-tight text-foreground">
            Incentive Config
          </h1>
          <p className="mt-0.2 text-[16px] text-muted-foreground">
            Set per-lead incentives for every module — updates &quot;To be Paid&quot; balances immediately
          </p>
        </div>
        <Button
          onClick={() => navigate(paths.app.incentivePayouts.getHref())}
          className="gap-2 bg-indigo-600 text-white hover:bg-indigo-700"
        >
          View SA/BSA Users List <ArrowRight className="size-4" />
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-6 px-6 py-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <DashboardStatCard
            label="Active Incentive Modules"
            value={`${metrics.enabledCount} / ${configs.length}`}
            icon={Layers}
            variant="gradient"
            gradientClass="bg-gradient-to-br from-indigo-600 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-200/50"
            iconBgClass="bg-white/20"
            iconColorClass="text-white"
          />
          <DashboardStatCard
            label="Average Qualified Rate"
            value={formatCurrencyINR(metrics.avgRate)}
            icon={Coins}
            subtitle="Across enabled modules"
            labelClass="text-amber-700"
            iconBgClass="bg-amber-100"
            iconColorClass="text-amber-600"
          />
          <DashboardStatCard
            label="Live To be Paid Pool"
            value={formatCurrencyINR(metrics.toBePaidPool)}
            icon={IndianRupee}
            subtitle="Auto-recalculates on save"
            labelClass="text-emerald-700"
            iconBgClass="bg-emerald-100"
            iconColorClass="text-emerald-600"
          />
        </div>

        {/* Visual Module Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {metrics.perModuleCounts.map((m) => (
            <Card key={m.submoduleId} className="overflow-hidden border-border/70 shadow-xs">
              <div className="h-1" style={{ backgroundColor: m.color }} />
              <CardContent className="p-3.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-foreground">{m.submoduleName}</span>
                  <Sparkles className="size-3.5 shrink-0 text-muted-foreground" />
                </div>
                <p className="mt-2 text-lg font-bold tabular-nums">
                  {m.enabled ? formatCurrencyINR(m.amountPerQualifiedLead) : "Paused"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {m.qualified} qualified lead{m.qualified === 1 ? "" : "s"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <IncentiveConfigTab configs={configs} onSave={setConfigs} />
      </div>
    </>
  );
}
