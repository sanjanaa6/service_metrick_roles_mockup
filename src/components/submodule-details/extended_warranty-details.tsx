import { CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";
import { InfoCard } from "./info-card";
import { useUpdateExtendedWarranty } from "@/hooks/mutations/useUpdateExtendedWarranty";
import { buildExtendedWarrantyPayload } from "@/lib/validation/policy-validations";

interface ExtendedWarrantyData {
  id?: number;
  oe_warranty_expiry?: string;
  expiry_date?: string;
}

interface ExtendedWarrantyDetailsProps {
  data?: ExtendedWarrantyData;
  leadId: number;
}

const ExtendedWarrantyDetails = ({
  data,
  leadId,
}: ExtendedWarrantyDetailsProps) => {
  const updateExtendedWarrantyMutation = useUpdateExtendedWarranty();

  const handleSave = async (values: Record<string, string | null>) => {
    if (!data?.id) {
      return;
    }

    // Build validated payload using centralized validation
    const payload = buildExtendedWarrantyPayload(values, {
      oe_warranty_expiry: data?.oe_warranty_expiry,
    });

    // Only proceed if there are valid changes
    if (!payload) {
      console.log("No valid changes to save");
      return;
    }

    updateExtendedWarrantyMutation.mutate({
      leadId,
      extendedWarrantyId: data.id,
      payload,
    });
  };

  return (
    <div className="w-full max-w-8xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Extended Warranty Details
          </CardTitle>
        </div>
      </CardHeader>

      <div className="px-6 pb-4">
        <div className="grid grid-cols-1 gap-4">
          <InfoCard
            icon={ShieldCheck}
            title="OE Warranty"
            subtitle="Warranty coverage information"
            isLoading={updateExtendedWarrantyMutation.isPending}
            items={[
              {
                key: "oe_warranty_expiry",
                title: "OE Warranty Expiry Date",
                value: data?.oe_warranty_expiry,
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

export default ExtendedWarrantyDetails;
