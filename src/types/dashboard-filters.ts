export interface DashboardFilters {
  selectedDateRange: string;
  startDate: string;
  endDate: string;
  branch: string;
  submodule: string;
  recommendation: string;
  staffType: "SA" | "Backend";
}

export interface DashboardMetricsPayload {
  branch?: string;
  sub_module?: number;
  created_from?: string;
  created_to?: string;
  recommendation?: string;
  backdated_qualified_from?: string;
  backdated_qualified_to?: string;
}
