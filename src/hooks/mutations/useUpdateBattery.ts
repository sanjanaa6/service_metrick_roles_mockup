import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { updateBattery } from "@/services/mutations/submodules/updateBattery";
import type { BatteryUpdatePayload } from "@/types/submodule-types";

interface UseUpdateBatteryParams {
  leadId: number;
  batteryId: number;
  payload: BatteryUpdatePayload;
}

/**
 * Hook to update battery details with optimistic updates
 */
export const useUpdateBattery = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ leadId, batteryId, payload }: UseUpdateBatteryParams) =>
      updateBattery({ leadId, batteryId, payload }),

    // Optimistic update
    onMutate: async ({ leadId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["leadDetails", leadId] });

      const previousLead = queryClient.getQueryData(["leadDetails", leadId]);

      queryClient.setQueryData(["leadDetails", leadId], (old: any) => ({
        ...old,
        data: {
          ...old?.data,
          battery: {
            ...old?.data?.battery,
            battery_expiry_date: payload.expiry_date,
          },
        },
      }));

      return { previousLead };
    },

    onError: (err: any, { leadId }, context) => {
      if (context?.previousLead) {
        queryClient.setQueryData(["leadDetails", leadId], context.previousLead);
      }
      toast.error(err?.response?.data?.message || "Failed to update battery");
    },

    onSettled: (_data, _error, { leadId }) => {
      queryClient.invalidateQueries({ queryKey: ["leadDetails", leadId] });
    },

    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      toast.success("Battery updated successfully");
    },
  });
};
