import { createUseFilters } from "./create-use-filters";
import { z } from "zod";

export interface LeadSummaryFilters {
  tableBranch: string;
  tableStaffType: "SA" | "Backend";
  tableSelectedDateRange: string;
  tableStartDate: string;
  tableEndDate: string;
}

export const LeadSummaryFiltersSchema = z.object({
  tableBranch: z.string().default(""),
  tableStaffType: z.enum(["SA", "Backend"]).default("SA"),
  tableSelectedDateRange: z.string().default("this-month"),
  tableStartDate: z.string().default(""),
  tableEndDate: z.string().default(""),
}) satisfies z.ZodType<LeadSummaryFilters>;

export const useLeadSummaryFilters = createUseFilters<LeadSummaryFilters>({
  schema: LeadSummaryFiltersSchema,
  presetMapping: {
    tableSelectedDateRange: { from: "tableStartDate", to: "tableEndDate" },
  },
});