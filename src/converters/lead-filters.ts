import type { LeadFilters } from "@/types/filters";
import type { AllLeadsPayload } from "@/types/common-types";

export function leadFiltersToApiPayload(filters: LeadFilters): AllLeadsPayload {
  const createdFrom = filters.startDate || "";
  const createdTo = filters.endDate || "";

  const followUpFrom = filters.followUpDateFrom || filters.startDate || "";
  const followUpTo = filters.followUpDateTo || filters.endDate || "";

  return {
    pic: "",
    branch: filters.branch || "",
    status: filters.status || "",
    type: filters.leadType || "",
    severity: filters.severity || "",
    module: filters.module || "",
    sub_module: filters.subModule || "",
    created_from: createdFrom,
    created_to: createdTo,
    follow_up_date_from: followUpFrom,
    follow_up_date_to: followUpTo,
    limit: filters.limit || 10,
    offset: filters.offset || 0,
    policy_category: "",
    insurance_protect: filters.insuranceProtect || "",
    insurance_expiry_from: filters.insuranceExpiryDateFrom || "",
    insurance_expiry_to: filters.insuranceExpiryDateTo || "",
    emission_expiry_from: filters.emissionExpiryDateFrom || "",
    emission_expiry_to: filters.emissionExpiryDateTo || "",
    fc_expiry_from: filters.fcExpiryDateFrom || "",
    fc_expiry_to: filters.fcExpiryDateTo || "",
    battery_expiry_from: filters.batteryExpiryDateFrom || "",
    battery_expiry_to: filters.batteryExpiryDateTo || "",
    extended_warranty_expiry_from: filters.extendedWarrantyExpiryDateFrom || "",
    extended_warranty_expiry_to: filters.extendedWarrantyExpiryDateTo || "",
    search: filters.search || "",
    recommendation: filters.recommendation || "",
    is_duplicate: filters.duplicate || "",
    sort_field: filters.sort_field || "",
    sort_order: filters.sort_order || "",
  };
}