import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { AxiosError } from "axios";

export type View = {
  id: number;
  view_name: string;
};

export type GetViewsResponse = {
  success: boolean;
  message: string;
  data: View[];
};

export const getViews = async (): Promise<GetViewsResponse> => {
  try {
    const response = await api.get<GetViewsResponse>("/context/views");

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
