import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { AxiosError } from "axios";
import type { ViewDetails } from "./getViewById";

export type CreateViewResponse = {
  success: boolean;
  message: string;
  data: any;
};

export const createView = async (
  data: Omit<ViewDetails, "id">,
): Promise<CreateViewResponse> => {
  try {
    const response = await api.post<CreateViewResponse>("/context/views", data);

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
