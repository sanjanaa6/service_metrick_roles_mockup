import { createUseFilters } from "./create-use-filters";
import { DashboardFiltersSchema, DASHBOARD_PRESET_MAPPING } from "./configs/dashboard-filters-config";
import type { DashboardFilters } from "@/types/dashboard-filters";

export const useDashboardFilters = createUseFilters<DashboardFilters>({
  presetMapping: DASHBOARD_PRESET_MAPPING,
  schema: DashboardFiltersSchema,
});