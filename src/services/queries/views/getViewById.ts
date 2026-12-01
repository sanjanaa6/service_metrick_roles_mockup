import api from "@/config/axios-instance";
import type { SavedFilterConfig } from "@/types/views";

import type { ApiErrorResponse } from "@/types/common-types";
import { AxiosError } from "axios";

export type ViewDetails = {
  id: number;
  view_name: string;
  view: SavedFilterConfig;
  is_default?: boolean;
};

export type GetViewByIdResponse = {
  success: boolean;
  message: string;
  data: ViewDetails;
};

export const getViewById = async (id: number): Promise<GetViewByIdResponse> => {
  try {
    const response = await api.get<GetViewByIdResponse>(`/context/views/${id}`);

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
