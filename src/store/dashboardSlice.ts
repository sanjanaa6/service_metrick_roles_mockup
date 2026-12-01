  import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import getDateRange from "@/utils/get-date-range";
import type { DashboardCategory } from "@/config/dashboard-categories";

  /*
  Legacy (kept commented for backdated linkage reference):

  import { getCurrentDate, getFirstDayOfMonth } from "@/utils/get-current-date";
  const today = getCurrentDate();
  const firstOfMonth = getFirstDayOfMonth();
  */

const defaultRange = getDateRange("this-month");

export interface DashboardFiltersState {
  category: DashboardCategory;
  branch: string;
  /** Submodule ID for API calls (numeric, null when "all") */
  subModuleId: number | null;
  /** Count of available submodules for the selected branch */
  submoduleOptionsCount: number;
  dateRangeKey: string;
  startDate: string;
  endDate: string;

  /*
  Legacy backdated-only fields:
  insuranceExpiryFrom: string;
  insuranceExpiryTo: string;
  fcExpiryFrom: string;
  fcExpiryTo: string;
  emissionExpiryFrom: string;
  emissionExpiryTo: string;
  batteryExpiryFrom: string;
  batteryExpiryTo: string;
  extendedWarrantyExpiryFrom: string;
  extendedWarrantyExpiryTo: string;
  */
}

const initialState: DashboardFiltersState = {
  category: "all",
  branch: "",
  subModuleId: null,
  submoduleOptionsCount: 0,
  dateRangeKey: "this-month",
  startDate: defaultRange?.start ?? "",
  endDate: defaultRange?.end ?? "",

  /*
  Legacy default values:
  insuranceExpiryFrom: firstOfMonth,
  insuranceExpiryTo: today,
  fcExpiryFrom: firstOfMonth,
  fcExpiryTo: today,
  emissionExpiryFrom: firstOfMonth,
  emissionExpiryTo: today,
  batteryExpiryFrom: firstOfMonth,
  batteryExpiryTo: today,
  extendedWarrantyExpiryFrom: firstOfMonth,
  extendedWarrantyExpiryTo: today,
  */
};

const dashboardSlice = createSlice({
  name: "dashboardFilters",
  initialState,
  reducers: {
    setDashboardFilters: (
      state,
      action: PayloadAction<Partial<DashboardFiltersState>>
    ) => {
      return { ...state, ...action.payload };
    },
    resetDashboardFilters: () => initialState,
  },
});

export const { setDashboardFilters, resetDashboardFilters } =
  dashboardSlice.actions;
export default dashboardSlice.reducer;
