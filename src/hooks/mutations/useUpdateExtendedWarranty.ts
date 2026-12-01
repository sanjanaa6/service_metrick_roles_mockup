import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { updateExtendedWarranty } from "@/services/mutations/submodules/updateExtendedWarranty";
import type { ExtendedWarrantyUpdatePayload } from "@/types/submodule-types";

interface UseUpdateExtendedWarrantyParams {
  leadId: number;
  extendedWarrantyId: number;
  payload: ExtendedWarrantyUpdatePayload;
}

/**
 * Hook to update extended warranty details with optimistic updates
 */
export const useUpdateExtendedWarranty = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      leadId,
      extendedWarrantyId,
      payload,
    }: UseUpdateExtendedWarrantyParams) =>
      updateExtendedWarranty({ leadId, extendedWarrantyId, payload }),

    // Optimistic update
    onMutate: async ({ leadId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["leadDetails", leadId] });

      const previousLead = queryClient.getQueryData(["leadDetails", leadId]);

      queryClient.setQueryData(["leadDetails", leadId], (old: any) => ({
        ...old,
        data: {
          ...old?.data,
          extended_warranty: {
            ...old?.data?.extended_warranty,
            ...payload,
          },
        },
      }));

      return { previousLead };
    },

    onError: (err: any, { leadId }, context) => {
      if (context?.previousLead) {
        queryClient.setQueryData(["leadDetails", leadId], context.previousLead);
      }
      toast.error(
        err?.response?.data?.message || "Failed to update extended warranty",
      );
    },

    onSettled: (_data, _error, { leadId }) => {
      queryClient.invalidateQueries({ queryKey: ["leadDetails", leadId] });
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Extended Warranty updated successfully");
    },
  });
};
