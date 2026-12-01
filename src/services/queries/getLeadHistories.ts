import api from "@/config/axios-instance";
import { AxiosError } from "axios";

import type { ApiErrorResponse } from "@/types/common-types";

interface GetLeadHistoriesParams {
  leadId: number;
  historyType?: string;
}

export const getLeadHistories = async ({
  leadId,
  historyType = "status_change",
}: GetLeadHistoriesParams) => {
  try {
    const response = await api.get(`/leads/${leadId}/histories`, {
      params: {
        history_type: historyType,
      },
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
