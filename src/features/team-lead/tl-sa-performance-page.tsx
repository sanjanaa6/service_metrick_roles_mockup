import { Fragment, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import {
  Activity,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  IndianRupee,
  MessageSquarePlus,
  Search,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardStatCard } from "@/components/dashboard/cards/dashboard-stat-card";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import { getRevenueColor } from "@/config/revenue-colors";
import { formatCurrencyINR } from "@/data/accounts-executive-store";
import { mockStore } from "@/data/mock-store";
import {
  addSaCoachingNote,
  downloadTlPerformanceCsv,
  TL_PERIOD_OPTIONS,
  useTeamLeadPerformance,
  type LeadActivityStatus,
  type SaPerformanceRow,
  type TlPeriodKey,
} from "@/data/tl-performance-data";
import type { RootState } from "@/store/store";
import { cn } from "@/lib/utils";

const BAND_STYLES: Record<SaPerformanceRow["performanceBand"], string> = {
  "Top Performer": "border-emerald-200 bg-emerald-50 text-emerald-700",
  "On Track": "border-sky-200 bg-sky-50 text-sky-700",
  "Needs Coaching": "border-amber-200 bg-amber-50 text-amber-800",
};

const ACTIVITY_STATUS_STYLES: Record<LeadActivityStatus, string> = {
  Converted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Qualified: "border-indigo-200 bg-indigo-50 text-indigo-700",
  "Follow Up": "border-amber-200 bg-amber-50 text-amber-800",
  Cold: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function TlSaPerformancePage() {
  const currentUser = useSelector((s: RootState) => s.user.data);
  const tlUserId = Number(currentUser?.id ?? 355);
  const tlName = currentUser?.name || "Aravind Menon";

  const [period, setPeriod] = useState<TlPeriodKey>("this-month");
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [bandFilter, setBandFilter] = useState<string>("all");
  const [expandedSaId, setExpandedSaId] = useState<number | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  const { branchName, saRows } = useTeamLeadPerformance(tlUserId, period);
  const periodLabel =
    TL_PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "This Month";

  // Apply module filter cleanly by scoping each SA's displayed metrics if a specific module is picked
  const scopedRows = useMemo(() => {
    const subId = moduleFilter === "all" ? null : Number(moduleFilter);
    return saRows.map((row) => {
      if (!subId) return row;
      const mod = row.modules.find((m) => m.submoduleId === subId);
      if (!mod) return row;
      const qualificationRate =
        mod.generatedLeads > 0
          ? Math.round((mod.qualifiedLeads / mod.generatedLeads) * 100)
          : 0;
      const conversionRate =
        mod.qualifiedLeads > 0
          ? Math.round((mod.convertedLeads / mod.qualifiedLeads) * 100)
          : 0;
      return {
        ...row,
        generatedLeads: mod.generatedLeads,
        qualifiedLeads: mod.qualifiedLeads,
        convertedLeads: mod.convertedLeads,
        qualifiedRevenue: mod.qualifiedRevenue,
        generatedRevenue: mod.generatedRevenue,
        qualificationRate,
        conversionRate,
      };
    });
  }, [saRows, moduleFilter]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRows
      .filter((row) => {
        if (bandFilter !== "all" && row.performanceBand !== bandFilter) return false;
        if (q) {
          const hay = `${row.name} ${row.empId} ${row.email} ${row.lastActivityNote}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.generatedRevenue - a.generatedRevenue);
  }, [scopedRows, search, bandFilter]);

  const totals = useMemo(() => {
    const totalGenerated = scopedRows.reduce((s, r) => s + r.generatedLeads, 0);
    const totalQualified = scopedRows.reduce((s, r) => s + r.qualifiedLeads, 0);
    const totalConverted = scopedRows.reduce((s, r) => s + r.convertedLeads, 0);
    const totalQualifiedRev = scopedRows.reduce((s, r) => s + r.qualifiedRevenue, 0);
    const totalGeneratedRev = scopedRows.reduce((s, r) => s + r.generatedRevenue, 0);
    const totalIncentives = scopedRows.reduce((s, r) => s + r.incentiveAccrued, 0);
    const qualRate =
      totalGenerated > 0 ? Math.round((totalQualified / totalGenerated) * 100) : 0;
    const convRate =
      totalQualified > 0 ? Math.round((totalConverted / totalQualified) * 100) : 0;

    return {
      saCount: scopedRows.length,
      totalGenerated,
      totalQualified,
      totalConverted,
      totalQualifiedRev,
      totalGeneratedRev,
      totalIncentives,
      qualRate,
      convRate,
    };
  }, [scopedRows]);

  const saChartOption: EChartsOption = useMemo(() => {
    const ordered = [...filteredRows].slice(0, 8);
    return {
      textStyle: { fontFamily: '"Noto Sans", sans-serif' },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { data: ["Generated", "Qualified", "Converted"], bottom: 0 },
      grid: { left: "3%", right: "4%", top: "10%", bottom: "16%", containLabel: true },
      xAxis: {
        type: "category",
        data: ordered.map((r) => r.name.split(" ")[0]),
        axisLabel: { color: "#64748b", fontSize: 12 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#64748b", fontSize: 11 },
        splitLine: { lineStyle: { color: "#f1f5f9" } },
      },
      series: [
        {
          name: "Generated",
          type: "bar",
          data: ordered.map((r) => r.generatedLeads),
          itemStyle: { color: "#94a3b8", borderRadius: [4, 4, 0, 0] },
        },
        {
          name: "Qualified",
          type: "bar",
          data: ordered.map((r) => r.qualifiedLeads),
          itemStyle: { color: "#6366f1", borderRadius: [4, 4, 0, 0] },
        },
        {
          name: "Converted",
          type: "bar",
          data: ordered.map((r) => r.convertedLeads),
          itemStyle: { color: "#10b981", borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [filteredRows]);

  const moduleChartOption: EChartsOption = useMemo(() => {
    const byMod = new Map<string, { revenue: number; converted: number; color: string }>();
    for (const sm of mockStore.submodules) {
      byMod.set(sm.name, {
        revenue: 0,
        converted: 0,
        color: getRevenueColor(sm.name),
      });
    }
    for (const row of saRows) {
      for (const m of row.modules) {
        const cur = byMod.get(m.submoduleName);
        if (!cur) continue;
        cur.revenue += m.generatedRevenue;
        cur.converted += m.convertedLeads;
      }
    }
    const items = Array.from(byMod.entries()).map(([name, val]) => ({
      name,
      ...val,
    }));

    return {
      textStyle: { fontFamily: '"Noto Sans", sans-serif' },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const p = arr[0] as { name?: string; value?: number; dataIndex?: number };
          const mod = items[p?.dataIndex ?? 0];
          return `${p?.name ?? ""}<br/>Revenue: ${formatCurrencyINR(Number(p?.value ?? 0))}<br/>Converted Leads: ${mod?.converted ?? 0}`;
        },
      },
      grid: { left: "3%", right: "6%", top: "8%", bottom: "10%", containLabel: true },
      xAxis: {
        type: "value",
        axisLabel: {
          color: "#64748b",
          fontSize: 11,
          formatter: (val: number) => `₹${Math.round(val / 1000)}k`,
        },
        splitLine: { lineStyle: { color: "#f1f5f9" } },
      },
      yAxis: {
        type: "category",
        data: items.map((i) => i.name),
        axisLabel: { color: "#334155", fontSize: 12, fontWeight: 500 },
      },
      series: [
        {
          name: "Revenue Generated",
          type: "bar",
          data: items.map((i) => ({
            value: i.revenue,
            itemStyle: { color: i.color, borderRadius: [0, 6, 6, 0] },
          })),
          barMaxWidth: 26,
        },
      ],
    };
  }, [saRows]);

  const handleExport = () => {
    downloadTlPerformanceCsv(tlName, branchName, periodLabel, filteredRows);
    toast.success("Exported SA Performance report");
  };

  const handleAddNote = (userId: number) => {
    const draft = noteDrafts[userId] ?? "";
    if (!draft.trim()) return;
    addSaCoachingNote(userId, draft);
    setNoteDrafts((prev) => ({ ...prev, [userId]: "" }));
    toast.success("Activity check-in note recorded");
  };

  return (
    <>
      <PageHeader>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              SA Performance
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
              <Building2 className="size-3.5" />
              {branchName}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Team Lead workspace for {tlName} · Tracking {totals.saCount} reporting SA
            {totals.saCount === 1 ? "" : "s"}, lead funnel activity, conversions, and revenue generated
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={period} onValueChange={(v) => setPeriod(v as TlPeriodKey)}>
            <SelectTrigger className="h-9 w-40 bg-background">
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              {TL_PERIOD_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            disabled={filteredRows.length === 0}
            onClick={handleExport}
            className="gap-1.5"
          >
            <Download className="size-4" />
            Export Team CSV
          </Button>
        </div>
      </PageHeader>

      <div className="flex flex-col gap-6 px-6 py-6">
        {/* Top KPI Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard
            label="Revenue Generated"
            value={formatCurrencyINR(totals.totalGeneratedRev)}
            icon={IndianRupee}
            subtitle={`Pipeline: ${formatCurrencyINR(totals.totalQualifiedRev)} qualified`}
            variant="gradient"
            gradientClass="bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 shadow-lg shadow-emerald-200/50"
            iconBgClass="bg-white/20"
            iconColorClass="text-white"
          />

          <DashboardStatCard
            label="Generated Leads"
            value={totals.totalGenerated}
            icon={Users}
            subtitle={`${totals.saCount} SA${totals.saCount === 1 ? "" : "s"} mapped under ${tlName.split(" ")[0]}`}
            iconBgClass="bg-slate-100"
            iconColorClass="text-slate-700"
          />

          <DashboardStatCard
            label="Qualified Leads"
            value={totals.totalQualified}
            icon={Sparkles}
            subtitle={`${totals.qualRate}% qualification rate`}
            progressPercent={totals.qualRate}
            progressBarClass="bg-gradient-to-r from-indigo-500 to-violet-500"
            iconBgClass="bg-indigo-50"
            iconColorClass="text-indigo-600"
          />

          <DashboardStatCard
            label="Converted Leads"
            value={totals.totalConverted}
            icon={TrendingUp}
            subtitle={`${totals.convRate}% of qualified · SA incentives: ${formatCurrencyINR(totals.totalIncentives)}`}
            progressPercent={totals.convRate}
            progressBarClass="bg-gradient-to-r from-emerald-500 to-teal-500"
            iconBgClass="bg-emerald-50"
            iconColorClass="text-emerald-600"
          />
        </div>

        {/* Analytics Charts Row */}
        {saRows.length > 0 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="SA Funnel Activity"
              subtitle={`Generated vs Qualified vs Converted leads (${periodLabel})`}
              chartMinHeight={280}
            >
              <ReactECharts option={saChartOption} style={{ height: 280, width: "100%" }} />
            </ChartCard>

            <ChartCard
              title="Revenue Generated by Module"
              subtitle={`Converted revenue across modules in ${branchName}`}
              chartMinHeight={280}
            >
              <ReactECharts option={moduleChartOption} style={{ height: 280, width: "100%" }} />
            </ChartCard>
          </div>
        )}

        {/* SA Activity & Performance Table */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b bg-muted/20 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserCheck className="size-4 text-indigo-600" />
                  Reporting Service Advisors ({filteredRows.length})
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Mapped from SA Onboarding &amp; Reporting Manager assignments in {branchName}. Expand any SA to inspect module revenue and live vehicle activity.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search SA name or ID..."
                    className="h-9 w-56 pl-8"
                  />
                </div>

                <Select value={moduleFilter} onValueChange={setModuleFilter}>
                  <SelectTrigger className="h-9 w-44">
                    <SelectValue placeholder="All Modules" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modules</SelectItem>
                    {mockStore.submodules.map((sm) => (
                      <SelectItem key={sm.id} value={String(sm.id)}>
                        {sm.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={bandFilter} onValueChange={setBandFilter}>
                  <SelectTrigger className="h-9 w-44">
                    <SelectValue placeholder="All Performance" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Performance</SelectItem>
                    <SelectItem value="Top Performer">Top Performer</SelectItem>
                    <SelectItem value="On Track">On Track</SelectItem>
                    <SelectItem value="Needs Coaching">Needs Coaching</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Service Advisor
                    </TableHead>
                    <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Generated
                    </TableHead>
                    <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Qualified
                    </TableHead>
                    <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Converted
                    </TableHead>
                    <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Qualified Revenue
                    </TableHead>
                    <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Revenue Generated
                    </TableHead>
                    <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      SA Incentive
                    </TableHead>
                    <TableHead className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Status / Band
                    </TableHead>
                    <TableHead className="px-4 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Activity
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="py-12 text-center">
                        <div className="mx-auto max-w-md space-y-1.5">
                          <p className="text-sm font-semibold text-foreground">
                            No Service Advisors currently mapped under {tlName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Assign Service Advisors to {tlName} in{" "}
                            <span className="font-medium text-foreground">
                              Onboarding -&gt; Add User (Service Advisor)
                            </span>{" "}
                            or via{" "}
                            <span className="font-medium text-foreground">
                              Reports To / Edit User
                            </span>{" "}
                            in branch <span className="font-medium text-foreground">{branchName}</span>.
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRows.map((row) => {
                      const isExpanded = expandedSaId === row.userId;
                      return (
                        <Fragment key={row.userId}>
                          <TableRow className={cn(isExpanded && "bg-muted/20")}>
                            <TableCell className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {row.name}
                                </span>
                                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                  {row.empId}
                                </span>
                              </div>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                <Activity className="size-3 text-emerald-600" />
                                <span>{row.lastActivityAt}</span>
                                <span>· {row.lastActivityNote}</span>
                              </p>
                            </TableCell>

                            <TableCell className="px-3 py-3 text-right font-semibold tabular-nums">
                              {row.generatedLeads}
                            </TableCell>

                            <TableCell className="px-3 py-3 text-right tabular-nums">
                              <span className="font-semibold text-foreground">
                                {row.qualifiedLeads}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                {row.qualificationRate}% qual
                              </span>
                            </TableCell>

                            <TableCell className="px-3 py-3 text-right tabular-nums">
                              <span className="font-semibold text-emerald-700">
                                {row.convertedLeads}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                {row.conversionRate}% conv
                              </span>
                            </TableCell>

                            <TableCell className="px-3 py-3 text-right font-medium tabular-nums text-muted-foreground">
                              {formatCurrencyINR(row.qualifiedRevenue)}
                            </TableCell>

                            <TableCell className="px-3 py-3 text-right font-bold tabular-nums text-emerald-700">
                              {formatCurrencyINR(row.generatedRevenue)}
                            </TableCell>

                            <TableCell className="px-3 py-3 text-right font-semibold tabular-nums text-indigo-700">
                              {formatCurrencyINR(row.incentiveAccrued)}
                            </TableCell>

                            <TableCell className="px-3 py-3">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                                  BAND_STYLES[row.performanceBand],
                                )}
                              >
                                <Award className="size-3" />
                                {row.performanceBand}
                              </span>
                            </TableCell>

                            <TableCell className="px-4 py-3 text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                aria-expanded={isExpanded}
                                onClick={() =>
                                  setExpandedSaId((cur) =>
                                    cur === row.userId ? null : row.userId,
                                  )
                                }
                                className="h-8 gap-1 text-xs"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronDown className="size-3.5" /> Hide
                                  </>
                                ) : (
                                  <>
                                    <ChevronRight className="size-3.5" /> Details
                                  </>
                                )}
                              </Button>
                            </TableCell>
                          </TableRow>

                          {isExpanded && (
                            <TableRow className="bg-muted/15 hover:bg-muted/15">
                              <TableCell colSpan={9} className="p-4">
                                <div className="grid gap-4 lg:grid-cols-3">
                                  {/* Module Breakdown */}
                                  <div className="space-y-2.5 rounded-xl border bg-background p-4 lg:col-span-2">
                                    <div className="flex items-center justify-between border-b pb-2">
                                      <h3 className="text-sm font-semibold">
                                        Module Performance — {row.name}
                                      </h3>
                                      <span className="text-xs text-muted-foreground">
                                        Follow-up: {row.followUpLeads} · Cold: {row.coldLeads} · Avg deal:{" "}
                                        {formatCurrencyINR(row.avgDealValue)}
                                      </span>
                                    </div>

                                    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                                      {row.modules.map((mod) => (
                                        <div
                                          key={mod.submoduleId}
                                          className="rounded-lg border bg-card p-3"
                                        >
                                          <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold text-foreground">
                                              {mod.submoduleName}
                                            </span>
                                            <span className="text-xs font-bold tabular-nums text-emerald-700">
                                              {formatCurrencyINR(mod.generatedRevenue)}
                                            </span>
                                          </div>
                                          <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] text-muted-foreground">
                                            <span>
                                              Gen:{" "}
                                              <strong className="text-foreground">
                                                {mod.generatedLeads}
                                              </strong>
                                            </span>
                                            <span>
                                              Qual:{" "}
                                              <strong className="text-foreground">
                                                {mod.qualifiedLeads}
                                              </strong>
                                            </span>
                                            <span>
                                              Conv:{" "}
                                              <strong className="text-emerald-700">
                                                {mod.convertedLeads}
                                              </strong>
                                            </span>
                                          </div>
                                          <p className="mt-1 text-[10px] text-muted-foreground">
                                            Pipeline: {formatCurrencyINR(mod.qualifiedRevenue)}
                                          </p>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Recent Lead Activity Feed */}
                                    <div className="pt-2">
                                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        Recent Lead Activity
                                      </p>
                                      <div className="space-y-1.5">
                                        {row.recentActivities.map((act) => (
                                          <div
                                            key={act.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-1.5 text-xs"
                                          >
                                            <div className="flex flex-wrap items-center gap-2">
                                              <span className="font-mono font-semibold text-foreground">
                                                {act.vehicleNumber}
                                              </span>
                                              <span className="text-muted-foreground">
                                                {act.model} · {act.customerName}
                                              </span>
                                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                                {act.submoduleName}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-2.5">
                                              <span
                                                className={cn(
                                                  "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                                                  ACTIVITY_STATUS_STYLES[act.status],
                                                )}
                                              >
                                                {act.status}
                                              </span>
                                              <span className="min-w-20 text-right font-semibold tabular-nums text-foreground">
                                                {act.generatedRevenue > 0
                                                  ? formatCurrencyINR(act.generatedRevenue)
                                                  : act.potentialRevenue > 0
                                                    ? `Est. ${formatCurrencyINR(act.potentialRevenue)}`
                                                    : "—"}
                                              </span>
                                              <span className="text-[11px] text-muted-foreground">
                                                {act.timeAgo}
                                              </span>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Team Lead Activity Notes / Coaching */}
                                  <div className="flex flex-col justify-between rounded-xl border bg-background p-4">
                                    <div className="space-y-3">
                                      <div className="border-b pb-2">
                                        <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                                          <CheckCircle2 className="size-4 text-sky-600" />
                                          TL Check-ins &amp; Coaching
                                        </h3>
                                        <p className="text-xs text-muted-foreground">
                                          Session-only notes for tracking {row.name}&apos;s follow-ups
                                        </p>
                                      </div>

                                      <div className="flex gap-2">
                                        <Input
                                          value={noteDrafts[row.userId] ?? ""}
                                          onChange={(e) =>
                                            setNoteDrafts((prev) => ({
                                              ...prev,
                                              [row.userId]: e.target.value,
                                            }))
                                          }
                                          placeholder="Add coaching or review note..."
                                          className="h-8 text-xs"
                                        />
                                        <Button
                                          type="button"
                                          size="sm"
                                          onClick={() => handleAddNote(row.userId)}
                                          className="h-8 shrink-0 gap-1 px-2.5 text-xs"
                                        >
                                          <MessageSquarePlus className="size-3.5" />
                                          Add
                                        </Button>
                                      </div>

                                      <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                                        {row.coachingNotes.length === 0 ? (
                                          <p className="py-4 text-center text-xs text-muted-foreground">
                                            No check-in notes yet.
                                          </p>
                                        ) : (
                                          row.coachingNotes.map((n) => (
                                            <div
                                              key={n.id}
                                              className="rounded-lg border bg-muted/25 p-2.5 text-xs"
                                            >
                                              <p className="text-foreground">{n.note}</p>
                                              <p className="mt-1 text-[10px] text-muted-foreground">
                                                {tlName} · {n.createdAt}
                                              </p>
                                            </div>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
