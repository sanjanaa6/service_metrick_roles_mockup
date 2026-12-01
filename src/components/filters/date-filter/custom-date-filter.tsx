import { useState, useEffect } from "react";
import type { DateRange } from "react-day-picker";

import { DatePicker } from "./date-picker";
import { useLeadFilters } from "@/hooks/use-lead-filters";
import { formatLocalDate, parseLocalDate } from "@/utils/date-functions";

type UseFiltersReturn = {
  filters: Record<string, any>;
  updateFilters: (partial: Record<string, any>) => void;
};

export type CustomDateFilterProps = {
  useFilters?: () => UseFiltersReturn;
  startDateField?: string;
  endDateField?: string;
};

const addOneDay = (date: Date): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + 1);
  return d;
};

export default function CustomDateFilterSection({ 
  useFilters,
  startDateField = "startDate",
  endDateField = "endDate",
}: CustomDateFilterProps) {
  const defaultFilters = useLeadFilters();
  const filtersHook = useFilters ?? (() => defaultFilters);
  const { filters, updateFilters } = filtersHook();

  const startDate = (filters as Record<string, any>)[startDateField];
  const endDate = (filters as Record<string, any>)[endDateField];

  const [open, setOpen] = useState(false);

  const [localDateRange, setLocalDateRange] = useState<DateRange | undefined>();

  useEffect(() => {
    const from = parseLocalDate(startDate);
    const to = parseLocalDate(endDate);

    let displayTo = to;
    if (to) {
        const dayBefore = new Date(to);
        dayBefore.setDate(dayBefore.getDate() - 1);
        displayTo = dayBefore;
    }
    
    setLocalDateRange(from || displayTo ? { from: from, to: displayTo } : undefined);
  }, [startDate, endDate]);

  const handleDateChange = (range: DateRange | undefined) => {
    setLocalDateRange(range);

    const formattedStartDate = range?.from ? formatLocalDate(range.from) : "";
    
    let formattedEndDate = "";
    if (range?.to) {
        const oneDayAhead = addOneDay(range.to);
        formattedEndDate = formatLocalDate(oneDayAhead);
    }

    updateFilters({
      [startDateField]: formattedStartDate,
      [endDateField]: formattedEndDate,
    });
  };

  return (
    <DatePicker
      open={open}
      setOpen={setOpen}
      dateRange={localDateRange}
      onDateChange={handleDateChange}
    />
  );
}
