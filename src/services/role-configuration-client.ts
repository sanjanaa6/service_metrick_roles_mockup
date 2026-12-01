export type RoleConfigurationPlatform = "web" | "mobile";

export type RoleCapabilityDefinition = {
  key: string;
  kind: "api" | "screen" | "policy";
  resource: string;
  action: string | null;
  supportedPlatforms: RoleConfigurationPlatform[];
  isProtected: boolean;
  isDelegable: boolean;
};

export type RoleConfiguration = {
  role: {
    id: number;
    name: string;
    hierarchy_level: number;
    system_role_name: string | null;
    access_level: "read" | "write";
    can_assign_leads: boolean;
    can_manage_users: boolean;
    can_manage_roles: boolean;
    can_manage_branches: boolean;
    can_import_data: boolean;
    allowed_platforms: RoleConfigurationPlatform[];
  };
  capability_keys: string[];
  available_capabilities: RoleCapabilityDefinition[];
  source: "legacy" | "explicit" | "system";
  locked: boolean;
};

export type UpdateRoleConfigurationInput = {
  allowed_platforms: RoleConfigurationPlatform[];
  capability_keys: string[];
};

export type CreateRoleConfigurationInput = UpdateRoleConfigurationInput & {
  name: string;
  hierarchy_level: number;
};

type HttpClient = {
  get: (url: string) => Promise<{ data: unknown }>;
  put: (url: string, body: UpdateRoleConfigurationInput) => Promise<{ data: unknown }>;
  post: (url: string, body: CreateRoleConfigurationInput) => Promise<{ data: unknown }>;
};

const unwrap = (payload: unknown): RoleConfiguration => {
  const envelope = payload as { success?: boolean; data?: RoleConfiguration; message?: string };
  if (!envelope?.success || !envelope.data) {
    throw new Error(envelope?.message ?? "Role configuration request failed");
  }
  return envelope.data;
};

export const getRoleConfiguration = async (
  client: Pick<HttpClient, "get">,
  roleId: number,
): Promise<RoleConfiguration> => unwrap((await client.get(`/onboarding/roles/${roleId}/configuration`)).data);

export const updateRoleConfiguration = async (
  client: Pick<HttpClient, "put">,
  roleId: number,
  input: UpdateRoleConfigurationInput,
): Promise<RoleConfiguration> =>
  unwrap((await client.put(`/onboarding/roles/${roleId}/configuration`, input)).data);

export const createRoleConfiguration = async (
  client: Pick<HttpClient, "post">,
  input: CreateRoleConfigurationInput,
): Promise<RoleConfiguration> =>
  unwrap((await client.post("/onboarding/role-configurations", input)).data);

type PolicyHttpClient = {
  get: (url: string) => Promise<{ data: unknown }>;
  put: (url: string, body: OnboardingPolicyInput) => Promise<{ data: unknown }>;
  delete: (url: string) => Promise<{ data: unknown }>;
};

export type ActiveRoleOnboardingPolicy = OnboardingPolicy & {
  role_id: number;
  role: { id: number; name: string; hierarchy_level: number };
  fixed_submodule: { id: number; name: string } | null;
  active: boolean;
};

export type RoleOnboardingPolicy = OnboardingPolicy & {
  role_id: number;
  active: boolean;
};

const unwrapPolicy = (payload: unknown): RoleOnboardingPolicy | null => {
  const envelope = payload as {
    success?: boolean;
    data?: RoleOnboardingPolicy | null;
    message?: string;
  };
  if (!envelope?.success) {
    throw new Error(envelope?.message ?? "Onboarding policy request failed");
  }
  return envelope.data ?? null;
};

const unwrapActivePolicies = (payload: unknown): ActiveRoleOnboardingPolicy[] => {
  const envelope = payload as {
    success?: boolean;
    data?: ActiveRoleOnboardingPolicy[];
    message?: string;
  };
  if (!envelope?.success || !Array.isArray(envelope.data)) {
    throw new Error(envelope?.message ?? "Active onboarding policies request failed");
  }
  return envelope.data;
};

export const getActiveRoleOnboardingPolicies = async (
  client: Pick<PolicyHttpClient, "get">,
): Promise<ActiveRoleOnboardingPolicy[]> =>
  unwrapActivePolicies((await client.get("/onboarding/role-onboarding-policies")).data);

export const getRoleOnboardingPolicy = async (
  client: Pick<PolicyHttpClient, "get">,
  roleId: number,
): Promise<RoleOnboardingPolicy | null> =>
  unwrapPolicy((await client.get(`/onboarding/roles/${roleId}/onboarding-policy`)).data);

export const updateRoleOnboardingPolicy = async (
  client: Pick<PolicyHttpClient, "put">,
  roleId: number,
  input: OnboardingPolicyInput,
): Promise<RoleOnboardingPolicy> => {
  const policy = unwrapPolicy(
    (
      await client.put(`/onboarding/roles/${roleId}/onboarding-policy`, input)
    ).data,
  );
  if (!policy) throw new Error("Onboarding policy was not returned");
  if (policy.role_id !== roleId) {
    throw new Error("Onboarding policy was saved for a different role");
  }
  return policy;
};

export const deactivateRoleOnboardingPolicy = async (
  client: Pick<PolicyHttpClient, "delete">,
  roleId: number,
): Promise<void> => {
  const envelope = (await client.delete(`/onboarding/roles/${roleId}/onboarding-policy`)).data as {
    success?: boolean;
    message?: string;
  };
  if (!envelope?.success) {
    throw new Error(envelope?.message ?? "Could not deactivate onboarding policy");
  }
};
import type {
  OnboardingPolicy,
  OnboardingPolicyInput,
} from "@/types/onboarding-types";
