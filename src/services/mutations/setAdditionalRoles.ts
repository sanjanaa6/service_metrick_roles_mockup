import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";

/** Replaces the user's additional roles (multi-role). Not allowed for Service Advisors. */
export const setAdditionalRoles = async (
  userId: string | number,
  roleIds: number[],
): Promise<void> => {
  try {
    const response = await api.put<{ success: boolean; message?: string }>(
      `/onboarding/users/${userId}/additional-roles`,
      { role_ids: roleIds },
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "Failed to save additional roles");
    }
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to save additional roles");
    }
    throw error;
  }
};
