// src/api/leads-api.ts
import api from "@/config/axios-instance";
import { AxiosError } from "axios";

import type {
  ApiErrorResponse,
  AllLeadsPayload,
  AllLeadsResponse,
} from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";

export const getAllLeads = async (
  payload: AllLeadsPayload,
  signal?: AbortSignal,
): Promise<AllLeadsResponse> => {
  try {
    const response = await api.get<
      AllLeadsResponse & { success: boolean; message?: string }
    >("/leads", {
      params: cleanParams(payload),
      signal,
    });

    if (!response.data.success) {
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
