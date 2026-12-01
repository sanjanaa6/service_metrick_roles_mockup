import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { AxiosError } from "axios";

export const patchViewContext = async (data: any) => {
  try {
    const response = await api.patch("context/view", data);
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
