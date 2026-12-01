"use client";
import { Calendar1Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { type DateRange } from "react-day-picker";

type DatePickerProps = {
  open?: boolean;
  setOpen?: (open: boolean) => void;
  dateRange?: DateRange;
  onDateChange: (range: DateRange | undefined) => void;
  placeholder?: string;
};

export function DatePicker({
  open,
  setOpen,
  dateRange,
  onDateChange,
  placeholder = "Select date",
}: DatePickerProps) {
  return (
    <div className="flex flex-col gap-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            id="date"
            className="w-auto justify-between font-normal items-center"
          >
            {dateRange?.from && dateRange?.to ? (
              <>
                {dateRange.from.toLocaleDateString("en-US", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                →{" "}
                {dateRange.to.toLocaleDateString("en-US", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </>
            ) : (
              placeholder
            )}

            <Calendar1Icon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="range"
            captionLayout="dropdown"
            defaultMonth={dateRange?.from}
            selected={dateRange}
            onSelect={onDateChange}
            className="rounded-lg border shadow-sm"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
