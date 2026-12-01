import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";

/** API returns array of submodule objects { id, name, ... } */
export interface SubmoduleItem {
  id: number;
  name: string;
}

export interface GetBranchSubmodulesResponse {
  success: boolean;
  data: SubmoduleItem[];
  message?: string;
}

/** GET /context/submodules?branch={branchId} - returns submodules for the branch */
export const getBranchSubmodules = async (
  branchId: number
): Promise<SubmoduleItem[]> => {
  try {
    const response = await api.get<GetBranchSubmodulesResponse>(
      "/context/submodules",
      { params: { branch: branchId } }
    );
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }
    return response.data?.data ?? [];
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Server error");
    }
    throw error;
  }
};
