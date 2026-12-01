import api from "@/config/axios-instance";
import type { ExtendedWarrantyUpdatePayload } from "@/types/submodule-types";

export interface UpdateExtendedWarrantyParams {
  leadId: number;
  extendedWarrantyId: number;
  payload: ExtendedWarrantyUpdatePayload;
}

/**
 * Update extended warranty details for a lead
 */
export const updateExtendedWarranty = async ({
  leadId,
  extendedWarrantyId,
  payload,
}: UpdateExtendedWarrantyParams) => {
  return api.patch(
    `/leads/${leadId}/extended-warranty/${extendedWarrantyId}`,
    payload
  );
};
