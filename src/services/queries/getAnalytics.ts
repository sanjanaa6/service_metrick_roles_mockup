import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";

export const getAnalytics = async (org_id: number) => {
  try {
    const response = await api.post("/analytics/charts", { org_id });

    if (response.data?.success === false) {
      throw new Error(response.data.message || "Analytics API failed");
    }

    return response.data; // Return analytics data
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Server Error");
    }
    throw error;
  }
};
