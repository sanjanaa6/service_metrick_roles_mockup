import type { Lead } from "@/components/data-table/leads-column-config";

export const transformLead = (lead: any) => {
  const leadRecord: Lead[] = [
    {
      id: lead?.id,
      car: {
        car_number: lead?.vehicle?.registration_number,
        car_model: lead?.vehicle?.model,
      },
      service: lead?.module.name,
      status: lead?.lead_status,
      customer: {
        customer_name: lead?.vehicle?.owner?.name,
        customer_mobile: lead?.vehicle?.owner?.phone,
      },
      severity: "low",
      submodule: lead?.submodule?.name,
      created_by: lead?.created_by?.name ?? null,
      created_at: lead?.createdAt,
      duplicate: lead?.isDuplicate,
    },
  ];

  const customerData = {
    name: lead?.vehicle?.owner?.name,
    phone: lead?.vehicle?.owner?.phone,
    alternate_contact: lead?.vehicle?.owner?.alternate_contact,
    email: lead?.vehicle?.owner?.email,
  };

  const carData = {
    car_number: lead?.vehicle?.registration_number,
    make: lead?.vehicle?.make,
    model: lead?.vehicle?.model,
    branch: lead?.branch,
    color: lead?.vehicle?.color,
    registered_date: lead?.vehicle?.registered_date,
    vin_number: lead?.vehicle?.vin_number,
    chassis_number: lead?.vehicle?.chassis_number,
    engine_number: lead?.vehicle?.engine_number,
  };

  // Get submodule data dynamically based on submodule.name
  let submoduleName = lead?.submodule?.name?.toLowerCase();

  if (submoduleName === "extended warranty") {
    submoduleName = "extended_warranty";
  }

  const submoduleData = submoduleName ? lead?.[submoduleName] : undefined;

  return {
    leadRecord,
    customerData,
    carData,
    submoduleData, // dynamic data based on submodule.name
  };
};
