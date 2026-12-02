import { Target, Zap, LockKeyhole, CircleCheckBig } from "lucide-react";
import { DashboardStatCard } from "../cards/dashboard-stat-card";
import { LeadConversionStagesCard } from "../cards/lead-conversion-stages-card";
import type { CapturedLeadMetricsResponse } from "@/services/queries/getCapturedLeadMetrics";

export interface CapturedLeadOverviewProps {
  data?: CapturedLeadMetricsResponse | null;
  isPending?: boolean;
}

export function CapturedLeadOverviewSection({
  data,
  isPending,
}: CapturedLeadOverviewProps) {
  const totalLeads = data?.total ?? 0;
  const qualifiedLeads = data?.qualified ?? 0;
  const convertedLeads = data?.converted ?? 0;
  const coldLeads = data?.cold ?? 0;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">
          Captured Lead Overview
        </h2>
        <p className="text-sm text-muted-foreground">
          Monitor lead acquisition and qualification status
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Column 1: Total Leads + Cold Leads */}
        <div className="flex flex-col gap-4">
          <DashboardStatCard
            label="Total Leads"
            value={totalLeads}
            icon={Target}
            trendValue={data?.vsLastMonth?.total ?? null}
            isPending={isPending}
            variant="gradient"
            gradientClass="bg-gradient-to-br from-indigo-600 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-200/50"
            className="flex-1"
          />
          <DashboardStatCard
            label="Cold Leads"
            value={coldLeads}
            icon={LockKeyhole}
            iconBgClass="bg-blue-100 dark:bg-blue-900/40"
            iconColorClass="text-blue-600"
            trendValue={data?.vsLastMonth?.cold ?? null}
            progressPercent={
              totalLeads > 0
                ? (coldLeads / totalLeads) * 100
                : 0
            }
            progressBarClass="bg-gradient-to-r from-blue-500 to-blue-400"
            isPending={isPending}
            className="flex-1"
          />
        </div>

        {/* Column 2: Qualified Leads + Converted */}
        <div className="flex flex-col gap-4">
          <DashboardStatCard
            label="Qualified Leads"
            value={qualifiedLeads}
            icon={Zap}
            trendValue={data?.vsLastMonth?.qualified ?? null}
            progressPercent={
              totalLeads > 0 ? (qualifiedLeads / totalLeads) * 100 : 0
            }
            progressBarClass="bg-gradient-to-r from-amber-500 to-amber-400"
            isPending={isPending}
            iconBgClass="bg-amber-100 dark:bg-amber-900/40"
            iconColorClass="text-amber-600"
            className="flex-1"
          />
          <DashboardStatCard
            label="Converted"
            value={convertedLeads}
            icon={CircleCheckBig}
            iconBgClass="bg-emerald-100 dark:bg-emerald-900/40"
            iconColorClass="text-emerald-600"
            trendValue={data?.vsLastMonth?.converted ?? null}
            progressPercent={
              totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0
            }
            progressBarClass="bg-gradient-to-r from-emerald-500 to-emerald-400"
            isPending={isPending}
            className="flex-1"
          />
        </div>

        {/* Column 3: Lead Conversion Stages chart */}
        <LeadConversionStagesCard
          totalLeads={totalLeads}
          qualifiedLeads={qualifiedLeads}
          convertedLeads={convertedLeads}
          isPending={isPending}
        />
      </div>
    </section>
  );
}
