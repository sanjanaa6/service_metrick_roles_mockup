import api from "@/config/axios-instance";
import type { ApiErrorResponse, ApiResponse } from "@/types/common-types";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";

type FilterData = Record<string, string[]>;

interface GetAllLeadsFiltersParams {
  branch?: string;
  module?: string;
  options?: string[];
}

const validateParams = (params: GetAllLeadsFiltersParams): void => {
  if (params.branch && typeof params.branch !== "string") {
    throw new Error("Branch must be a string");
  }

  if (params.module && typeof params.module !== "string") {
    throw new Error("Module must be a string");
  }

  if (params.options && !Array.isArray(params.options)) {
    throw new Error("Options must be an array");
  }
};

export const getFilters = async ({
  branch,
  module,
  options,
}: GetAllLeadsFiltersParams): Promise<FilterData> => {
  try {
    const params: GetAllLeadsFiltersParams = { branch, module, options };
    validateParams(params);

    const queryParams: Record<string, any> = {};
    if (params.branch) queryParams.branch = params.branch;
    if (params.module) queryParams.module = params.module;
    if (params.options && params.options.length > 0) {
      queryParams.options = params.options.join(",");
    }

    const response: AxiosResponse<ApiResponse<FilterData>> = await api.get(
      "/allLeads/filters",
      {
        params: queryParams,
      }
    );

    if (!response.data) {
      throw new Error("Invalid response from server");
    }

    if (!response.data.success) {
      throw new Error(response.data.message || "Request failed");
    }

    if (!response.data.data) {
      throw new Error("No filter data in response");
    }

    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiError = error.response?.data as ApiErrorResponse | undefined;

      if (error.response) {
        throw new Error(
          apiError?.message ||
            `API Error: ${error.response.status} - ${error.response.statusText}`
        );
      } else if (error.request) {
        throw new Error(
          "No response from server. Please check your connection."
        );
      }
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error("An unexpected error occurred");
  }
};
