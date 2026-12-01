import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { BranchSubmoduleFilter } from "@/components/filters/branch-submodule-filter";
import { DateFilter } from "@/components/filters/date-filter/date-filter";

export function AnalyticsFilters() {
  const { filters, updateFilters } = useDashboardFilters();

  const handleBranchChange = (value: string) => updateFilters({ branch: value, submodule: "" });
  const handleSubmoduleChange = (value: string) => updateFilters({ submodule: value });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DateFilter useFilters={useDashboardFilters} />
      <BranchSubmoduleFilter
        branchValue={filters.branch}
        submoduleValue={filters.submodule}
        onBranchChange={handleBranchChange}
        onSubmoduleChange={handleSubmoduleChange}
      />
    </div>
  );
}