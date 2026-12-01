import type { LeadFilters } from "@/types/filters";
import { leadFiltersToApiPayload } from "@/converters/lead-filters";
import type { AllLeadsPayload } from "@/types/common-types";
import type { FilterPresetMapping, UseFiltersConfig } from "@/hooks/types";
import getDateRange from "@/utils/get-date-range";

export function resolveFilterDatePresets<T extends Record<string, any>>(
  filters: T,
  presetMapping: FilterPresetMapping,
): T {
  const dates: Record<string, string> = {};
  for (const [presetKey, { from, to }] of Object.entries(presetMapping)) {
    const preset = filters[presetKey];
    if (!preset || (filters[from] && filters[to])) continue;

    // All-time and custom date are not calculated presets.
    const range = getDateRange(preset);
    if (range) {
      dates[from] = range.start;
      dates[to] = range.end;
    }
  }
  return { ...filters, ...dates };
}

export function parseSearchParamsToFilters<T extends Record<string, any>>(
  searchParams: URLSearchParams,
  config: UseFiltersConfig<T>
): T {
  const obj: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    obj[key] = value;
  });

  return resolveFilterDatePresets(config.schema.parse(obj), config.presetMapping);
}

export function getDefaultsFromSchema<T extends Record<string, any>>(
  schema: UseFiltersConfig<T>["schema"]
): T {
  return schema.parse({});
}

export function serializeFiltersToSearchParams<T extends Record<string, any>>(
  filters: Partial<T>,
  config: UseFiltersConfig<T>
): URLSearchParams {
  const params = new URLSearchParams();
  const defaults = getDefaultsFromSchema(config.schema);

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null) continue;

    const defaultValue = defaults[key as keyof typeof defaults];
    if (value !== defaultValue) {
      params.set(key, String(value));
    }
  }

  return params;
}

export function buildApiPayload(filters: LeadFilters): AllLeadsPayload {
  return leadFiltersToApiPayload(filters);
}
