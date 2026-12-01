import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type { OnboardingRole } from "@/types/onboarding-types";

/** Roles the signed-in user is allowed to onboard (policy driven). */
export const getOnboardableRoles = async (): Promise<OnboardingRole[]> => {
  try {
    const response = await api.get<{ success: boolean; data: OnboardingRole[]; message?: string }>(
      "/onboarding/onboardable-roles",
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data?.data ?? [];
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to fetch onboardable roles");
    }
    throw error;
  }
};
