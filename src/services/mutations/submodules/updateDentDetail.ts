import api from "@/config/axios-instance";

export interface UpdateDentDetailPayload {
  citation?: string | null;
  location?: string | null;
  damage_type?: string | null;
  severity?: string | null;
}

export interface UpdateDentDetailParams {
  leadId: number;
  dentId: number;
  dentImageId: number;
  dentDetailId: number;
  payload: UpdateDentDetailPayload;
}

export const updateDentDetail = async ({
  leadId,
  dentId,
  dentImageId,
  dentDetailId,
  payload,
}: UpdateDentDetailParams) => {
  return api.patch(
    `/leads/${leadId}/dent/${dentId}/dent-image/${dentImageId}/dent-detail/${dentDetailId}`,
    payload
  );
};
