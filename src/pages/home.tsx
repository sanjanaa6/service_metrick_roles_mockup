import { useQuery } from "@tanstack/react-query";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { RevenueMetricsSection } from "@/components/dashboard/overview/revenue-metrics-section";
import { CapturedLeadOverviewSection } from "@/components/dashboard/overview/captured-lead-overview-section";
import { QualifiedLeadsStatusSection } from "@/components/dashboard/overview/qualified-leads-status-section";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { buildDashboardMetricsPayload } from "@/utils/dashboard-payload";
import { getRevenueMetrics } from "@/services/queries/getRevenueMetrics";
import { getCapturedLeadMetrics } from "@/services/queries/getCapturedLeadMetrics";
import { getQualifiedLeadMetrics } from "@/services/queries/getQualifiedLeadMetrics";

import { PageHeader } from "@/components/layout/page-header";

const HomePage = () => {
  const { filters } = useDashboardFilters();
  const payload = buildDashboardMetricsPayload(filters);

  const { data: revenueData, isPending: revenuePending } = useQuery({
    queryKey: ["revenueMetrics", payload],
    queryFn: () => getRevenueMetrics(payload),
    staleTime: 1000 * 60 * 2,
  });

  const { data: capturedData, isPending: capturedPending } = useQuery({
    queryKey: ["capturedLeadMetrics", payload],
    queryFn: () => getCapturedLeadMetrics(payload),
    staleTime: 1000 * 60 * 2,
  });

  const { data: qualifiedData, isPending: qualifiedPending } = useQuery({
    queryKey: ["qualifiedLeadMetrics", payload],
    queryFn: () => getQualifiedLeadMetrics(payload),
    staleTime: 1000 * 60 * 2,
  });

  const isPending = revenuePending || capturedPending || qualifiedPending;

  return (
    <>
      <PageHeader>
        <div>
          <h1 className="text-[25px] font-semibold text-foreground tracking-tight mt-2">
            Service Metrik Dashboard
          </h1>
          <p className="text-[16px] text-muted-foreground mt-0.2">
            Monitor and manage your business metrics
          </p>
        </div>
        <div className="shrink-0 flex flex-row gap-3">
          <DashboardFilters />
        </div>
      </PageHeader>

      <div className="flex flex-col gap-10 px-6 py-6">
        <RevenueMetricsSection data={revenueData} isPending={isPending} />
        <CapturedLeadOverviewSection
          data={capturedData}
          isPending={isPending}
        />
        <QualifiedLeadsStatusSection
          data={qualifiedData}
          isPending={isPending}
        />
      </div>
    </>
  );
};

export default HomePage;
