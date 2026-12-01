import { useSearchParams } from "react-router-dom";
import { useMemo, useCallback } from "react";
import {
  parseSearchParamsToFilters,
  serializeFiltersToSearchParams,
  getDefaultsFromSchema,
  resolveFilterDatePresets,
} from "@/utils/url-filter-utils";
import type { UseFiltersConfig } from "./types";

export function createUseFilters<T extends Record<string, any>>(
  config: UseFiltersConfig<T>,
) {
  return function useFilters() {
    const [searchParams, setSearchParams] = useSearchParams();

    const defaults = useMemo(() => getDefaultsFromSchema(config.schema), []);
    // Resolve preset dates before consumers build their first API request.
    const { filters, defaultFilters } = useMemo(
      () => ({
        filters: parseSearchParamsToFilters(searchParams, config),
        defaultFilters: resolveFilterDatePresets(defaults, config.presetMapping),
      }),
      [defaults, searchParams],
    );

    const mergeConfigParamsWithExisting = useCallback(
      (nextConfigParams: URLSearchParams) => {
        const merged = new URLSearchParams(searchParams);

        for (const key of Object.keys(defaults)) {
          merged.delete(key);
        }

        nextConfigParams.forEach((value, key) => {
          merged.set(key, value);
        });

        return merged;
      },
      [searchParams, defaults],
    );

    const updateFilters = useCallback(
      (partial: Partial<T>) => {
        const merged: T = { ...filters, ...partial };

        const hasPage = "page" in merged;
        const hasOffset = "offset" in merged;

        if (
          hasPage &&
          hasOffset &&
          !("page" in partial) &&
          !("offset" in partial) &&
          (merged as any).page !== 1
        ) {
          (merged as any).page = 1;
          (merged as any).offset = 0;
        }

        const newParams = serializeFiltersToSearchParams(merged, config);
        setSearchParams(mergeConfigParamsWithExisting(newParams));
      },
      [filters, setSearchParams, mergeConfigParamsWithExisting],
    );

    const resetFilters = useCallback((options?: { preserveOtherParams?: boolean }) => {
      const reset = resolveFilterDatePresets(defaults, config.presetMapping);
      const newParams = serializeFiltersToSearchParams(reset, config);
      setSearchParams(options?.preserveOtherParams === false
        ? newParams
        : mergeConfigParamsWithExisting(newParams));
    }, [setSearchParams, defaults, mergeConfigParamsWithExisting]);

    return {
      filters,
      defaultFilters,
      updateFilters,
      resetFilters,
      searchParams,
      setSearchParams,
    };
  };
}
