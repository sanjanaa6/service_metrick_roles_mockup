import api from "@/config/axios-instance";

// ============ Lead Details Types ============
export interface UpdateLeadPayload {
  lead_notes?: string | null;
  lead_status?: string | null;
  follow_up_date?: string | null;
  update_notes?: string | null;
  update_reason_id?: number | null;
  revenue_generated?: number | null;
}

export interface UpdateLeadParams {
  leadId: number;
  payload: UpdateLeadPayload;
}

// ============ Vehicle Details Types ============
export interface UpdateVehiclePayload {
  make?: string;
  model?: string;
  color?: string;
  registered_date?: string;
  vin_number?: string;
  chassis_number?: string;
  engine_number?: string;
  // registration_number is non-editable, so not included
}

export interface UpdateVehicleParams {
  leadId: number;
  payload: UpdateVehiclePayload;
}

// ============ Owner Details Types ============
export interface UpdateOwnerPayload {
  name?: string;
  phone?: string;
  alternate_contact?: string;
  email?: string;
}

export interface UpdateOwnerParams {
  leadId: number;
  payload: UpdateOwnerPayload;
}

/**
 * Update lead-specific details (notes, status, etc.)
 */
export const updateLeadDetails = async ({
  leadId,
  payload,
}: UpdateLeadParams) => {
  return api.put(`/leads/${leadId}`, payload);
};

/**
 * Update vehicle/car details for a lead
 */
export const updateVehicleDetails = async ({
  leadId,
  payload,
}: UpdateVehicleParams) => {
  return api.put(`/leads/${leadId}/vehicles`, payload);
};

/**
 * Update owner/customer details for a lead
 */
export const updateOwnerDetails = async ({
  leadId,
  payload,
}: UpdateOwnerParams) => {
  return api.put(`/leads/${leadId}/owners`, payload);
};

// ============ Vehicle Replacement Types ============
export interface ReplaceVehiclePayload {
  old_car_number: string;
  new_car_number: string;
  lead_id: number;
}

export const replaceVehicle = async (payload: ReplaceVehiclePayload) => {
  return api.post("/leads/vehicles/replace", payload);
};
