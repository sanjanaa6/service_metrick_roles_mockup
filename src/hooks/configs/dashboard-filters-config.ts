import { z } from "zod";
import type { DashboardFilters } from "@/types/dashboard-filters";
import type { FilterPresetMapping } from "../types";

export const DashboardFiltersSchema = z.object({
  selectedDateRange: z.string().default("this-month"),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  branch: z.string().default(""),
  submodule: z.string().default(""),
  recommendation: z.string().default(""),
  staffType: z.enum(["SA", "Backend"]).default("SA"),
}) satisfies z.ZodType<DashboardFilters>;

export const DASHBOARD_PRESET_MAPPING: FilterPresetMapping = {
  selectedDateRange: { from: "startDate", to: "endDate" },
};
