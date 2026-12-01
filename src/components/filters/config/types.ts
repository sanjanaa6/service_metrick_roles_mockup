export type FilterOption = {
  key: string;
  value: string;
};

export type QueryConfig = {
  queryKey: string;
  queryFn: (values: Record<string, string>) => Promise<FilterOption[]>;
  dependencies: string[];
  enabled?: (values: Record<string, string>) => boolean;
};

export type FilterField = {
  name: string;
  label: string;
  placeholder?: string;
  options?: FilterOption[];
  type?: "select" | "date" | "date-range" | "textarea" | "date-with-presets" | "number";
  required?: boolean;
  showIf?: (
    values: Record<string, string>,
    options?: Record<string, FilterOption[]>,
  ) => boolean;
  queryConfig?: QueryConfig;
  colSpan?: number; // How many columns this field spans (default: 1)
  inclusiveEnd?: boolean; // For date-with-presets: skip addOneDay for <= comparisons
};

export type FilterConfig = {
  columns: number; // Number of columns in the grid (1, 2, 3, or 4)
  fields: FilterField[];
};

// Helper type for enriched config (with fetched data)
export type EnrichedFilterField = FilterField & {
  options: FilterOption[];
  isPending?: boolean;
};
