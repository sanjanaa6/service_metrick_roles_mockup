import { useMemo, useCallback } from "react";
import { useQueries } from "@tanstack/react-query";
import { Filter } from "./filters";
import type {
  FilterConfig,
  FilterField,
  EnrichedFilterField,
} from "./config/types";

type DynamicFilterProps = {
  config: FilterConfig;
  filters: Record<string, string>;
  setFilters: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  title: string;
  subtitle: string;
  icon?: React.ReactNode;
  hideCreateViewAndReset?: boolean;
};

// Hook to build dependent fields map from config
const useDependentFieldsMap = (fields: FilterField[]) => {
  return useMemo(() => {
    const map: Record<string, string[]> = {};

    fields.forEach((item) => {
      if (item.queryConfig?.dependencies) {
        item.queryConfig.dependencies.forEach((dep) => {
          if (!map[dep]) {
            map[dep] = [];
          }
          map[dep].push(item.name);
        });
      }
    });

    return map;
  }, [fields]);
};

// Hook to fetch dynamic data for fields with queryConfig
const useEnrichedFields = (
  fields: FilterField[],
  values: Record<string, string>
): EnrichedFilterField[] => {
  // Build query configurations
  const dynamicFields = useMemo(
    () => fields.filter((f) => f.queryConfig),
    [fields]
  );

  // Execute all queries
  const queries = useQueries({
    queries: dynamicFields.map((field) => {
      const { queryKey, queryFn, dependencies, enabled } = field.queryConfig!;
      const queryKeyArray = [queryKey, ...dependencies.map((dep) => values[dep])];
      const isEnabled = enabled
        ? enabled(values)
        : dependencies.every((dep) => !!values[dep]);

      return {
        queryKey: queryKeyArray,
        queryFn: () => queryFn(values),
        enabled: isEnabled,
      };
    }),
  });

  // Map query results back to fields
  return useMemo(() => {
    let queryIndex = 0;

    return fields.map((field) => {
      if (!field.queryConfig) {
        return {
          ...field,
          options: field.options || [],
        } as EnrichedFilterField;
      }

      const query = queries[queryIndex++];
      return {
        ...field,
        options: query.data || [],
        isPending: query.isPending,
      } as EnrichedFilterField;
    });
  }, [fields, queries]);
};

// Hook to create setFilters with automatic dependent clearing
const useSetFiltersWithClear = (
  setFilters: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  dependentFieldsMap: Record<string, string[]>
) => {
  return useCallback(
    (action: React.SetStateAction<Record<string, string>>) => {
      setFilters((prev) => {
        const next = typeof action === "function" ? action(prev) : action;

        // Find which fields changed
        const fieldsToClear: string[] = [];
        for (const [field, dependents] of Object.entries(dependentFieldsMap)) {
          if (next[field] !== prev[field]) {
            fieldsToClear.push(...dependents);
          }
        }

        // Clear dependent fields
        if (fieldsToClear.length > 0) {
          const cleared = { ...next };
          fieldsToClear.forEach((field) => {
            cleared[field] = "";
          });
          return cleared;
        }

        return next;
      });
    },
    [setFilters, dependentFieldsMap]
  );
};

export function DynamicFilter({
  config,
  filters,
  setFilters,
  onSubmit,
  onReset,
  title,
  subtitle,
  icon,
  hideCreateViewAndReset,
  disabled,
  applyDisabled,
  submitAsync,
  onOpen,
}: DynamicFilterProps & {
  disabled?: boolean;
  applyDisabled?: boolean;
  submitAsync?: (e: React.FormEvent) => Promise<boolean>;
  onOpen?: () => void;
}) {
  // Get dependent fields map
  const dependentFieldsMap = useDependentFieldsMap(config.fields);

  // Enrich fields with dynamic data
  const enrichedFields = useEnrichedFields(config.fields, filters);

  // Create setFilters with automatic clearing
  const setFiltersWithClear = useSetFiltersWithClear(
    setFilters,
    dependentFieldsMap
  );

  // Build enriched config
  const enrichedConfig = useMemo(
    () => ({
      ...config,
      fields: enrichedFields,
    }),
    [config, enrichedFields]
  );

  return (
    <Filter
      config={enrichedConfig}
      filters={filters}
      setFilters={setFiltersWithClear}
      onSubmit={onSubmit}
      onReset={onReset}
      title={title}
      subtitle={subtitle}
      icon={icon}
      hideCreateViewAndReset={hideCreateViewAndReset}
      disabled={disabled}
      applyDisabled={applyDisabled}
      submitAsync={submitAsync}
      onOpen={onOpen}
    />
  );
}
