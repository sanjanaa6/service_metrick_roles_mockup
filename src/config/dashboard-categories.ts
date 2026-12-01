/**
 * Dashboard category options shown in the dropdown (user-facing).
 * "all" shows an overview across every module.
 */
export const DASHBOARD_CATEGORY_OPTIONS = [
  { value: "all", label: "All Modules" },
  { value: "dent", label: "Dent" },
  { value: "insurance", label: "Insurance" },
  { value: "emission", label: "Emission" },
  { value: "fc", label: "FC" },
  { value: "tyre", label: "Tyre" },
  { value: "battery", label: "Battery" },
  { value: "extended_warranty", label: "Extended Warranty" },
] as const;

export type DashboardCategory = (typeof DASHBOARD_CATEGORY_OPTIONS)[number]["value"];

/*
Legacy (kept commented for backdated linkage reference):

export const CATEGORIES_WITH_BACKDATED: DashboardCategory[] = [
  "insurance",
  "emission",
  "fc",
  "battery",
  "extended_warranty",
];

export function getBackdatedDashboardTitle(category: DashboardCategory): string {
  const titles: Record<DashboardCategory, string> = {
    all: "All Modules Backdated dashboard",
    dent: "Dent Backdated dashboard",
    insurance: "Insurance Backdated dashboard",
    emission: "Emission Backdated dashboard",
    fc: "FC Backdated dashboard",
    tyre: "Tyre Backdated dashboard",
    battery: "Battery Backdated dashboard",
    extended_warranty: "Extended Warranty Backdated dashboard",
  };
  return titles[category];
}
*/

/** Map backend submodule name (e.g. "Insurance") to dashboard category value */
export const SUBMODULE_NAME_TO_CATEGORY: Record<string, DashboardCategory> = {
  Insurance: "insurance",
  Dent: "dent",
  FC: "fc",
  Emission: "emission",
  Tyre: "tyre",
  Battery: "battery",
  "Extended Warranty": "extended_warranty",
};
