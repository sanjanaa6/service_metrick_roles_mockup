import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import { lastSelectedDay } from "@/utils/date-functions";

export type StaffType = "SA" | "Backend";

export interface LeadTablePayload {
  start_date: string;
  /** Exclusive end from the shared date picker. The endpoint accepts inclusive days. */
  end_date: string;
  staff_type: StaffType;
  branch?: number;
}

export interface LeadTableBranch {
  id: number;
  name: string;
}

export interface LeadTablePic {
  id: number;
  name: string;
  email: string;
  role_name: string;
  submodule: {
    id: number;
    name: string;
  };
  qualified_leads: number;
  qualified_revenue: number;
  converted_leads: number;
  converted_revenue: number;
  sa_converted_leads: number;
  sa_converted_revenue: number;
  backend_converted_leads: number;
  backend_converted_revenue: number;
}

export interface LeadTableDataItem {
  id: number;
  name: string;
  email: string;
  role_name: string;
  submodule: { id: number; name: string } | null;
  branch: LeadTableBranch;
  qualified_leads: number;
  qualified_revenue: number;
  converted_leads: number;
  converted_revenue: number;
  pics?: LeadTablePic[];
}

export interface LeadTableApiResponse {
  success: boolean;
  data: LeadTableDataItem[];
}

export const getLeadTable = async (
  payload: LeadTablePayload,
): Promise<LeadTableDataItem[]> => {
  try {
    const response = await api.get<LeadTableApiResponse>(
      "/leads/table",
      {
        params: cleanParams({ ...payload, end_date: lastSelectedDay(payload.end_date) }),
      },
    );

    if (!response.data.success) {
      throw new Error((response.data as any).message || "API failed");
    }

    return response.data.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const apiErr = error.response?.data as ApiErrorResponse;
      throw new Error(apiErr?.message || "Server error");
    }
    throw error;
  }
};
