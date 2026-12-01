import { useState, useMemo, useEffect } from "react";
import type {
  RevenueTrendType,
  RevenueTrendPayload,
} from "@/services/queries/getRevenueTrend";
import {
  getDefaultStartDate,
  getDefaultEndDate,
} from "@/services/queries/getRevenueTrend";

interface UseRevenueTrendFiltersReturn {
  type: RevenueTrendType;
  start_date: string;
  end_date: string;
  setType: (type: RevenueTrendType) => void;
  setEndDate: (date: string) => void;
  payload: RevenueTrendPayload;
}

export const useRevenueTrendFilters = (): UseRevenueTrendFiltersReturn => {
  const [type, setType] = useState<RevenueTrendType>("month");
  const [end_date, setEndDate] = useState<string>(() =>
    getDefaultEndDate(type),
  );
  const [start_date, setStartDate] = useState<string>(() =>
    getDefaultStartDate(type),
  );

  useEffect(() => {
    setStartDate(getDefaultStartDate(type));
    setEndDate(getDefaultEndDate(type));
  }, [type]);

  const payload = useMemo(
    () => ({
      type: type === "year" ? "month" : type,
      start_date,
      end_date,
    }),
    [type, start_date, end_date],
  );

  return { type, start_date, end_date, setType, setEndDate, payload };
};
