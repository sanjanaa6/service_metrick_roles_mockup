import api from "@/config/axios-instance";
import type { EmissionUpdatePayload } from "@/types/submodule-types";

export interface UpdateEmissionParams {
  leadId: number;
  emissionId: number;
  payload: EmissionUpdatePayload;
}

/**
 * Update emission (PUCC) details for a lead
 */
export const updateEmission = async ({
  leadId,
  emissionId,
  payload,
}: UpdateEmissionParams) => {
  return api.patch(`/leads/${leadId}/emission/${emissionId}`, payload);
};
