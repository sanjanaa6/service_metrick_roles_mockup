import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createDentDetail,
  type CreateDentDetailPayload,
} from "@/services/mutations/submodules/createDentDetail";

interface UseCreateDentDetailParams {
  leadId: number;
  dentId: number;
  dentImageId: number;
  payload: CreateDentDetailPayload;
}

export const useCreateDentDetail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      leadId,
      dentId,
      dentImageId,
      payload,
    }: UseCreateDentDetailParams) =>
      createDentDetail({ leadId, dentId, dentImageId, payload }),

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Damage created successfully");
    },

    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to create damage");
    },

    onSettled: (_data, _error, { leadId }) => {
      queryClient.refetchQueries({ queryKey: ["leadDetails", leadId] });
    },
  });
};
