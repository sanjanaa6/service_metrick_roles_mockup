import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import type { AnalyticsMetricsPayload } from "@/types/analytics-filters";

export interface ModuleRevenueItem {
  submoduleId: number;
  submoduleName: string;
  generatedRevenue: number;
  potentialRevenue: number;
}

export interface ModuleRevenueResponse {
  totalRevenue: number;
  qualifiedRevenue: number;
  revenue_by_module: ModuleRevenueItem[];
}

export interface ModuleRevenueApiResponse {
  success: boolean;
  data: ModuleRevenueResponse;
}

export const getModuleRevenue = async (
  payload: AnalyticsMetricsPayload,
): Promise<ModuleRevenueResponse> => {
  try {
    const response = await api.get<ModuleRevenueApiResponse>(
      "/leads/module-revenue",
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