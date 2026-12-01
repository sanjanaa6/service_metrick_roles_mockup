import type { DashboardFiltersState } from "@/store/dashboardSlice";

const VALID_CATEGORIES: DashboardFiltersState["category"][] = [
  "all",
  "dent",
  "tyre",
  "insurance",
  "emission",
  "fc",
  "battery",
  "extended_warranty",
];

const KEYS = {
  branch: "branch",
  category: "category",
  dateRangeKey: "dateRangeKey",
  startDate: "startDate",
  endDate: "endDate",
} as const;

/*
Legacy (kept commented for backdated linkage reference):

const KEYS = {
  ...
  insuranceExpiryFrom: "insuranceExpiryFrom",
  insuranceExpiryTo: "insuranceExpiryTo",
  fcExpiryFrom: "fcExpiryFrom",
  fcExpiryTo: "fcExpiryTo",
  emissionExpiryFrom: "emissionExpiryFrom",
  emissionExpiryTo: "emissionExpiryTo",
  batteryExpiryFrom: "batteryExpiryFrom",
  batteryExpiryTo: "batteryExpiryTo",
  extendedWarrantyExpiryFrom: "extendedWarrantyExpiryFrom",
  extendedWarrantyExpiryTo: "extendedWarrantyExpiryTo",
} as const;

dashboardFiltersToParams had category-specific serialization for these keys.
paramsToDashboardFilters had matching parsing and assignments.
*/

/** All dashboard URL param keys – use to clear stale params when syncing */
export const ALL_DASHBOARD_PARAM_KEYS = Object.values(KEYS);

export function dashboardFiltersToParams(f: DashboardFiltersState): URLSearchParams {
  const params = new URLSearchParams();
  if (f.branch) params.set(KEYS.branch, f.branch);
  if (f.category) params.set(KEYS.category, f.category);
  if (f.dateRangeKey) params.set(KEYS.dateRangeKey, f.dateRangeKey);
  if (f.startDate) params.set(KEYS.startDate, f.startDate);
  if (f.endDate) params.set(KEYS.endDate, f.endDate);
  return params;
}

export function paramsToDashboardFilters(params: URLSearchParams): Partial<DashboardFiltersState> {
  const branch = params.get(KEYS.branch) ?? undefined;
  const categoryParam = params.get(KEYS.category);
  const category = categoryParam && VALID_CATEGORIES.includes(categoryParam as DashboardFiltersState["category"])
    ? (categoryParam as DashboardFiltersState["category"])
    : undefined;
  const dateRangeKey = params.get(KEYS.dateRangeKey) ?? undefined;
  const startDate = params.get(KEYS.startDate) ?? undefined;
  const endDate = params.get(KEYS.endDate) ?? undefined;

  const out: Partial<DashboardFiltersState> = {};
  if (branch != null) out.branch = branch;
  if (category) out.category = category;
  if (dateRangeKey) out.dateRangeKey = dateRangeKey;
  if (startDate) out.startDate = startDate;
  if (endDate) out.endDate = endDate;
  return out;
}

/** True if URL has at least one dashboard filter param (so we should restore from URL) */
export function hasDashboardParams(params: URLSearchParams): boolean {
  return params.has(KEYS.branch) || params.has(KEYS.category);
}
