import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { updateEmission } from "@/services/mutations/submodules/updateEmission";
import type { EmissionUpdatePayload } from "@/types/submodule-types";

interface UseUpdateEmissionParams {
  leadId: number;
  emissionId: number;
  payload: EmissionUpdatePayload;
}

/**
 * Hook to update emission (PUCC) details with optimistic updates
 */
export const useUpdateEmission = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ leadId, emissionId, payload }: UseUpdateEmissionParams) =>
      updateEmission({ leadId, emissionId, payload }),

    // Optimistic update
    onMutate: async ({ leadId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["leadDetails", leadId] });

      const previousLead = queryClient.getQueryData(["leadDetails", leadId]);

      queryClient.setQueryData(["leadDetails", leadId], (old: any) => ({
        ...old,
        data: {
          ...old?.data,
          emission: {
            ...old?.data?.emission,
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
      toast.error(err?.response?.data?.message || "Failed to update emission");
    },

    onSettled: (_data, _error, { leadId }) => {
      queryClient.invalidateQueries({ queryKey: ["leadDetails", leadId] });
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Emission updated successfully");
    },
  });
};
