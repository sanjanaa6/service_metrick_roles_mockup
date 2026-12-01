import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse, ApiResponse } from "@/types/common-types";
import type { PurposeOfVisit } from "@/types/settings-types";

/**
 * Every purpose-of-visit reason, active and inactive — the settings table shows
 * both, since reasons are deactivated rather than deleted.
 */
export const getPurposeOfVisits = async (): Promise<PurposeOfVisit[]> => {
  try {
    const response = await api.get<ApiResponse<PurposeOfVisit[]>>(
      "/settings/purpose-of-visit"
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to load purpose of visit reasons");
    }
    throw error;
  }
};
