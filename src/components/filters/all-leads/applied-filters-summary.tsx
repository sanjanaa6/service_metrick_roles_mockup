import { useMemo, useRef } from "react";
import { useQueries } from "@tanstack/react-query";
import { IconX } from "@tabler/icons-react";
import { useLeadFilters } from "@/hooks/use-lead-filters";
import type { LeadFilters } from "@/types/filters";
import { filterConfig } from "./config";
import { datePresets } from "../date-with-presets-field";
import type { FilterOption } from "../config/types";

type AppliedFilter = {
  /** Field name, used as the React key */
  name: string;
  label: string;
  display: string;
  /** Filter keys this chip clears — three for date fields, one otherwise */
  clearKeys: string[];
};

/**
 * Removable chips showing the filters currently applied on the All Leads page.
 *
 * Driven entirely by `filterConfig`, so any filter added there appears here
 * without further work. Removing one chip leaves every other filter in place.
 */
export const AppliedFiltersSummary = () => {
  const { filters, updateFilters } = useLeadFilters();
  const values = filters as unknown as Record<string, string>;

  const dynamicFields = useMemo(
    () => filterConfig.fields.filter((field) => field.queryConfig),
    [],
  );

  // Branch, submodule and branch-pic labels are fetched rather than hardcoded.
  // These reuse DynamicFilter's query keys, so React Query serves them from
  // cache when the filter panel has already loaded them.
  const queries = useQueries({
    queries: dynamicFields.map((field) => {
      const { queryKey, queryFn, dependencies, enabled } = field.queryConfig!;
      return {
        queryKey: [queryKey, ...dependencies.map((dep) => values[dep])],
        queryFn: () => queryFn(values),
        enabled: enabled
          ? enabled(values)
          : dependencies.every((dep) => !!values[dep]),
      };
    }),
  });

  // Remembers labels we have already resolved. A fetched option list goes away
  // once its parent filter is cleared — removing the Branch chip disables the
  // submodule query — and without this the submodule chip would fall back to
  // showing a raw id.
  const labelCache = useRef<Record<string, string>>({});

  const optionsByField = useMemo(() => {
    const map: Record<string, FilterOption[]> = {};

    filterConfig.fields.forEach((field) => {
      if (!field.queryConfig) map[field.name] = field.options ?? [];
    });

    dynamicFields.forEach((field, index) => {
      map[field.name] = (queries[index]?.data as FilterOption[]) ?? [];
    });

    return map;
  }, [dynamicFields, queries]);

  const appliedFilters = useMemo(() => {
    const applied: AppliedFilter[] = [];

    filterConfig.fields.forEach((field) => {
      // Date fields store a preset plus a from/to pair rather than one value
      if (field.type === "date-with-presets") {
        const presetKey = `${field.name}Preset`;
        const fromKey = `${field.name}From`;
        const toKey = `${field.name}To`;
        const preset = values[presetKey];
        const from = values[fromKey];
        const to = values[toKey];

        if (!preset && !from && !to) return;

        // A custom range is more useful shown as the dates themselves than as
        // the label "Custom Date". Every other preset gets its human label from
        // `datePresets`, the same map the filter panel's dropdown renders from —
        // without it a chip would read the raw key, e.g. "this-week".
        const range = `${from || "Any"} to ${to || "Any"}`;

        applied.push({
          name: field.name,
          label: field.label,
          display:
            preset && preset !== "custom-date"
              ? datePresets[preset] ?? preset
              : range,
          clearKeys: [presetKey, fromKey, toKey],
        });
        return;
      }

      const value = values[field.name];
      if (!value) return;

      const cacheKey = `${field.name}:${value}`;
      const option = optionsByField[field.name]?.find((o) => o.key === value);
      if (option) labelCache.current[cacheKey] = option.value;

      applied.push({
        name: field.name,
        label: field.label,
        display: option?.value ?? labelCache.current[cacheKey] ?? value,
        clearKeys: [field.name],
      });
    });

    return applied;
  }, [values, optionsByField]);

  if (appliedFilters.length === 0) return null;

  const removeFilter = (clearKeys: string[]) => {
    const cleared = clearKeys.reduce<Record<string, string>>((acc, key) => {
      acc[key] = "";
      return acc;
    }, {});
    updateFilters(cleared as unknown as Partial<LeadFilters>);
  };

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-slate-500">
        Filters applied:
      </span>

      {appliedFilters.map((filter) => (
        <span
          key={filter.name}
          className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 py-1 pl-3 pr-1.5 text-xs text-sky-800"
        >
          <span className="text-sky-600">{filter.label}:</span>
          <span className="font-medium">{filter.display}</span>
          <button
            type="button"
            aria-label={`Remove ${filter.label} filter`}
            onClick={() => removeFilter(filter.clearKeys)}
            className="rounded-full p-0.5 text-sky-500 transition-colors hover:bg-red-100 hover:text-red-600"
          >
            <IconX size={12} />
          </button>
        </span>
      ))}
    </div>
  );
};

export default AppliedFiltersSummary;
