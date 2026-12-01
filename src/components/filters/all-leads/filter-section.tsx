import { useLeadFilters } from "@/hooks/use-lead-filters";
import { useState, useEffect } from "react";
import { DynamicFilter } from "../dynamic-filter";
import { filterConfig } from "./config";
import type { LeadFilters } from "@/types/filters";

const AllLeadsFilterSection = ({ onReset }: { onReset: () => void }) => {
  const { filters, updateFilters, resetFilters } = useLeadFilters();
  const [localFilters, setLocalFilters] = useState<Record<string, string>>({});

  useEffect(() => {
    setLocalFilters(filters as unknown as Record<string, string>);
  }, [filters]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters(localFilters as unknown as Partial<LeadFilters>);
  };

  const handleReset = () => {
    onReset();
    resetFilters();
  };

  return (
    <DynamicFilter
      title="Filters"
      subtitle="Add and apply your filters here"
      config={filterConfig}
      filters={localFilters}
      setFilters={setLocalFilters}
      onSubmit={handleSubmit}
      onReset={handleReset}
    />
  );
};

export default AllLeadsFilterSection;
