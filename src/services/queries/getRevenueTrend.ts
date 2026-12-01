import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import { cleanParams } from "@/utils/clean-params";
import { parseISO } from "date-fns";
import { getCurrentDate } from "@/utils/get-current-date";

export type RevenueTrendType = "week" | "month" | "year";

export interface RevenueTrendPayload {
  start_date: string;
  end_date: string;
  type: RevenueTrendType;
}

export interface RevenueTrendDataItem {
  period: number;
  startDate: string;
  endDate: string;
  saRevenue: number;
  backendRevenue: number;
}

export interface RevenueTrendData {
  data: RevenueTrendDataItem[];
}

export interface RevenueTrendApiResponse {
  success: boolean;
  data: RevenueTrendData;
}

export interface ChartDataItem {
  week: string;
  spotRevenue: number;
  backendRevenue: number;
}

export const getRevenueTrend = async (
  payload: RevenueTrendPayload,
): Promise<RevenueTrendData> => {
  try {
    const response = await api.get<RevenueTrendApiResponse>(
      "/leads/revenue-trend",
      {
        params: cleanParams(payload),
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

// startDate/endDate are calendar days; parseISO reads them as local dates, never shifted
const formatWeekLabel = (startDate: string, endDate: string) => {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };
  return `${start.toLocaleDateString("en-US", options)} - ${end.toLocaleDateString("en-US", options)}`;
};

const formatMonthLabel = (startDate: string) => {
  return parseISO(startDate).toLocaleDateString("en-US", { month: "short" });
};

export const mapRevenueTrendToChartData = (
  data: RevenueTrendDataItem[],
  type: RevenueTrendType,
): ChartDataItem[] => {
  return data.map((item) => ({
    week:
      type === "week"
        ? formatWeekLabel(item.startDate, item.endDate)
        : formatMonthLabel(item.startDate),
    spotRevenue: item.saRevenue,
    backendRevenue: item.backendRevenue,
  }));
};

const getMondayOfWeek = (date: Date): Date => {
  const result = new Date(date);
  const day = result.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  result.setDate(result.getDate() + diff);
  return result;
};

const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getDefaultStartDate = (type: RevenueTrendType = "month") => {
  const now = parseISO(getCurrentDate()); // IST today

  if (type === "week") {
    const fourWeeksAgo = new Date(now);
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 21);
    const monday = getMondayOfWeek(fourWeeksAgo);
    return formatDate(monday);
  }

  const monthsMap: Record<RevenueTrendType, number> = {
    week: 0,
    month: 5,
    year: 11,
  };

  const monthsToSubtract = monthsMap[type];
  const monthsAgo = new Date(now.getFullYear(), now.getMonth() - monthsToSubtract, 1);
  return formatDate(monthsAgo);
};

export const getDefaultEndDate = (type: RevenueTrendType = "month") => {
  const now = parseISO(getCurrentDate()); // IST today

  if (type === "week") {
    const nextMonday = getMondayOfWeek(now);
    nextMonday.setDate(nextMonday.getDate() + 7);
    return formatDate(nextMonday);
  }

  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return formatDate(nextMonth);
};
