import api from "@/config/axios-instance";
import type { ApiErrorResponse } from "@/types/common-types";
import { AxiosError } from "axios";

export type DeleteViewResponse = {
  success: boolean;
  message: string;
};

export const deleteView = async (id: number): Promise<DeleteViewResponse> => {
  try {
    const response = await api.delete<DeleteViewResponse>(
      `/context/views/${id}`,
    );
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
