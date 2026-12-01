import { useState, useEffect } from "react";
import type { DateRange } from "react-day-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from "./date-filter/date-picker";
import { formatLocalDate, parseLocalDate } from "@/utils/date-functions";
import getDateRange from "@/utils/get-date-range";

export const datePresets: Record<string, string> = {
  today: "Today",
  yesterday: "Yesterday",
  "this-week": "Last 7 days",
  "this-month": "This month",
  "last-month": "Last month",
  "next-30-days": "Next 30 days",
  "next-month": "Next month",
  "custom-date": "Custom Date",
  "all-time": "All time",
};

type DateWithPresetsFieldProps = {
  name: string;
  filters: Record<string, string>;
  setFilters: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  placeholder?: string;
  inclusiveEnd?: boolean;
};

export function DateWithPresetsField({
  name,
  filters,
  setFilters,
  placeholder = "Select date filter",
  inclusiveEnd,
}: DateWithPresetsFieldProps) {
  const presetField = `${name}Preset`;
  const fromField = `${name}From`;
  const toField = `${name}To`;

  const currentPreset = filters[presetField] || "";
  const fromValue = filters[fromField] || "";
  const toValue = filters[toField] || "";

  const [open, setOpen] = useState(false);
  const [localDateRange, setLocalDateRange] = useState<DateRange | undefined>();

  // Sync props to local state for custom date picker
  useEffect(() => {
    const from = parseLocalDate(fromValue);
    const to = parseLocalDate(toValue);
    setLocalDateRange(from || to ? { from, to } : undefined);
  }, [fromValue, toValue]);

  const handlePresetChange = (preset: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      next[presetField] = preset;

      if (preset === "custom-date") {
        // Keep existing dates or clear them for custom selection
        if (!next[fromField]) {
          next[fromField] = "";
          next[toField] = "";
        }
      } else if (preset === "all-time") {
        next[fromField] = "";
        next[toField] = "";
      } else {
        // Calculate dates from preset
        const range = getDateRange(preset, { inclusiveEnd });
        if (range) {
          next[fromField] = range.start;
          next[toField] = range.end;
        }
      }

      return next;
    });
  };

  const handleCustomDateChange = (range: DateRange | undefined) => {
    setLocalDateRange(range);
    setFilters((prev) => ({
      ...prev,
      [fromField]: range?.from ? formatLocalDate(range.from) : "",
      [toField]: range?.to ? formatLocalDate(range.to) : "",
    }));
  };

  return (
    <div className="space-y-2">
      <Select value={currentPreset} onValueChange={handlePresetChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(datePresets).map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Show date picker for custom dates */}
      {currentPreset === "custom-date" && (
        <DatePicker
          open={open}
          setOpen={setOpen}
          dateRange={localDateRange}
          onDateChange={handleCustomDateChange}
          placeholder="Select date range"
        />
      )}
    </div>
  );
}
