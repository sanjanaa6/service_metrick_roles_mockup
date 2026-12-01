import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { AxiosError } from "axios";

export type ReasonOption = {
  key: string;
  value: string;
};

export type GetReasonsResponse = {
  success: boolean;
  data: ReasonOption[];
};

export const getReasons = async (status: string) => {
  try {
    // console.log("Fetching reasons for status:", status);
    const response = await api.get("/context/status-reasons", {
      params: { status },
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
