import { useState, useEffect } from "react";
import type { DateRange } from "react-day-picker";

import { DatePicker } from "./date-picker";
import { formatLocalDate, parseLocalDate } from "@/utils/date-functions";

type InsuranceExpiryDateFilterSectionProps = {
  insuranceExpiryFrom: string;
  insuranceExpiryTo: string;
  onDateChange: (from: string, to: string) => void;
};

export default function InsuranceExpiryDateFilterSection({
  insuranceExpiryFrom,
  insuranceExpiryTo,
  onDateChange,
}: InsuranceExpiryDateFilterSectionProps) {
  const [open, setOpen] = useState(false);

  // Local date range state
  const [localDateRange, setLocalDateRange] = useState<DateRange | undefined>();

  // Sync props → local state
  useEffect(() => {
    const from = parseLocalDate(insuranceExpiryFrom);
    const to = parseLocalDate(insuranceExpiryTo);

    // Only update if actual value changed (prevents looping)
    setLocalDateRange(from || to ? { from: from, to: to } : undefined);
  }, [insuranceExpiryFrom, insuranceExpiryTo]);

  // When user selects date
  const handleInsuranceExpiryChange = (range: DateRange | undefined) => {
    setLocalDateRange(range);
    onDateChange(
      range?.from ? formatLocalDate(range.from) : "",
      range?.to ? formatLocalDate(range.to) : "",
    );
  };

  return (
    <DatePicker
      open={open}
      setOpen={setOpen}
      dateRange={localDateRange}
      onDateChange={handleInsuranceExpiryChange}
    />
  );
}
