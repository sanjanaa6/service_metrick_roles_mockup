import { useState, useEffect } from "react";
import type { DateRange } from "react-day-picker";

import { DatePicker } from "./date-picker";
import { formatLocalDate, parseLocalDate } from "@/utils/date-functions";

type DateRangeFieldProps = {
  fromValue: string;
  toValue: string;
  onChange: (from: string, to: string) => void;
  placeholder?: string;
};

export function DateRangeField({
  fromValue,
  toValue,
  onChange,
  placeholder = "Select date range",
}: DateRangeFieldProps) {
  const [open, setOpen] = useState(false);

  // Local date range state
  const [localDateRange, setLocalDateRange] = useState<DateRange | undefined>();

  // Sync props → local state
  useEffect(() => {
    const from = parseLocalDate(fromValue);
    const to = parseLocalDate(toValue);

    // Only update if actual value changed (prevents looping)
    setLocalDateRange(from || to ? { from: from, to: to } : undefined);
  }, [fromValue, toValue]);

  // When user selects date
  const handleDateChange = (range: DateRange | undefined) => {
    setLocalDateRange(range);
    onChange(
      range?.from ? formatLocalDate(range.from) : "",
      range?.to ? formatLocalDate(range.to) : "",
    );
  };

  return (
    <DatePicker
      open={open}
      setOpen={setOpen}
      dateRange={localDateRange}
      onDateChange={handleDateChange}
      placeholder={placeholder}
    />
  );
}
