import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { updateFC } from "@/services/mutations/submodules/updateFC";
import type { FCUpdatePayload } from "@/types/submodule-types";

interface UseUpdateFCParams {
  leadId: number;
  fcId: number;
  payload: FCUpdatePayload;
}

/**
 * Hook to update FC (Fitness Certificate) details with optimistic updates
 */
export const useUpdateFC = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ leadId, fcId, payload }: UseUpdateFCParams) =>
      updateFC({ leadId, fcId, payload }),

    // Optimistic update
    onMutate: async ({ leadId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["leadDetails", leadId] });

      const previousLead = queryClient.getQueryData(["leadDetails", leadId]);

      queryClient.setQueryData(["leadDetails", leadId], (old: any) => ({
        ...old,
        data: {
          ...old?.data,
          fc: {
            ...old?.data?.fc,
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
        err?.response?.data?.message || "Failed to update fitness certificate",
      );
    },

    onSettled: (_data, _error, { leadId }) => {
      queryClient.invalidateQueries({ queryKey: ["leadDetails", leadId] });
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Fitness Certificate updated successfully");
    },
  });
};
