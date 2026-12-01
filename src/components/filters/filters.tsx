import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { FilterConfig, FilterField, FilterOption } from "./config/types";
import { FilterIcon, Loader2 } from "lucide-react";
import { DateRangeField } from "./date-filter/date-range-field";
import { SingleDatePicker } from "./date-filter/single-date-picker";
import { DateWithPresetsField } from "./date-with-presets-field";
import { useEffect, useRef, useState } from "react";
import CreateView from "@/components/views/create-view";
import { isAxiosError } from "axios";

// CreateView component is provided via separate file and imported below.

export type FilterProps = {
  title: string;
  subtitle: string;
  icon?: React.ReactNode;
  filters: Record<string, string>;
  setFilters: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  applyFilters?: () => void;
  config: FilterConfig;
  hideCreateViewAndReset?: boolean;
  disabled?: boolean;
  applyDisabled?: boolean;
  submitAsync?: (e: React.FormEvent) => Promise<boolean>;
  onOpen?: () => void;
};

// Render a single field based on its type
const FilterFieldComponent = ({
  field,
  value,
  onChange,
  filters,
  setFilters,
}: {
  field: FilterField & {
    options?: { key: string; value: string }[];
    isPending?: boolean;
  };
  value: string;
  onChange: (value: string) => void;
  filters: Record<string, string>;
  setFilters: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) => {
  // Single date field
  if (field.type === "date") {
    return (
      <SingleDatePicker
        value={value ?? ""}
        onChange={onChange}
        placeholder={field.placeholder}
        required={field.required}
      />
    );
  }

  // Date range field - uses base name to create {name}From and {name}To fields
  if (field.type === "date-range") {
    const fromFieldName = `${field.name}From`;
    const toFieldName = `${field.name}To`;

    return (
      <DateRangeField
        fromValue={filters[fromFieldName] ?? ""}
        toValue={filters[toFieldName] ?? ""}
        onChange={(from, to) => {
          setFilters((prev) => ({
            ...prev,
            [fromFieldName]: from,
            [toFieldName]: to,
          }));
        }}
        placeholder={field.placeholder}
      />
    );
  }

  // Date with presets field - combines preset dropdown with optional custom date picker
  if (field.type === "date-with-presets") {
    return (
      <DateWithPresetsField
        name={field.name}
        filters={filters}
        setFilters={setFilters}
        placeholder={field.placeholder}
        inclusiveEnd={field.inclusiveEnd}
      />
    );
  }

  if (field.type === "textarea") {
    return (
      <Textarea
        placeholder={field.placeholder}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[100px]"
      />
    );
  }

  if (field.type === "number") {
    return (
      <Input
        type="number"
        step="0.01"
        placeholder={field.placeholder}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
      />
    );
  }

  // Default: select dropdown
  return (
    <Select
      disabled={field.isPending}
      value={value ?? ""}
      onValueChange={onChange}
    >
      <SelectTrigger className="w-full">
        {field.isPending ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-muted-foreground">Loading...</span>
          </div>
        ) : (
          <SelectValue placeholder={field.placeholder} />
        )}
      </SelectTrigger>

      <SelectContent>
        <div
          className="cursor-pointer px-2 py-1.5 text-sm hover:bg-accent rounded-sm"
          onClick={() => onChange("")}
        >
          Reset
        </div>
        <div className="h-px bg-muted my-1" />
        {field.options?.map((opt) => (
          <SelectItem key={opt.key} value={opt.key}>
            {opt.value}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export function Filter({
  title,
  subtitle,
  icon,
  filters,
  setFilters,
  onSubmit,
  onReset,
  applyFilters,
  config,
  hideCreateViewAndReset,
  disabled,
  applyDisabled,
  submitAsync,
  onOpen,
}: FilterProps) {
  // Build options map from all fields for showIf evaluation
  const optionsMap = config.fields.reduce<Record<string, FilterOption[]>>(
    (acc, field) => {
      if (field.options && field.options.length > 0) {
        acc[field.name] = field.options;
      }
      return acc;
    },
    {},
  );

  // Filter visible fields
  const visibleFields = config.fields.filter(
    (field) => !field.showIf || field.showIf(filters, optionsMap),
  );

  // Track previously visible fields to detect when fields become hidden
  const prevVisibleFieldNamesRef = useRef<string[]>([]);

  useEffect(() => {
    const currentVisibleNames = visibleFields.map((f) => f.name);
    const previousVisibleNames = prevVisibleFieldNamesRef.current;

    // Find fields that were previously visible but are now hidden
    const hiddenFieldNames = previousVisibleNames.filter(
      (name) => !currentVisibleNames.includes(name),
    );

    // Clear values of hidden fields
    if (hiddenFieldNames.length > 0) {
      setFilters((prev) => {
        const cleared = { ...prev };
        hiddenFieldNames.forEach((fieldName) => {
          const field = config.fields.find((f) => f.name === fieldName);
          if (field) {
            if (field.type === "date-range") {
              // Clear date range fields (from and to)
              cleared[`${fieldName}From`] = "";
              cleared[`${fieldName}To`] = "";
            } else if (field.type === "date-with-presets") {
              // Clear date-with-presets fields (preset, from, and to)
              cleared[`${fieldName}Preset`] = "";
              cleared[`${fieldName}From`] = "";
              cleared[`${fieldName}To`] = "";
            } else {
              // Clear regular fields
              cleared[fieldName] = "";
            }
          }
        });
        return cleared;
      });
    }

    // Update the ref with current visible fields for next comparison
    prevVisibleFieldNamesRef.current = currentVisibleNames;
  }, [visibleFields, config.fields, setFilters]);

  // Determine grid columns based on config.columns and screen size
  // Responsive: mobile always 1 column, sm+ uses config
  const getGridCols = () => {
    switch (config.columns) {
      case 1:
        return "grid-cols-1";
      case 2:
        return "grid-cols-1 sm:grid-cols-2";
      case 3:
        return "grid-cols-1 sm:grid-cols-3";
      case 4:
        return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
      default:
        return "grid-cols-1 sm:grid-cols-2";
    }
  };

  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const inFlight = useRef(false);

  const isDisabled = typeof disabled !== 'undefined' ? disabled : false;

  const handleOpenChange = (open: boolean) => {
    if (inFlight.current) return;
    setSaveError("");
    if (open) onOpen?.();
    setIsOpen(open);
  };

  const handleAsyncSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!submitAsync || isDisabled || applyDisabled || inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setSaveError("");
    try {
      if (await submitAsync(event)) setIsOpen(false);
    } catch (failure) {
      const reason = isAxiosError<{ message?: string }>(failure)
        ? failure.response?.data?.message ?? failure.message
        : failure instanceof Error ? failure.message : null;
      setSaveError(reason || "Could not save these changes. Please try again.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          disabled={isDisabled}
          className="bg-white text-slate-700 border-slate-200 shadow-sm hover:bg-slate-50 gap-2 font-semibold h-9 rounded-md px-4"
        >
          {title}
          {icon ?? <FilterIcon size={15} className="text-slate-500" />}
        </Button>
      </DialogTrigger>

      <DialogContent className="relative sm:max-w-[700px] fixed top-30 left-30 translate-x-0 translate-y-0 right-auto">
        <form onSubmit={submitAsync ? handleAsyncSubmit : onSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{subtitle}</DialogDescription>
          </DialogHeader>
          {!hideCreateViewAndReset && (
            <div className="absolute top-10 right-10">
              <CreateView
                filters={filters}
                onApply={() => {
                  if (typeof (applyFilters as any) === "function") {
                    applyFilters?.();
                  } else {
                    try {
                      onSubmit({
                        preventDefault: () => {},
                      } as unknown as React.FormEvent);
                    } catch (err) {
                      console.error("Failed to apply filters", err);
                    }
                  }
                  setIsOpen(false);
                }}
              />
            </div>
          )}

          {/* CSS Grid with auto-flow - fields automatically wrap to next row */}
          <div inert={saving} className={`grid ${getGridCols()} gap-6 py-8 auto-rows-auto`}>
            {visibleFields.map((field) => {
              const colSpan = field.colSpan || 1;
              const maxColSpan = config.columns;
              const actualColSpan = Math.min(colSpan, maxColSpan);
              const colSpanClass =
                actualColSpan === 1
                  ? "col-span-1"
                  : actualColSpan === 2
                    ? "sm:col-span-2"
                    : actualColSpan === 3
                      ? "sm:col-span-3"
                      : actualColSpan === 4
                        ? "sm:col-span-4"
                        : "col-span-1";
              return (
                <div key={field.name} className={`grid gap-2 ${colSpanClass}`}>
                  <Label>{field.label}</Label>
                  <FilterFieldComponent
                    field={field}
                    value={filters[field.name] ?? ""}
                    onChange={(value) =>
                      setFilters((prev) => ({
                        ...prev,
                        [field.name]: value,
                      }))
                    }
                    filters={filters}
                    setFilters={setFilters}
                  />
                </div>
              );
            })}
          </div>

          {saveError && <p role="alert" className="mb-3 text-sm text-destructive">{saveError}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving}>Cancel</Button>
            </DialogClose>
            {!hideCreateViewAndReset && (
              <DialogClose asChild>
                <Button
                  variant="destructiveOutline"
                  type="button"
                  onClick={onReset}
                >
                  Reset All
                </Button>
              </DialogClose>
            )}
            {submitAsync ? (
              <Button type="submit" disabled={isDisabled || applyDisabled || saving}>Apply</Button>
            ) : (
              <DialogClose asChild>
                <Button type="submit" disabled={isDisabled}>Apply</Button>
              </DialogClose>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
