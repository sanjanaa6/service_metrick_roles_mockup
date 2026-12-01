import type { SavedFilterConfig } from "@/types/views";
import type { LeadFilters } from "@/types/filters";
import { serializeFiltersToSearchParams } from "@/utils/url-filter-utils";
import { LeadFiltersSchema, LEAD_PRESET_MAPPING } from "@/hooks/configs/lead-filters-config";
import getDateRange from "@/utils/get-date-range";

export type ViewFilterMapping = {
  viewKey: keyof SavedFilterConfig;
  filterKey: keyof LeadFilters;
};

const ARRAY_FIELDS: ViewFilterMapping[] = [
  { viewKey: "module", filterKey: "module" },
  { viewKey: "subModule", filterKey: "subModule" },
  { viewKey: "status", filterKey: "status" },
  { viewKey: "branch", filterKey: "branch" },
  { viewKey: "leadType", filterKey: "leadType" },
  { viewKey: "recommendation", filterKey: "recommendation" },
];

const STRING_FIELDS: ViewFilterMapping[] = [
  { viewKey: "severity", filterKey: "severity" },
  { viewKey: "selectedDateRange", filterKey: "selectedDateRange" },
  { viewKey: "created_from", filterKey: "startDate" },
  { viewKey: "created_to", filterKey: "endDate" },
  { viewKey: "insuranceExpiryPreset", filterKey: "insuranceExpiryDatePreset" },
  { viewKey: "insuranceExpiryFrom", filterKey: "insuranceExpiryDateFrom" },
  { viewKey: "insuranceExpiryTo", filterKey: "insuranceExpiryDateTo" },
  { viewKey: "emissionExpiryPreset", filterKey: "emissionExpiryDatePreset" },
  { viewKey: "emissionExpiryFrom", filterKey: "emissionExpiryDateFrom" },
  { viewKey: "emissionExpiryTo", filterKey: "emissionExpiryDateTo" },
  { viewKey: "fcExpiryPreset", filterKey: "fcExpiryDatePreset" },
  { viewKey: "fcExpiryFrom", filterKey: "fcExpiryDateFrom" },
  { viewKey: "fcExpiryTo", filterKey: "fcExpiryDateTo" },
  { viewKey: "batteryExpiryPreset", filterKey: "batteryExpiryDatePreset" },
  { viewKey: "batteryExpiryFrom", filterKey: "batteryExpiryDateFrom" },
  { viewKey: "batteryExpiryTo", filterKey: "batteryExpiryDateTo" },
  { viewKey: "extendedWarrantyExpiryPreset", filterKey: "extendedWarrantyExpiryDatePreset" },
  { viewKey: "extendedWarrantyExpiryFrom", filterKey: "extendedWarrantyExpiryDateFrom" },
  { viewKey: "extendedWarrantyExpiryTo", filterKey: "extendedWarrantyExpiryDateTo" },
  { viewKey: "is_duplicate", filterKey: "duplicate" },
];

export const VIEW_FILTER_MAPPINGS: ViewFilterMapping[] = [
  ...ARRAY_FIELDS,
  ...STRING_FIELDS,
];

export function viewToUrlParams(viewData: SavedFilterConfig): URLSearchParams {
  const urlFilters: Partial<LeadFilters> = {};

  for (const mapping of ARRAY_FIELDS) {
    const viewValue = viewData[mapping.viewKey];
    if (viewValue && Array.isArray(viewValue) && viewValue.length > 0) {
      (urlFilters as any)[mapping.filterKey] = viewValue.join(",");
    }
  }

  for (const mapping of STRING_FIELDS) {
    const viewValue = viewData[mapping.viewKey];
    if (viewValue !== null && viewValue !== undefined && viewValue !== "") {
      (urlFilters as any)[mapping.filterKey] = viewValue;
    }
  }

  const selectedDateRange = viewData.selectedDateRange;
  if (selectedDateRange && selectedDateRange !== "custom-date") {
    const range = getDateRange(selectedDateRange);
    if (range) {
      urlFilters.startDate = range.start;
      urlFilters.endDate = range.end;
    }
  }

  urlFilters.page = 1;
  urlFilters.offset = 0;

  return serializeFiltersToSearchParams(urlFilters, {
    presetMapping: LEAD_PRESET_MAPPING,
    schema: LeadFiltersSchema,
  });
}

export const convertFiltersToView = (
  filterState: Record<string, any>,
): SavedFilterConfig => {
  const viewData: SavedFilterConfig = {};

  for (const mapping of VIEW_FILTER_MAPPINGS) {
    const filterValue = filterState[mapping.filterKey as string];

    if (filterValue === undefined || filterValue === null) {
      const isArrayField = ARRAY_FIELDS.some((f) => f.viewKey === mapping.viewKey);
      viewData[mapping.viewKey] = isArrayField ? [] : "";
      continue;
    }

    const isArrayField = ARRAY_FIELDS.some((f) => f.viewKey === mapping.viewKey);

    if (isArrayField) {
      const stringValue = String(filterValue);
      viewData[mapping.viewKey] = stringValue
        ? stringValue.split(",").map((v) => v.trim()).filter(Boolean)
        : [];
    } else {
      viewData[mapping.viewKey] =
        typeof filterValue === "string"
          ? filterValue.trim() === ""
            ? null
            : filterValue
          : null;
    }
  }

  return viewData;
};
