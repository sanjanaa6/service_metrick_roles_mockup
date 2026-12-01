import { CardHeader, CardTitle } from "@/components/ui/card";
import { TestTube } from "lucide-react";
import { InfoCard } from "./info-card";
import { useUpdateEmission } from "@/hooks/mutations/useUpdateEmission";
import { buildEmissionPayload } from "@/lib/validation/policy-validations";

interface EmissionData {
  id?: number;
  expiry_date?: string;
}

interface EmissionDetailsProps {
  data?: EmissionData;
  leadId: number;
}

const EmissionDetails = ({ data, leadId }: EmissionDetailsProps) => {
  const updateEmissionMutation = useUpdateEmission();

  const handleSave = async (values: Record<string, string | null>) => {
    if (!data?.id) {
      return;
    }

    // Build validated payload using centralized validation
    const payload = buildEmissionPayload(values, {
      expiry_date: data?.expiry_date,
    });

    // Only proceed if there are valid changes
    if (!payload) {
      console.log("No valid changes to save");
      return;
    }

    updateEmissionMutation.mutate({
      leadId,
      emissionId: data.id,
      payload,
    });
  };

  return (
    <div className="w-full max-w-8xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Emission Details
          </CardTitle>
        </div>
      </CardHeader>

      <div className="px-6 pb-4">
        <div className="grid grid-cols-1 gap-4">
          <InfoCard
            icon={TestTube}
            title="Emission Test"
            subtitle="PUC certificate validity"
            isLoading={updateEmissionMutation.isPending}
            items={[
              {
                key: "expiry_date",
                title: "Expiry Date",
                value: data?.expiry_date,
                type: "date",
              },
            ]}
            onSave={handleSave}
          />
        </div>
      </div>
    </div>
  );
};

export default EmissionDetails;
