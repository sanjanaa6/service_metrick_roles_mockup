import { z } from "zod";

export interface FilterPresetMapping {
  [presetKey: string]: {
    from: string;
    to: string;
  };
}

export interface UseFiltersConfig<T extends Record<string, any>> {
  defaultFilters?: T;
  presetMapping: FilterPresetMapping;
  schema: z.ZodSchema<T>;
}
