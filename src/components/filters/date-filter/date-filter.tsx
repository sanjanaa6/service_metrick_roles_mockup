import getDateRange from "@/utils/get-date-range";
import { Calendar } from "lucide-react";
import CustomDateFilterSection from "./custom-date-filter";
import Dropdown from "@/components/dropdown";
import { useLeadFilters } from "@/hooks/use-lead-filters";

type UseFiltersReturn = {
  filters: Record<string, any>;
  updateFilters: (partial: Record<string, any>) => void;
};

export interface DateFilterProps {
  useFilters?: () => UseFiltersReturn;
  selectedDateRangeField?: string;
  startDateField?: string;
  endDateField?: string;
}

export function DateFilter({ 
  useFilters,
  selectedDateRangeField = "selectedDateRange",
  startDateField = "startDate",
  endDateField = "endDate",
}: DateFilterProps) {
  const defaultFilters = useLeadFilters();
  const filtersHook = useFilters ?? (() => defaultFilters);
  const { filters, updateFilters } = filtersHook();
  
  const selected = (filters as Record<string, any>)[selectedDateRangeField] || "today";

  const handleChange = (value: string) => {
    const update: Record<string, string> = {
      [selectedDateRangeField]: value,
    };

    if (value === "custom-date") {
      updateFilters(update);
      return;
    }

    if (value === "all-time") {
      update[startDateField] = "";
      update[endDateField] = "";
      updateFilters(update);
      return;
    }

    const range = getDateRange(value);
    if (range) {
      update[startDateField] = range.start;
      update[endDateField] = range.end;
    }
    updateFilters(update);
  };

  return (
    <>
      <Dropdown
        items={{
          today: "Today",
          "all-time": "All time",
          yesterday: "Yesterday",
          "this-week": "Last 7 days",
          "this-month": "This month",
          "last-month": "Last month",
          "custom-date": "Custom Date",
        }}
        value={selected}
        onChange={handleChange}
        placeholder="Select Date"
        icon={<Calendar />}
      />

      {selected === "custom-date" && (
        <CustomDateFilterSection 
          useFilters={filtersHook}
          startDateField={startDateField}
          endDateField={endDateField}
        />
      )}
    </>
  );
}

export default DateFilter;