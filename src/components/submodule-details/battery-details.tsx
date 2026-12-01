import { CardHeader, CardTitle } from "@/components/ui/card";
import { Battery } from "lucide-react";
import { InfoCard } from "./info-card";
import { useUpdateBattery } from "@/hooks/mutations/useUpdateBattery";
import { buildBatteryPayload } from "@/lib/validation/policy-validations";

interface BatteryData {
  id?: number;
  battery_expiry_date?: string;
  registration_date?: string;
}

interface BatteryDetailsProps {
  data?: BatteryData;
  leadId: number;
}

const BatteryDetails = ({ data, leadId }: BatteryDetailsProps) => {
  const updateBatteryMutation = useUpdateBattery();

  const handleSave = async (values: Record<string, string | null>) => {
    if (!data?.id) {
      return;
    }

    // Build validated payload using centralized validation
    const payload = buildBatteryPayload(values, {
      battery_expiry_date: data?.battery_expiry_date,
    });

    // Only proceed if there are valid changes
    if (!payload) {
      console.log("No valid changes to save");
      return;
    }

    updateBatteryMutation.mutate({
      leadId,
      batteryId: data.id,
      payload,
    });
  };

  return (
    <div className="w-full max-w-8xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Battery Details
          </CardTitle>
        </div>
      </CardHeader>

      <div className="px-6 pb-4">
        <div className="grid grid-cols-1 gap-4">
          <InfoCard
            icon={Battery}
            title="Battery Test"
            subtitle="Battery health and expiry information"
            isLoading={updateBatteryMutation.isPending}
            items={[
              {
                key: "registration_date",
                title: "Registration Date",
                value: data?.registration_date,
                type: "date",
                editable: false,
              },
              {
                key: "battery_expiry_date",
                title: "Expiry Date",
                value: data?.battery_expiry_date,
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

export default BatteryDetails;
