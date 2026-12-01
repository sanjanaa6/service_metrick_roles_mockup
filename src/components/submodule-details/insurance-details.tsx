import { CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";
import { InfoCard } from "./info-card";
import { useUpdateInsurance } from "@/hooks/mutations/useUpdateInsurance";
import { buildInsurancePayload } from "@/lib/validation/policy-validations";

interface InsuranceData {
  id?: number;
  third_party_expiry_date?: string;
  insurance_protect?: string;
  insurance_provider?: string;
  first_party_expiry_date?: string;
  insurance_policy_number?: string;
}

interface InsuranceDetailsProps {
  data?: InsuranceData;
  leadId: number;
}

const InsuranceDetails = ({ data, leadId }: InsuranceDetailsProps) => {
  const updateInsuranceMutation = useUpdateInsurance();

  const handleSave = async (values: Record<string, string | null>) => {
    if (!data?.id) {
      return;
    }

    console.log("Attempting to save with values:", values);
    console.log("Current insurance data:", data);

    // Build validated payload using centralized validation
    const payload = buildInsurancePayload(values, {
      insurance_provider: data?.insurance_provider,
      insurance_policy_number: data?.insurance_policy_number,
      third_party_expiry_date: data?.third_party_expiry_date,
      first_party_expiry_date: data?.first_party_expiry_date,
      insurance_protect: data?.insurance_protect,
    });

    // Only proceed if there are valid changes
    if (!payload) {
      console.log("No valid changes to save");
      return;
    }

    console.log("Validated payload:", payload);

    updateInsuranceMutation.mutate({
      leadId,
      insuranceId: data.id,
      payload,
    });
  };

  return (
    <div className="w-full max-w-8xl">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Insurance Details
          </CardTitle>
        </div>
      </CardHeader>

      <div className="px-6 pb-4">
        <div className="grid grid-cols-1 gap-4">
          <InfoCard
            icon={Shield}
            title="Insurance Details"
            subtitle="Active policy coverage information"
            isLoading={updateInsuranceMutation.isPending}
            items={[
              {
                key: "insurance_provider",
                title: "Insurance Provider",
                value: data?.insurance_provider,
                type: "text",
              },
              {
                key: "insurance_policy_number",
                title: "Insurance Policy Number",
                value: data?.insurance_policy_number,
                type: "text",
              },
              {
                key: "expiry_date",
                title: "Third Party Expiry Date",
                value: data?.third_party_expiry_date,
                type: "date",
              },
              {
                key: "first_party_expiry_date",
                title: "First Party Expiry Date",
                value: data?.first_party_expiry_date,
                type: "date",
              },
              {
                key: "insurance_protect",
                title: "Insurance Protect",
                value: data?.insurance_protect,
                type: "select",
                options: [
                  { label: "Toyota Protect", value: "Toyota Protect" },
                  { label: "Non Toyota Protect", value: "Non Toyota Protect" },
                ],
              },
            ]}
            onSave={handleSave}
          />
        </div>
      </div>
    </div>
  );
};

export default InsuranceDetails;
