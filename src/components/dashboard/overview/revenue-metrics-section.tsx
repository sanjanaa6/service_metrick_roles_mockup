import { RevenueProgressCard } from "../cards/revenue-progress-card";
import { RevenueByModuleCard } from "../cards/revenue-by-module-card";
import { DashboardStatCard } from "../cards/dashboard-stat-card";
import { IndianRupee } from "lucide-react";
import type { RevenueMetricsResponse } from "@/services/queries/getRevenueMetrics";
import {
  transformRevenueByModule,
  type NormalizedRevenueData,
} from "@/utils/revenue-data";
import { formatINR } from "@/utils/format-utils";

export interface RevenueMetricsSectionProps {
  data?: RevenueMetricsResponse | null;
  isPending?: boolean;
}

export function RevenueMetricsSection({
  data,
  isPending,
}: RevenueMetricsSectionProps) {
  const totalRevenue = data?.total_revenue !== undefined
    ? formatINR(data.total_revenue)
    : "—";
  const qualifiedRevenue = data?.qualified_revenue ?? 0;
  const generatedRevenue = data?.total_revenue ?? 0;
  const saRevenue = data?.sa_revenue !== undefined
    ? formatINR(data.sa_revenue)
    : "—";
  const backendRevenue = data?.backend_revenue !== undefined
    ? formatINR(data.backend_revenue)
    : "—";

  const moduleRevenueData: NormalizedRevenueData[] = data?.revenue_by_module
    ? transformRevenueByModule(data.revenue_by_module)
    : [];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-foreground">
          Revenue Metrics
        </h2>
        <p className="text-sm text-muted-foreground">
          Track your revenue performance and conversion rates
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Column 1: Total Revenue + SA & Backend stacked */}
        <div className="flex flex-col gap-4 h-full">
          <DashboardStatCard
            label="Total Revenue"
            value={totalRevenue}
            icon={IndianRupee}
            trendValue={data?.vsLastMonth?.total_revenue ?? null}
            variant="gradient"
            gradientClass="bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-600 shadow-lg shadow-emerald-200/50"
            iconBgClass="bg-white/20 backdrop-blur-sm"
            iconColorClass="text-white"
            isPending={isPending}
            className="h-[230px]"
          />
          <div className="grid grid-cols-2 gap-4 flex-1">
            <DashboardStatCard
              label="SA Revenue"
              value={saRevenue}
              trendValue={data?.vsLastMonth?.sa_revenue ?? null}
              isPending={isPending}
              variant="default"
              labelClass="text-emerald-600 dark:text-emerald-400"
              className="bg-linear-to-br from-emerald-50 to-card dark:from-emerald-950/20 dark:to-card h-full"
            />
            <DashboardStatCard
              label="Backend Revenue"
              value={backendRevenue}
              trendValue={data?.vsLastMonth?.backend_revenue ?? null}
              isPending={isPending}
              variant="default"
              labelClass="text-emerald-600 dark:text-emerald-400"
              className="bg-linear-to-br from-emerald-50 to-card dark:from-emerald-950/20 dark:to-card h-full"
            />
          </div>
        </div>

        {/* Column 2: Revenue Progress */}
        <RevenueProgressCard
          qualifiedRevenue={qualifiedRevenue}
          generatedRevenue={generatedRevenue}
          isPending={isPending}
        />

        {/* Column 3: Revenue by Module */}
        <RevenueByModuleCard
          moduleRevenueData={moduleRevenueData}
          isPending={isPending}
        />
      </div>
    </section>
  );
}
