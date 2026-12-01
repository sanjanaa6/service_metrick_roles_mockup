import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import type { DashboardMetricsPayload } from "@/types/dashboard-filters";

export interface QualifiedLeadMetricsResponse {
  followUp: number;
  outOfReach: number;
  confirmed: number;
  leadLost: number;
}

export interface QualifiedLeadMetricsApiResponse {
  success: boolean;
  data: QualifiedLeadMetricsResponse;
}

export const getQualifiedLeadMetrics = async (
  payload: DashboardMetricsPayload,
): Promise<QualifiedLeadMetricsResponse> => {
  try {
    const response = await api.get<QualifiedLeadMetricsApiResponse>(
      "/leads/qualified-lead-metrics",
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
