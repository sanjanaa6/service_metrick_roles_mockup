import { useQuery } from "@tanstack/react-query";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { useRevenueTrendFilters } from "@/hooks/use-revenue-trend-filters";
import { useLeadSummaryFilters } from "@/hooks/use-lead-summary-filters";
import { buildDashboardMetricsPayload } from "@/utils/dashboard-payload";
import { getRevenueMetrics } from "@/services/queries/getRevenueMetrics";
import { getConversionAnalytics } from "@/services/queries/getConversionAnalytics";
import {
  getRevenueTrend,
  mapRevenueTrendToChartData,
} from "@/services/queries/getRevenueTrend";
import { getLeadTable } from "@/services/queries/getLeadTable";
import type { StaffType } from "@/services/queries/getLeadTable";
import {
  mapLeadTableResponseToSaRows,
  mapLeadTableResponseToBackendRows,
} from "@/components/analytics/lead-summary-table/mappers";
import { AnalyticsPageHeader } from "@/components/analytics/analytics-page-header";
import { RevenueTrendChart } from "@/components/analytics/charts/revenue-trend-chart";
import { RevenueByModuleChart } from "@/components/analytics/charts/revenue-by-module-chart";
import { LeadSourceDistributionChart } from "@/components/analytics/charts/lead-source-distribution-chart";
import { BranchConversionChart } from "@/components/analytics/charts/branch-conversion-chart";
import { ConversionByModuleChart } from "@/components/analytics/charts/conversion-by-module-chart";
import { AnalyticsLeadSummaryTable } from "@/components/analytics/lead-summary-table/analytics-lead-summary-table";

const ANALYTICS_STALE_TIME_MS = 1000 * 60 * 2;

const AnalyticsPage = () => {
  const { filters } = useDashboardFilters();
  const {
    type,
    setType,
    payload: revenueTrendPayload,
  } = useRevenueTrendFilters();
  const { filters: summaryFilters, updateFilters: updateSummaryFilters, resetFilters: resetSummaryFilters } = useLeadSummaryFilters();
  const payload = buildDashboardMetricsPayload(filters);

  const leadTablePayload = {
    start_date: summaryFilters.tableStartDate,
    end_date: summaryFilters.tableEndDate,
    staff_type: summaryFilters.tableStaffType as StaffType,
    branch: summaryFilters.tableBranch ? parseInt(summaryFilters.tableBranch, 10) : undefined,
  };

  const { data: leadTableData, isPending: leadTablePending } = useQuery({
    queryKey: ["leadTable", leadTablePayload],
    queryFn: () => getLeadTable(leadTablePayload),
    staleTime: ANALYTICS_STALE_TIME_MS,
  });

  const saRows = leadTableData
    ? mapLeadTableResponseToSaRows(leadTableData)
    : undefined;

  const backendRows = leadTableData
    ? mapLeadTableResponseToBackendRows(leadTableData)
    : undefined;

  const { data: revenueData, isPending: revenuePending } = useQuery({
    queryKey: ["revenueMetrics", payload],
    queryFn: () => getRevenueMetrics(payload),
    staleTime: ANALYTICS_STALE_TIME_MS,
  });

  const { data: conversionData, isPending: conversionPending } = useQuery({
    queryKey: ["conversionAnalytics", payload],
    queryFn: () => getConversionAnalytics(payload),
    staleTime: ANALYTICS_STALE_TIME_MS,
  });

  const { data: revenueTrendData, isPending: revenueTrendPending } = useQuery({
    queryKey: ["revenueTrend", revenueTrendPayload],
    queryFn: () => getRevenueTrend(revenueTrendPayload),
    staleTime: 1000 * 60 * 2,
  });

  const chartData = revenueTrendData?.data
    ? mapRevenueTrendToChartData(revenueTrendData.data, type)
    : undefined;

  return (
    <>
      <AnalyticsPageHeader />

      <div className="flex flex-col gap-10 px-6 py-6">
        {/* Row 1: Revenue Trend + Revenue by Module */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RevenueTrendChart
            chartData={chartData}
            type={type}
            onTypeChange={setType}
            isPending={revenueTrendPending}
          />
          <RevenueByModuleChart
            moduleRevenueData={revenueData?.revenue_by_module}
            isPending={revenuePending}
          />
        </div>

        {/* Row 2: Lead Source Distribution + Branch Conversion */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LeadSourceDistributionChart
            conversionRates={conversionData?.conversionRates}
            isPending={conversionPending}
          />
          <BranchConversionChart
            branchConversionData={conversionData?.conversionsByBranch}
            isPending={conversionPending}
          />
        </div>

        {/* Row 3: Conversion by Module */}
        <div className="grid grid-cols-1 gap-6">
          <ConversionByModuleChart
            moduleConversionData={conversionData?.moduleWise}
            isPending={conversionPending}
          />
        </div>

        {/* Row 4: Lead Summary Table */}
        <div className="grid grid-cols-1 gap-6">
          <AnalyticsLeadSummaryTable
            saRows={saRows}
            backendRows={backendRows}
            staffType={summaryFilters.tableStaffType}
            branchId={summaryFilters.tableBranch ? parseInt(summaryFilters.tableBranch, 10) : undefined}
            selectedDateRange={summaryFilters.tableSelectedDateRange}
            startDate={summaryFilters.tableStartDate}
            endDate={summaryFilters.tableEndDate}
            onStaffTypeChange={(staffType) => updateSummaryFilters({ tableStaffType: staffType })}
            onBranchChange={(branchId) =>
              updateSummaryFilters({ tableBranch: branchId?.toString() ?? "" })
            }
            onDateFilterChange={(dateFilters) => updateSummaryFilters(dateFilters)}
            onReset={resetSummaryFilters}
            isPending={leadTablePending}
          />
        </div>
      </div>
    </>
  );
};

export default AnalyticsPage;
