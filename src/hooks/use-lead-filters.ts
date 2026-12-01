import { createUseFilters } from "./create-use-filters";
import { LeadFiltersSchema, LEAD_PRESET_MAPPING } from "./configs/lead-filters-config";
import type { LeadFilters } from "@/types/filters";

export const useLeadFilters = createUseFilters<LeadFilters>({
  presetMapping: LEAD_PRESET_MAPPING,
  schema: LeadFiltersSchema,
});
