import type { Lead } from "@/components/data-table/leads-column-config";
import type { LeadApiResponse } from "@/types/common-types";

export const transformLeads = (apiLeads: LeadApiResponse[]): Lead[] => {
  return apiLeads.map((lead) => ({
    id: lead.id,

    car: {
      car_number: lead.vehicle.registration_number,
      car_model: lead.vehicle.model,
    },

    service: lead.module.name, // module → service

    status: lead.lead_status,

    customer: {
      customer_name: lead.vehicle.owner?.name,
      customer_mobile: lead.vehicle.owner?.phone,
    },

    severity: "medium", // dummy value as requested
    submodule: lead.submodule.name, // new field added

    created_by: lead.created_by?.name ?? null,

    created_at: lead.createdAt,

    purpose_of_visit_name: lead.purpose_of_visit?.reason ?? null,

    duplicate: lead.isDuplicate,
  }));
};
