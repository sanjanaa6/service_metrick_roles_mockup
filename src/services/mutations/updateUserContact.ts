import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";

export interface UpdateUserContactPayload {
  email?: string;
  phone_number?: string;
}

export const updateUserContact = async (
  userId: string | number,
  payload: UpdateUserContactPayload,
): Promise<{ userId: number; email: string; phone_number: string | null }> => {
  try {
    const response = await api.patch<{
      success: boolean;
      data: { userId: number; email: string; phone_number: string | null };
      message?: string;
    }>(`/onboarding/branch-user/${userId}/contact`, payload);
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to update contact details");
    }
    throw error;
  }
};
