import type {
  DashboardFilters,
  DashboardMetricsPayload,
} from "@/types/dashboard-filters";
import { lastSelectedDay } from "./date-functions";

export function buildDashboardMetricsPayload(
  filters: DashboardFilters,
): DashboardMetricsPayload {
  const isBackdated = filters.recommendation === "backdated";

  return {
    branch: filters.branch || undefined,
    sub_module: filters.submodule ? parseInt(filters.submodule, 10) : undefined,
    recommendation: filters.recommendation || undefined,
    created_from: isBackdated ? undefined : filters.startDate || undefined,
    created_to: isBackdated ? undefined : filters.endDate || undefined,
    backdated_qualified_from: isBackdated ? filters.startDate || undefined : undefined,
    // hot_marked_at is a DATE and the backdated endpoint compares it inclusively.
    backdated_qualified_to: isBackdated ? lastSelectedDay(filters.endDate) : undefined,
  };
}
