import api from "@/config/axios-instance";

export interface CreateDentDetailPayload {
  citation?: string | null;
  location?: string | null;
  damage_type?: string | null;
  severity?: string | null;
}

export interface CreateDentDetailParams {
  leadId: number;
  dentId: number;
  dentImageId: number;
  payload: CreateDentDetailPayload;
}

export const createDentDetail = async ({
  leadId,
  dentId,
  dentImageId,
  payload,
}: CreateDentDetailParams) => {
  return api.post(
    `/leads/${leadId}/dent/${dentId}/dent-image/${dentImageId}/dent-detail`,
    payload,
  );
};
