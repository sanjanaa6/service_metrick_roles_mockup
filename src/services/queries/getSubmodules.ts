import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import { AxiosError } from "axios";

export interface SubmoduleItem {
  id: number;
  name: string;
}

export interface GetSubmodulesResponse {
  success: boolean;
  message: string;
  data: SubmoduleItem[];
}

export const getSubmodules = async (branchId: string): Promise<GetSubmodulesResponse> => {
  try {
    const response = await api.get<GetSubmodulesResponse>("/context/submodules", {
      params: cleanParams({ branch: branchId }),
    });

    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }

    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Server error");
    }
    throw error;
  }
};
