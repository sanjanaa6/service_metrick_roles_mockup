export interface OnboardingSubmodule {
  id: number;
  name: string;
  module: { id: number; name: string } | null;
}

export interface OnboardingRole {
  id: number;
  name: string;
}

export type OnboardingPolicyKind =
  | "generic"
  | "superadmin"
  | "branch_admin"
  | "module_manager"
  | "pic"
  | "service_advisor";
export type OnboardingBranchSelection = "organization" | "multiple" | "single";
export type OnboardingSubmoduleSelection = "all" | "multiple" | "fixed" | "none";
export type OnboardingReportingPolicy = "none" | "caller" | "module_manager" | "team_lead";

export type OnboardingScope = "none" | "own" | "organization";

export interface OnboardingPolicy {
  policy_kind: OnboardingPolicyKind;
  branch_selection: OnboardingBranchSelection;
  submodule_selection: OnboardingSubmoduleSelection;
  fixed_submodule_id: number | null;
  fixed_submodule?: { id: number; name: string } | null;
  reporting_policy: OnboardingReportingPolicy;
  onboard_scope: OnboardingScope;
  contact_edit_scope: OnboardingScope;
  onboardable_role_ids: number[];
}

export type OnboardingPolicyInput = Pick<
  OnboardingPolicy,
  | "policy_kind"
  | "branch_selection"
  | "submodule_selection"
  | "fixed_submodule_id"
  | "reporting_policy"
  | "onboard_scope"
  | "contact_edit_scope"
  | "onboardable_role_ids"
>;

export interface RoleOnboardingOptions {
  policy: OnboardingPolicy | null;
  branches: OnboardingBranch[];
  submodules: OnboardingSubmodule[];
  reporting_candidates: BranchUserReportingOption[];
}

export interface OnboardingBranchSubmodule {
  id: number;
  name: string;
  potential_revenue: number | null;
}

export interface OnboardingBranch {
  id: number;
  name: string;
  submodules: OnboardingBranchSubmodule[];
}

export interface CreateBranchPayload {
  name: string;
  submodules?: { submodule_id: number; potential_revenue?: number | null }[];
}

export interface CreateBranchResponse {
  branchId: number;
  name: string;
}

export interface CreateOnboardingUserPayload {
  name: string;
  email: string;
  phone_number?: string;
  employee_id?: string;
  role_id?: number;
  branch_id?: number;
  branch_ids?: number[];
  reporting_to?: number;
  submodule_ids?: number[];
  submodules?: { submodule_id: number }[];
}

export interface CreateOnboardingUserResponse {
  userId: string;
  email: string;
}

export interface BranchUser {
  user_id: string;
  name: string;
  email: string;
  phone_number: string | null;
  employee_id: string | null;
  reporting_to: { id: number; name: string } | null;
  role: { id: number; name: string } | null;
  /** extra roles on top of the primary one (multi-role); empty for Service Advisors */
  additional_roles?: { id: number; name: string }[];
  submodules: { id: number; name: string }[];
  branch_ids?: number[];
  is_active?: boolean;
  /** The update-user endpoint is available for this caller and row. */
  can_edit?: boolean;
  /** Server-computed: caller's policy allows editing this user's email/phone. */
  can_edit_contact?: boolean;
}

export interface PaginatedBranchUsers {
  items: BranchUser[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface BranchUserReportingOption {
  user_id: number;
  name: string;
}
