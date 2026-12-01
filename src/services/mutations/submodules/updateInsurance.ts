import api from "@/config/axios-instance";
import type { InsuranceUpdatePayload } from "@/types/submodule-types";

export interface UpdateInsuranceParams {
  leadId: number;
  insuranceId: number;
  payload: InsuranceUpdatePayload;
}

/**
 * Update insurance details for a lead
 */
export const updateInsurance = async ({
  leadId,
  insuranceId,
  payload,
}: UpdateInsuranceParams) => {
  return api.patch(`/leads/${leadId}/insurance/${insuranceId}`, payload);
};
