"use client";

import { Calendar1Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format, parseISO } from "date-fns";

interface SingleDatePickerProps {
  value: string;
  onChange: (date: string) => void;
  disabled?: boolean;
  placeholder?: string;
  required?: boolean;
}

export function SingleDatePicker({
  value,
  onChange,
  disabled = false,
  placeholder = "Select date",
  required = false,
}: SingleDatePickerProps) {
  const date = value && value !== "—" ? parseISO(value + "T00:00:00") : undefined;
  const isEmpty = !value || value === "—";

  const handleSelect = (selectedDate: Date | undefined) => {
    if (selectedDate) {
      onChange(format(selectedDate, "yyyy-MM-dd"));
    } else {
      onChange("");
    }
  };

  const displayValue = date
    ? date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : placeholder;

  const currentYear = new Date().getFullYear();
  const startMonth = new Date(currentYear - 10, 0);
  const endMonth = new Date(currentYear + 10, 11);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={`w-full justify-start px-0 border-0 border-b rounded-none shadow-none font-medium
            ${required && isEmpty
              ? "border-red-400 text-red-500"
              : "border-gray-300"
            }`}
          disabled={disabled}
        >
          <Calendar1Icon className="mr-2 h-4 w-4 text-gray-500" />
          {required && isEmpty ? (
            <span className="text-red-400">{displayValue} *</span>
          ) : (
            displayValue
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          startMonth={startMonth}
          endMonth={endMonth}
          selected={date}
          onSelect={handleSelect}
          defaultMonth={date || new Date()}
          className="rounded-lg border shadow-sm"
        />
      </PopoverContent>
    </Popover>
  );
}
