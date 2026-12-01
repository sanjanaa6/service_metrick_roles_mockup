import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { BranchSubmoduleFilter } from "@/components/filters/branch-submodule-filter";
import { DateFilter } from "@/components/filters/date-filter/date-filter";
import { SelectField } from "@/components/filters/select-field";

export function DashboardFilters() {
  const { filters, updateFilters } = useDashboardFilters();

  const handleBranchChange = (value: string) => updateFilters({ branch: value, submodule: "" });
  const handleSubmoduleChange = (value: string) => updateFilters({ submodule: value });
  const handleRecommendationChange = (value: string) => updateFilters({ recommendation: value });

  return (
    <div className="flex flex-wrap items-center gap-15">
      <div className="flex flex-wrap items-center gap-3">
        <DateFilter useFilters={useDashboardFilters} />
        <BranchSubmoduleFilter
          branchValue={filters.branch}
          submoduleValue={filters.submodule}
          onBranchChange={handleBranchChange}
          onSubmoduleChange={handleSubmoduleChange}
        />
        <SelectField
          options={[
            { key: "live", value: "Live" },
            { key: "backdated", value: "Backdated" },
          ]}
          value={filters.recommendation}
          onChange={handleRecommendationChange}
          placeholder="Recommendation"
          className="w-40"
          disabled={!filters.submodule}
        />
      </div>
    </div>
  );
}