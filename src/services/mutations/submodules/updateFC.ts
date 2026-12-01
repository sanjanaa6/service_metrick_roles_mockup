import api from "@/config/axios-instance";
import type { FCUpdatePayload } from "@/types/submodule-types";

export interface UpdateFCParams {
  leadId: number;
  fcId: number;
  payload: FCUpdatePayload;
}

/**
 * Update FC (Fitness Certificate) details for a lead
 */
export const updateFC = async ({
  leadId,
  fcId,
  payload,
}: UpdateFCParams) => {
  return api.patch(`/leads/${leadId}/fc/${fcId}`, payload);
};
