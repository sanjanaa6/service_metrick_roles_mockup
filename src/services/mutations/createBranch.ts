import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type {
  CreateBranchPayload,
  CreateBranchResponse,
} from "@/types/onboarding-types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const createBranch = async (
  payload: CreateBranchPayload
): Promise<CreateBranchResponse> => {
  try {
    const response = await api.post<ApiResponse<CreateBranchResponse>>(
      "/onboarding/branch",
      payload
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to create branch");
    }
    throw error;
  }
};
