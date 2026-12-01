import { CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardCheck } from "lucide-react";
import { InfoCard } from "./info-card";
import { useUpdateFC } from "@/hooks/mutations/useUpdateFC";
import { buildFCPayload } from "@/lib/validation/policy-validations";

interface FCData {
  id?: number;
  expiry_date?: string;
}

interface FCDetailsProps {
  data?: FCData;
  leadId: number;
}

const FCDetails = ({ data, leadId }: FCDetailsProps) => {
  const updateFCMutation = useUpdateFC();

  const handleSave = async (values: Record<string, string | null>) => {
    if (!data?.id) {
      return;
    }

    // Build validated payload using centralized validation
    const payload = buildFCPayload(values, {
      expiry_date: data?.expiry_date,
    });

    // Only proceed if there are valid changes
    if (!payload) {
      console.log("No valid changes to save");
      return;
    }

    updateFCMutation.mutate({
      leadId,
      fcId: data.id,
      payload,
    });
  };

  return (
    <div className="w-full max-w-8xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Fitness Certificate Details
          </CardTitle>
        </div>
      </CardHeader>

      <div className="px-6 pb-4">
        <div className="grid grid-cols-1 gap-4">
          <InfoCard
            icon={ClipboardCheck}
            title="Fitness Certificate"
            subtitle="Vehicle fitness validity"
            isLoading={updateFCMutation.isPending}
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

export default FCDetails;
