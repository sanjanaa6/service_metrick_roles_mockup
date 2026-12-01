import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type {
  BranchUser,
  BranchUserReportingOption,
  PaginatedBranchUsers,
} from "@/types/onboarding-types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type BranchUsersQuery = {
  branchId?: number;
  roleId?: number;
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: "name" | "email" | "role" | "employee_id";
  sortOrder?: "asc" | "desc";
};

type UserQueryClient = {
  get: (
    url: string,
    config?: { params?: Record<string, unknown>; signal?: AbortSignal },
  ) => Promise<{ data: unknown }>;
};

const normalizeResponse = (
  data: PaginatedBranchUsers | BranchUser[],
): PaginatedBranchUsers => {
  if (Array.isArray(data)) {
    return {
      items: data,
      total: data.length,
      page: 1,
      page_size: data.length || 10,
      total_pages: data.length > 0 ? 1 : 0,
    };
  }

  return data;
};

const getError = (error: unknown, fallback: string) => {
  if (error instanceof AxiosError) {
    const apiErr = error.response?.data as ApiErrorResponse;
    return new Error(apiErr?.message || fallback);
  }
  return error;
};

export const getOnboardingBranchUsers = async (
  query: BranchUsersQuery | number = {},
  client: UserQueryClient = api,
  signal?: AbortSignal,
): Promise<PaginatedBranchUsers> => {
  try {
    const normalizedQuery = typeof query === "number" ? { branchId: query } : query;
    const response = await client.get("/onboarding/branch-users", {
      params: {
        ...(normalizedQuery.branchId ? { branch_id: normalizedQuery.branchId } : {}),
        ...(normalizedQuery.roleId ? { role_id: normalizedQuery.roleId } : {}),
        ...(normalizedQuery.search ? { search: normalizedQuery.search } : {}),
        ...(normalizedQuery.page ? { page: normalizedQuery.page } : {}),
        ...(normalizedQuery.pageSize ? { page_size: normalizedQuery.pageSize } : {}),
        ...(normalizedQuery.sortBy ? { sort_by: normalizedQuery.sortBy } : {}),
        ...(normalizedQuery.sortOrder ? { sort_order: normalizedQuery.sortOrder } : {}),
      },
      ...(signal ? { signal } : {}),
    });
    const payload = response.data as ApiResponse<PaginatedBranchUsers | BranchUser[]>;
    if (payload?.success === false) {
      throw new Error(payload.message || "API failed");
    }
    return normalizeResponse(payload?.data ?? []);
  } catch (error) {
    throw getError(error, "Failed to fetch users");
  }
};

export const getOnboardingBranchUserOptions = async (
  branchId?: number,
  client: UserQueryClient = api,
): Promise<BranchUserReportingOption[]> => {
  try {
    const response = await client.get("/onboarding/branch-users/options", {
      params: branchId ? { branch_id: branchId } : {},
    });
    const payload = response.data as ApiResponse<BranchUserReportingOption[]>;
    if (payload?.success === false) {
      throw new Error(payload.message || "API failed");
    }
    return payload?.data ?? [];
  } catch (error) {
    throw getError(error, "Failed to fetch reporting options");
  }
};
