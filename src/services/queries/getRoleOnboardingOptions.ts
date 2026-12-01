import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type { RoleOnboardingOptions } from "@/types/onboarding-types";

export const getRoleOnboardingOptions = async (
  roleId: number,
  branchIds: number[] = [],
): Promise<RoleOnboardingOptions> => {
  try {
    const response = await api.get<{ success: boolean; data: RoleOnboardingOptions; message?: string }>(
      "/onboarding/role-onboarding-options",
      {
        params: {
          role_id: roleId,
          ...(branchIds.length > 0 ? { branch_ids: branchIds.join(",") } : {}),
        },
      },
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to fetch role onboarding options");
    }
    throw error;
  }
};
