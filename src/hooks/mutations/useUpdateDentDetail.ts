import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  updateDentDetail,
  type UpdateDentDetailPayload,
} from "@/services/mutations/submodules/updateDentDetail";

interface UseUpdateDentDetailParams {
  leadId: number;
  dentId: number;
  dentImageId: number;
  dentDetailId: number;
  payload: UpdateDentDetailPayload;
}

export const useUpdateDentDetail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      leadId,
      dentId,
      dentImageId,
      dentDetailId,
      payload,
    }: UseUpdateDentDetailParams) =>
      updateDentDetail({
        leadId,
        dentId,
        dentImageId,
        dentDetailId,
        payload,
      }),

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Damage details updated successfully");
    },

    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || "Failed to update damage details"
      );
    },

    onSettled: (_data, _error, { leadId }) => {
      queryClient.refetchQueries({ queryKey: ["leadDetails", leadId] });
    },
  });
};
