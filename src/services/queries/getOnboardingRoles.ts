import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type { OnboardingRole } from "@/types/onboarding-types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const getOnboardingRoles = async (): Promise<OnboardingRole[]> => {
  try {
    const response = await api.get<ApiResponse<OnboardingRole[]>>(
      "/onboarding/roles"
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data?.data ?? [];
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to fetch roles");
    }
    throw error;
  }
};
