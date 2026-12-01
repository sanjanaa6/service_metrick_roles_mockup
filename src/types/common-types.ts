export type User = {
  id?: string;
  email: string;
  name?: string;
  branch?: string;
  access?: string;
  role?: string;
  role_name?: string | null;
  org_id?: number;
  /**
   * System-level role from the `system_roles` lookup. "Admin" is the top level —
   * the business role named "SuperAdmin" maps to it. See `useIsAdmin` in @/lib/roles.
   */
  system_role?: string | null;
};

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: string;
  statusCode?: number;
}

export interface LeadRecord {
  id: number;
  car_number: string;
  customer_name: string | null;
  service_type: string | null;
  ticket_status: string | null;
  advisor_name: string | null;
  branch: string | null;
  DateAndTime: string | null;
  recommended: boolean;
  model_attestr: string | null;
  customer_mobile: string | null;
  created_at: string | null;

  // Add more fields as needed
}

export type LeadApiResponse = {
  id: number;
  lead_notes: string;
  lead_status: string;
  lead_type: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
  created_by: {
    id: number;
    name: string;
    email: string;
    emp_id?: string;
    phone_number?: string;
  } | null;
  updated_by?: string | null;
  isDuplicate: boolean;
  purpose_of_visit?: { id: number; reason: string } | null;

  vehicle: {
    id: number;
    registration_number: string;
    model: string;
    createdAt: string;
    updatedAt: string;
    createdBy: string | null;
    updatedBy: string | null;
    owner?: {
      name: string;
      phone: string;
    };
  };

  module: {
    id: number;
    name: string;
    createdAt: string;
    updatedAt: string;
    createdBy: string | null;
    updatedBy: string | null;
  };

  submodule: {
    id: number;
    name: string;
  };

  branch: {
    id: number;
    name: string;
    dealership: {
      id: number;
      name: string;
    };
    zone: {
      id: number;
      name: string;
    };
  };

  organization: {
    id: number;
    name: string;
  };

  policy: {
    id: number;
    insurance_provider: string;
    insurance_expiry_date: string;
    emission_expiry_date: string | null;
    fc_expiry_date: string | null;
  };
};

export interface AllLeadsPayload {
  pic: string;
  branch: string;
  status: string;
  type: string;
  severity: string;
  module: string;
  sub_module: string;
  created_from: string;
  created_to: string;
  follow_up_date_from: string;
  follow_up_date_to: string;
  // sort_order: string;
  limit: number;
  offset: number;
  policy_category: string;
  insurance_protect: string;
  insurance_expiry_from: string;
  insurance_expiry_to: string;
  emission_expiry_from: string;
  emission_expiry_to: string;
  fc_expiry_from: string;
  fc_expiry_to: string;
  battery_expiry_from: string;
  battery_expiry_to: string;
  extended_warranty_expiry_from: string;
  extended_warranty_expiry_to: string;
  search: string;
  recommendation: string;
  is_duplicate: string;
  sort_field: string;
  sort_order: string;
}

// export interface AllLeadsResponse {
//   cardDetails: {
//     total: number;
//     LeadLost: number;
//     LeadConversion: number;
//     LeadHot: number;
//   };
//   data: LeadRecord[];
//   total: number;
// }

export interface LeadsAggregate {
  total: number;
  trueTotal?: number;
  leadLost: number;
  leadConverted: number;
  qualifiedLead: number;
  followUp?: number;
  confirmed?: number;
  targetLead?: number;
  coldLead?: number;
  outOfReach?: number;
  reconnect?: number;
}

export interface AllLeadsResponse {
  data: LeadApiResponse[];
  aggregate: LeadsAggregate;
}
