import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import type { DashboardMetricsPayload } from "@/types/dashboard-filters";

export interface ConversionRates {
  totalConversion: number;
  saConversion: number;
  backendConversion: number;
}

export interface BranchConversionItem {
  branchId: number;
  branchName: string;
  convertedCount: number;
}

export interface ModuleConversionItem {
  submoduleId: number;
  submoduleName: string;
  totalLeads: number;
  convertedLeads: number;
  qualifiedLeads: number;
  conversionRate: number;
}

export interface ConversionAnalyticsResponse {
  conversionRates: ConversionRates;
  conversionsByBranch: BranchConversionItem[];
  moduleWise: ModuleConversionItem[];
}

export interface ConversionAnalyticsApiResponse {
  success: boolean;
  data: ConversionAnalyticsResponse;
}

export const getConversionAnalytics = async (
  payload: DashboardMetricsPayload,
): Promise<ConversionAnalyticsResponse> => {
  try {
    const response = await api.get<ConversionAnalyticsApiResponse>(
      "/leads/conversion-analytics",
      {
        params: cleanParams(payload),
      },
    );

    if (!response.data.success) {
      throw new Error((response.data as any).message || "API failed");
    }

    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Server error");
    }
    throw error;
  }
};