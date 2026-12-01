import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { updateInsurance } from "@/services/mutations/submodules/updateInsurance";
import type { InsuranceUpdatePayload } from "@/types/submodule-types";

interface UseUpdateInsuranceParams {
  leadId: number;
  insuranceId: number;
  payload: InsuranceUpdatePayload;
}

/**
 * Hook to update insurance details
 * No optimistic updates - UI waits for API response
 */
export const useUpdateInsurance = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ leadId, insuranceId, payload }: UseUpdateInsuranceParams) =>
      updateInsurance({ leadId, insuranceId, payload }),

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Insurance updated successfully");
    },

    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update insurance");
    },

    // Always refetch after error or success to ensure data consistency
    onSettled: (_data, _error, { leadId }) => {
      queryClient.invalidateQueries({ queryKey: ["leadDetails", leadId] });
    },
  });
};
