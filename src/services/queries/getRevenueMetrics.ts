import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import type { DashboardMetricsPayload } from "@/types/dashboard-filters";

export interface RevenueByModule {
  submoduleId: number;
  submoduleName: string;
  actualRevenue: number;
  potentialRevenue: number;
}

export interface RevenueMetricsVsLastMonth {
  total_revenue: number | null;
  sa_revenue: number | null;
  backend_revenue: number | null;
}

export interface RevenueMetricsResponse {
  total_revenue: number;
  qualified_revenue: number;
  sa_revenue: number;
  backend_revenue: number;
  revenue_by_module: RevenueByModule[];
  vsLastMonth: RevenueMetricsVsLastMonth;
}

export interface RevenueMetricsApiResponse {
  success: boolean;
  data: RevenueMetricsResponse;
}

export const getRevenueMetrics = async (
  payload: DashboardMetricsPayload,
): Promise<RevenueMetricsResponse> => {
  try {
    const response = await api.get<RevenueMetricsApiResponse>(
      "/leads/revenue-metrics",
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
