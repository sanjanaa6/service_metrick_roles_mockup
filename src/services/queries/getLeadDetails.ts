// src/api/leads-api.ts

import api from "@/config/axios-instance";
import { AxiosError } from "axios";

import type { ApiErrorResponse } from "@/types/common-types";

// ⬇️ Add this function
export const getLeadDetails = async (leadId: number) => {
  try {
    const response = await api.get(`/leads/${leadId}`);

    // If your backend sends { success, message, data }
    if (response.data?.success === false) {
      throw new Error(response.data.message || "API failed");
    }

    return response.data; // return details
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Server error");
    }
    throw error;
  }
};
