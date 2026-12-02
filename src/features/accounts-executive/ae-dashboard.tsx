import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  FileSpreadsheet,
  IndianRupee,
  PauseCircle,
  Send,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardStatCard } from "@/components/dashboard/cards/dashboard-stat-card";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import { getRevenueColor } from "@/config/revenue-colors";
import { paths } from "@/config/paths";
import { cn } from "@/lib/utils";
import {
  AE_STATUSES,
  computeUserBreakdown,
  formatCurrencyINR,
  useAccountsExecutiveStore,
  type AeIncentiveStatus,
} from "@/data/accounts-executive-store";
import { AE_STATUS_BADGE_STYLES } from "./accounts-executive-utils";

const STATUS_META: Record<
  AeIncentiveStatus,
  { icon: typeof Clock; cardBg: string; iconBg: string; iconColor: string; barColor: string }
> = {
  "To be Paid": {
    icon: Wallet,
    cardBg: "bg-slate-50/70 border-slate-200",
    iconBg: "bg-slate-100",
    iconColor: "text-slate-700",
    barColor: "#64748b",
  },
  Requested: {
    icon: Clock,
    cardBg: "bg-amber-50/60 border-amber-200",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-700",
    barColor: "#f59e0b",
  },
  Approved: {
    icon: CheckCircle2,
    cardBg: "bg-sky-50/60 border-sky-200",
    iconBg: "bg-sky-100",
    iconColor: "text-sky-700",
    barColor: "#0284c7",
  },
  "On Hold": {
    icon: PauseCircle,
    cardBg: "bg-orange-50/60 border-orange-200",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-700",
    barColor: "#ea580c",
  },
  Rejected: {
    icon: XCircle,
    cardBg: "bg-rose-50/60 border-rose-200",
    iconBg: "bg-rose-100",
    iconColor: "text-rose-700",
    barColor: "#e11d48",
  },
  Paid: {
    icon: CheckCircle2,
    cardBg: "bg-emerald-50/60 border-emerald-200",
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-700",
    barColor: "#10b981",
  },
};

export default function AeDashboardPage() {
  const navigate = useNavigate();
  const { configs, users } = useAccountsExecutiveStore();

  const summary = useMemo(() => {
    const enriched = users.map((u) => ({
      user: u,
      ...computeUserBreakdown(u, configs),
    }));

    const byStatus: Record<AeIncentiveStatus, { count: number; leads: number; amount: number }> = {
      "To be Paid": { count: 0, leads: 0, amount: 0 },
      Requested: { count: 0, leads: 0, amount: 0 },
      Approved: { count: 0, leads: 0, amount: 0 },
      "On Hold": { count: 0, leads: 0, amount: 0 },
      Rejected: { count: 0, leads: 0, amount: 0 },
      Paid: { count: 0, leads: 0, amount: 0 },
    };

    const byModuleMap = new Map<number, { name: string; amount: number; leads: number; color: string }>();
    for (const c of configs) {
      byModuleMap.set(c.submoduleId, {
        name: c.submoduleName,
        amount: 0,
        leads: 0,
        color: getRevenueColor(c.submoduleName),
      });
    }

    let totalPool = 0;
    let totalQualified = 0;

    for (const row of enriched) {
      byStatus[row.user.status].count += 1;
      byStatus[row.user.status].leads += row.totalQualified;
      byStatus[row.user.status].amount += row.totalIncentive;
      totalPool += row.totalIncentive;
      totalQualified += row.totalQualified;

      for (const m of row.modules) {
        const entry = byModuleMap.get(m.submoduleId);
        if (entry) {
          entry.amount += m.incentiveAmount;
          entry.leads += m.qualifiedCount;
        }
      }
    }

    return {
      enriched,
      byStatus,
      byModule: [...byModuleMap.values()],
      totalPool,
      totalQualified,
    };
  }, [users, configs]);

  const moduleDonutOption: EChartsOption = {
    textStyle: { fontFamily: '"Noto Sans", sans-serif' },
    tooltip: {
      trigger: "item",
      formatter: (p: any) =>
        `<strong>${p.name}</strong><br/>Incentive: ${formatCurrencyINR(p.value)}<br/>Qualified leads: ${p.data.leads}`,
    },
    series: [
      {
        type: "pie",
        radius: ["48%", "78%"],
        center: ["50%", "50%"],
        padAngle: 3,
        itemStyle: { borderRadius: 6 },
        label: { show: false },
        data: summary.byModule.map((m) => ({
          name: m.name,
          value: m.amount,
          leads: m.leads,
          itemStyle: { color: m.color },
        })),
      },
    ],
  };

  const statusBarOption: EChartsOption = {
    textStyle: { fontFamily: '"Noto Sans", sans-serif' },
    tooltip: {
      trigger: "axis",
      formatter: (params: any) => {
        const item = params?.[0];
        if (!item) return "";
        const st = AE_STATUSES[item.dataIndex];
        const info = summary.byStatus[st];
        return `<strong>${st}</strong><br/>Total: ${formatCurrencyINR(info.amount)}<br/>Users: ${info.count} · Leads: ${info.leads}`;
      },
    },
    grid: { left: 16, right: 20, top: 20, bottom: 28, containLabel: true },
    xAxis: {
      type: "category",
      data: AE_STATUSES,
      axisLabel: { fontSize: 11, color: "#64748b" },
      axisLine: { lineStyle: { color: "#e2e8f0" } },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        fontSize: 11,
        color: "#64748b",
        formatter: (val: number) => `₹${val}`,
      },
      splitLine: { lineStyle: { color: "#f1f5f9" } },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 36,
        itemStyle: { borderRadius: [6, 6, 0, 0] },
        data: AE_STATUSES.map((st) => ({
          value: summary.byStatus[st].amount,
          itemStyle: { color: STATUS_META[st].barColor },
        })),
      },
    ],
  };

  return (
    <>
      <PageHeader>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Accounts Executive Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Configure module incentives, track SA/BSA payouts, export approved sheets, and settle UTRs
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => navigate(paths.app.incentiveConfig.getHref())}
            className="gap-2"
          >
            <Coins className="size-4 text-indigo-600" />
            Configure Modules
          </Button>
          <Button
            onClick={() => navigate(paths.app.incentivePayouts.getHref())}
            className="gap-2 bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Users className="size-4" />
            SA/BSA Users List
          </Button>
        </div>
      </PageHeader>

      <div className="flex flex-col gap-8 px-6 py-6">
        {/* Top Hero Metrics — matching HomePage gradient + stat cards */}
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Incentive Pool Overview</h2>
            <p className="text-sm text-muted-foreground">
              Live totals across all modules for qualified SA &amp; BSA leads
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <DashboardStatCard
              label="Total Accrued Incentive Pool"
              value={formatCurrencyINR(summary.totalPool)}
              icon={IndianRupee}
              subtitle={`${users.length} SA / BSA users · ${summary.totalQualified} qualified leads`}
              variant="gradient"
              gradientClass="bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-600 shadow-lg shadow-emerald-200/50"
              iconBgClass="bg-white/20 backdrop-blur-sm"
              iconColorClass="text-white"
            />
            <DashboardStatCard
              label="To be Paid (Ready to Submit)"
              value={formatCurrencyINR(summary.byStatus["To be Paid"].amount)}
              icon={Send}
              subtitle={`${summary.byStatus["To be Paid"].count} users ready`}
              variant="gradient"
              gradientClass="bg-gradient-to-br from-indigo-600 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-200/50"
              iconBgClass="bg-white/20 backdrop-blur-sm"
              iconColorClass="text-white"
            />
            <div className="grid grid-cols-2 gap-4">
              <DashboardStatCard
                label="Approved (Excel Ready)"
                value={formatCurrencyINR(summary.byStatus.Approved.amount)}
                icon={FileSpreadsheet}
                subtitle={`${summary.byStatus.Approved.count} approved`}
                labelClass="text-sky-700"
                className="bg-linear-to-br from-sky-50 to-card"
              />
              <DashboardStatCard
                label="Paid (UTR Settled)"
                value={formatCurrencyINR(summary.byStatus.Paid.amount)}
                icon={CheckCircle2}
                subtitle={`${summary.byStatus.Paid.count} paid`}
                labelClass="text-emerald-700"
                className="bg-linear-to-br from-emerald-50 to-card"
              />
            </div>
          </div>
        </section>

        {/* Status Pipeline Cards (matching QualifiedLeadsStatusSection aesthetic) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Payout Pipeline by Status</h2>
              <p className="text-sm text-muted-foreground">
                Click any stage to open the filtered SA / BSA users list
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/incentives/settlements")}
              className="gap-1.5"
            >
              Go to UTR &amp; Bank Settlement <ArrowRight className="size-3.5" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {AE_STATUSES.map((st) => {
              const info = summary.byStatus[st];
              const meta = STATUS_META[st];
              const Icon = meta.icon;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    navigate(`${paths.app.incentivePayouts.getHref()}?status=${encodeURIComponent(st)}`)
                  }
                  className={cn(
                    "group flex flex-col justify-between rounded-2xl border p-4 text-left shadow-sm transition-all hover:shadow-md",
                    meta.cardBg,
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-foreground/80">
                      {st}
                    </span>
                    <span className={cn("rounded-lg p-1.5", meta.iconBg, meta.iconColor)}>
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-lg font-bold tabular-nums text-foreground">
                    {formatCurrencyINR(info.amount)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {info.count} user{info.count === 1 ? "" : "s"} · {info.leads} leads
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard
            title="Incentive by Module"
            subtitle="Distribution of accrued incentives across configured modules"
            chartMinHeight={300}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {summary.byModule.map((m) => (
                  <div key={m.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                    <span>{m.name}</span>
                    <strong className="text-foreground">{formatCurrencyINR(m.amount)}</strong>
                  </div>
                ))}
              </div>
              <ReactECharts option={moduleDonutOption} style={{ height: 240, width: "100%" }} notMerge />
            </div>
          </ChartCard>

          <ChartCard
            title="Status Amount Breakdown"
            subtitle="Current INR totals at each approval and payment step"
            chartMinHeight={300}
          >
            <ReactECharts option={statusBarOption} style={{ height: 270, width: "100%" }} notMerge />
          </ChartCard>
        </section>

        {/* Quick SA / BSA Snapshot */}
        <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
          <div className="h-1 bg-indigo-500" />
          <CardContent className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">Recent SA / BSA Payout Snapshot</h3>
                <p className="text-xs text-muted-foreground">
                  Quick preview — open SA/BSA Users List to select, submit, expand module breakdowns, or upload UTR
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(paths.app.incentivePayouts.getHref())}
                className="gap-1.5"
              >
                Open full table <ArrowRight className="size-3.5" />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {summary.enriched.slice(0, 6).map(({ user, totalQualified, totalIncentive }) => (
                <div
                  key={user.userId}
                  className="flex items-center justify-between rounded-xl border bg-muted/20 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{user.name}</span>
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {user.roleType}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {user.branchName} · {totalQualified} qualified leads
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums">{formatCurrencyINR(totalIncentive)}</p>
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                        AE_STATUS_BADGE_STYLES[user.status],
                      )}
                    >
                      {user.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
