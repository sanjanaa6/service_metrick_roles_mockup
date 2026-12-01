import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import { AxiosError } from "axios";

export const getBranchPics = async (branchIds: string[], submoduleId?: string) => {
  try {
    const response = await api.get("/context/pics", {
      params: cleanParams({ 
        branch_ids: branchIds.join(","),
        submodule_id: submoduleId || undefined 
      }),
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
