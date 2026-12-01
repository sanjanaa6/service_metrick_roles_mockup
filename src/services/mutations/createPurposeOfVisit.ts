import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse, ApiResponse } from "@/types/common-types";
import type {
  CreatePurposeOfVisitPayload,
  CreatePurposeOfVisitResult,
} from "@/types/settings-types";

export const createPurposeOfVisit = async (
  payload: CreatePurposeOfVisitPayload
): Promise<CreatePurposeOfVisitResult> => {
  try {
    const response = await api.post<ApiResponse<CreatePurposeOfVisitResult>>(
      "/settings/purpose-of-visit",
      payload
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to create reasons");
    }
    throw error;
  }
};
