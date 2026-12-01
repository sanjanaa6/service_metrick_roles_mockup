import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type { BranchUser } from "@/types/onboarding-types";

type UpdateOnboardingUserResult = {
  userId: number;
  // Optional for compatibility while older API instances are still serving requests.
  row?: Omit<BranchUser, "user_id" | "can_edit" | "can_edit_contact"> & { user_id: number };
};

export interface UpdateOnboardingUserPayload {
  name?: string;
  email?: string;
  phone_number?: string | null;
  is_active?: boolean;
  employee_id?: string | null;
  reporting_to_id?: number | null;
  role_id?: number;
  branch_id?: number | null;
  branch_ids?: number[];
  submodule_ids?: number[];
  submodules?: { submodule_id: number }[];
}

export const updateOnboardingUser = async (
  userId: string | number,
  payload: UpdateOnboardingUserPayload
): Promise<UpdateOnboardingUserResult> => {
  try {
    const response = await api.patch<{
      success: boolean;
      data: UpdateOnboardingUserResult;
      message?: string;
    }>(`/onboarding/branch-user/${userId}`, payload);
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as
        | (ApiErrorResponse & { details?: { message: string }[] })
        | undefined;
      throw new Error(apiErr?.message || apiErr?.details?.[0]?.message || "Failed to update user");
    }
    throw error;
  }
};
