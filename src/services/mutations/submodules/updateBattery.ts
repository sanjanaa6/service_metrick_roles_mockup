import api from "@/config/axios-instance";
import type { BatteryUpdatePayload } from "@/types/submodule-types";

export interface UpdateBatteryParams {
  leadId: number;
  batteryId: number;
  payload: BatteryUpdatePayload;
}

/**
 * Update battery details for a lead
 */
export const updateBattery = async ({
  leadId,
  batteryId,
  payload,
}: UpdateBatteryParams) => {
  return api.patch(`/leads/${leadId}/battery/${batteryId}`, payload);
};
