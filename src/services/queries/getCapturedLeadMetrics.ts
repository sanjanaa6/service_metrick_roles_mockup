import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import type { DashboardMetricsPayload } from "@/types/dashboard-filters";

export interface CapturedLeadMetricsVsLastMonth {
  total: number;
  qualified: number;
  cold: number;
  converted: number;
}

export interface CapturedLeadMetricsResponse {
  total: number;
  qualified: number;
  cold: number;
  converted: number;
  vsLastMonth: CapturedLeadMetricsVsLastMonth;
}

export interface CapturedLeadMetricsApiResponse {
  success: boolean;
  data: CapturedLeadMetricsResponse;
}

export const getCapturedLeadMetrics = async (
  payload: DashboardMetricsPayload,
): Promise<CapturedLeadMetricsResponse> => {
  try {
    const response = await api.get<CapturedLeadMetricsApiResponse>(
      "/leads/captured-lead-metrics",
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
