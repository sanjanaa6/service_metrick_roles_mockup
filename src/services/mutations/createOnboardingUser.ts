import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type {
  CreateOnboardingUserPayload,
  CreateOnboardingUserResponse,
} from "@/types/onboarding-types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const createOnboardingUser = async (
  payload: CreateOnboardingUserPayload
): Promise<CreateOnboardingUserResponse> => {
  try {
    const response = await api.post<ApiResponse<CreateOnboardingUserResponse>>(
      "/onboarding/branch-user",
      payload
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to create user");
    }
    throw error;
  }
};
