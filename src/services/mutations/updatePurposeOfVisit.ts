import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse, ApiResponse } from "@/types/common-types";
import type {
  PurposeOfVisit,
  UpdatePurposeOfVisitPayload,
} from "@/types/settings-types";

/** Renames a reason, or flips it active/inactive. Reasons are never deleted. */
export const updatePurposeOfVisit = async (
  id: number,
  payload: UpdatePurposeOfVisitPayload
): Promise<PurposeOfVisit> => {
  try {
    const response = await api.patch<ApiResponse<PurposeOfVisit>>(
      `/settings/purpose-of-visit/${id}`,
      payload
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Failed to update reason");
    }
    throw error;
  }
};
