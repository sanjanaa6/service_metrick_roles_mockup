import exportedRolesData from "./exported-roles.json";
import exportedUsersData from "./exported-users.json";
import { PRODUCT_SCREEN_KEYS, MOBILE_SCREEN_KEYS } from "@/authorization/capability-contract";
import type {
  ActiveRoleOnboardingPolicy,
  CreateRoleConfigurationInput,
  RoleCapabilityDefinition,
  RoleConfiguration,
  RoleConfigurationPlatform,
  RoleOnboardingPolicy,
  UpdateRoleConfigurationInput,
} from "@/services/role-configuration-client";
import type {
  BranchUser,
  OnboardingBranch,
  OnboardingPolicy,
  OnboardingPolicyInput,
  OnboardingRole,
  OnboardingSubmodule,
} from "@/types/onboarding-types";

type RawPermissionCatalogItem = {
  id: number;
  key: string;
  kind: "api" | "screen" | "policy";
  resource: string;
  action: string | null;
  supported_platforms: RoleConfigurationPlatform[];
  is_active: boolean;
  is_protected: boolean;
  is_delegable: boolean;
};

type RawRole = {
  id: number;
  name: string;
  organizationId: number;
  system_role_id: number | null;
  system_role_name: string | null;
  access_level: "read" | "write";
  hierarchy_level: number;
  can_assign_leads: boolean;
  can_manage_users: boolean;
  can_manage_roles: boolean;
  can_manage_branches: boolean;
  can_import_data: boolean;
  auto_assign_target: string;
  allowed_platforms: RoleConfigurationPlatform[];
  granted_keys: string[];
};

const availableCapabilities: RoleCapabilityDefinition[] = (
  Object.values(
    exportedRolesData.permission_catalog,
  ) as unknown as RawPermissionCatalogItem[]
)
  .filter((item) => item.is_active !== false)
  .map((item) => ({
    key: item.key,
    kind: item.kind,
    resource: item.resource,
    action: item.action,
    supportedPlatforms: item.supported_platforms,
    isProtected: item.is_protected,
    isDelegable: item.is_delegable,
  }));

const submodules: OnboardingSubmodule[] = exportedRolesData.sub_modules.map((sm) => ({
  id: sm.id,
  name: sm.name,
  module: { id: sm.moduleId, name: sm.module_name },
}));

const initialBranches: OnboardingBranch[] = exportedRolesData.branches.map((b) => ({
  id: b.id,
  name: b.name.trim(),
  submodules: submodules.map((sm) => ({
    id: sm.id,
    name: sm.name,
    potential_revenue: 150000,
  })),
}));

const accountsExecutiveRole: RawRole = {
  id: 15,
  name: "Accounts Executive",
  organizationId: 1,
  system_role_id: null,
  system_role_name: "Finance",
  access_level: "write",
  hierarchy_level: 30,
  can_assign_leads: false,
  can_manage_users: false,
  can_manage_roles: false,
  can_manage_branches: false,
  can_import_data: false,
  auto_assign_target: "none",
  allowed_platforms: ["web"],
  granted_keys: [
    "context.read",
    "incentives.config.manage",
    "incentives.config.read",
    "incentives.payouts.export",
    "incentives.payouts.read",
    "incentives.payouts.settle",
    "incentives.payouts.submit",
    "incentives.reports.read",
    "incentives.schedule.manage",
    "platform.web.access",
    "roles.read",
    "screen.incentive-config.view",
    "screen.incentive-payouts.view",
    "screen.incentive-reports.view",
    "users.read",
  ],
};

const teamLeadRole: RawRole = {
  id: 16,
  name: "Team Lead",
  organizationId: 1,
  system_role_id: 4,
  system_role_name: "Manager",
  access_level: "write",
  hierarchy_level: 35,
  can_assign_leads: true,
  can_manage_users: false,
  can_manage_roles: false,
  can_manage_branches: false,
  can_import_data: false,
  auto_assign_target: "none",
  allowed_platforms: ["web"],
  granted_keys: [
    "analytics.read",
    "context.read",
    "leads.read",
    "platform.web.access",
    "reports.descendants",
    "roles.read",
    "screen.dashboard.view",
    "users.read",
  ],
};

const initialRoles: RoleConfiguration[] = [
  ...(exportedRolesData.roles as RawRole[]),
  accountsExecutiveRole,
  teamLeadRole,
].map((r) => {
  const isAdmin = r.system_role_name === "Admin" || r.name.toLowerCase() === "superadmin";
  const keys = isAdmin
    ? Array.from(new Set([...r.granted_keys, "platform.role-management.admin"]))
    : [...r.granted_keys];

  return {
    role: {
      id: r.id,
      name: r.name,
      hierarchy_level: r.hierarchy_level,
      system_role_name: r.system_role_name,
      access_level: r.access_level,
      can_assign_leads: r.can_assign_leads,
      can_manage_users: r.can_manage_users,
      can_manage_roles: r.can_manage_roles,
      can_manage_branches: r.can_manage_branches,
      can_import_data: r.can_import_data,
      allowed_platforms: [...r.allowed_platforms],
    },
    capability_keys: keys,
    available_capabilities: availableCapabilities,
    source: isAdmin ? "system" : "explicit",
    locked: isAdmin,
  };
});

const inferUserSubmodules = (roleName: string | null) => {
  if (!roleName) return [];
  const lower = roleName.toLowerCase();
  if (lower.includes("superadmin")) return submodules.map((s) => ({ id: s.id, name: s.name }));
  const matched = submodules.filter((s) => lower.includes(s.name.toLowerCase()));
  return matched.map((s) => ({ id: s.id, name: s.name }));
};

const TEAM_LEAD_BY_BRANCH: Record<number, { id: number; name: string }> = {
  1: { id: 355, name: "Aravind Menon" },
  20: { id: 356, name: "Deepak Rao" },
  21: { id: 357, name: "Prashanth Nair" },
};

const inferReportingManager = (
  roleId: number | null,
  branchId: number,
  rolesList: RoleConfiguration[],
): { id: number; name: string } | null => {
  if (!roleId || roleId === 1 || roleId === 15 || roleId === 16) return null;
  const role = rolesList.find((r) => r.role.id === roleId);
  if (!role) return null;
  if (role.role.system_role_name === "Service Advisor") {
    return TEAM_LEAD_BY_BRANCH[branchId] ?? TEAM_LEAD_BY_BRANCH[1];
  }
  if (role.role.system_role_name === "PIC") {
    return { id: 11, name: "Ravi" };
  }
  return { id: 1, name: "Allen" };
};

const extraMockUsers: Array<{
  id: number;
  name: string;
  email: string;
  emp_id: string | null;
  phone_number: string;
  organizationId: number;
  primary_role_id: number;
  primary_role_name: string;
  additional_role_ids: number[];
  fixed_branch_id?: number;
}> = [
  {
    id: 353,
    name: "Sanjana",
    email: "sanjana@gmail.com",
    emp_id: "NT-001",
    phone_number: "+919845000353",
    organizationId: 1,
    primary_role_id: 1,
    primary_role_name: "SuperAdmin",
    additional_role_ids: [],
  },
  {
    id: 354,
    name: "Kavya",
    email: "kavya@nanditoyota.com",
    emp_id: "NT-002",
    phone_number: "+919845000354",
    organizationId: 1,
    primary_role_id: 15,
    primary_role_name: "Accounts Executive",
    additional_role_ids: [],
  },
  {
    id: 355,
    name: "Aravind Menon",
    email: "aravind.tl@nanditoyota.com",
    emp_id: "NT-TL-001",
    phone_number: "+919845000355",
    organizationId: 1,
    primary_role_id: 16,
    primary_role_name: "Team Lead",
    additional_role_ids: [],
    fixed_branch_id: 1,
  },
  {
    id: 356,
    name: "Deepak Rao",
    email: "deepak.tl@nanditoyota.com",
    emp_id: "NT-TL-002",
    phone_number: "+919845000356",
    organizationId: 1,
    primary_role_id: 16,
    primary_role_name: "Team Lead",
    additional_role_ids: [],
    fixed_branch_id: 20,
  },
  {
    id: 357,
    name: "Prashanth Nair",
    email: "prashanth.tl@nanditoyota.com",
    emp_id: "NT-TL-003",
    phone_number: "+919845000357",
    organizationId: 1,
    primary_role_id: 16,
    primary_role_name: "Team Lead",
    additional_role_ids: [],
    fixed_branch_id: 21,
  },
];

// Spread seeded Service Advisors cleanly so Branch 1 Team Lead starts with an active multi-SA team
const SA_INITIAL_BRANCH_MAP: Record<number, number> = {
  21: 1,
  22: 1,
  23: 1,
  24: 1,
  25: 20,
  26: 20,
  27: 21,
};

const initialUsers: BranchUser[] = [...extraMockUsers, ...exportedUsersData].map((u, idx) => {
  const primaryRole = initialRoles.find((r) => r.role.id === u.primary_role_id);
  const additionalRoles = (u.additional_role_ids ?? [])
    .map((id) => initialRoles.find((r) => r.role.id === id))
    .filter((r): r is RoleConfiguration => Boolean(r))
    .map((r) => ({ id: r.role.id, name: r.role.name }));

  const fixedBranch = "fixed_branch_id" in u ? u.fixed_branch_id : undefined;
  const singleBranchId =
    fixedBranch ??
    (u.primary_role_id === 14 ? SA_INITIAL_BRANCH_MAP[u.id] : undefined) ??
    initialBranches[idx % initialBranches.length].id;

  const assignedBranchIds =
    u.primary_role_id === 1 || u.primary_role_id === 15
      ? initialBranches.map((b) => b.id)
      : [singleBranchId];

  return {
    user_id: String(u.id),
    name: u.name.trim(),
    email: u.email,
    phone_number: u.phone_number,
    employee_id: u.emp_id || null,
    reporting_to: inferReportingManager(u.primary_role_id, assignedBranchIds[0], initialRoles),
    role: primaryRole ? { id: primaryRole.role.id, name: primaryRole.role.name } : null,
    additional_roles: additionalRoles,
    submodules: inferUserSubmodules(u.primary_role_name),
    branch_ids: assignedBranchIds,
    is_active: true,
    can_edit: true,
    can_edit_contact: true,
  };
});

class MockAdminStore {
  activeRoleId = 1;
  roles: RoleConfiguration[] = initialRoles;
  branches: OnboardingBranch[] = initialBranches;
  submodules: OnboardingSubmodule[] = submodules;
  users: BranchUser[] = initialUsers;
  policies = new Map<number, RoleOnboardingPolicy>();
  nextRoleId = Math.max(...initialRoles.map((r) => r.role.id), 16) + 1;
  nextBranchId = Math.max(...initialBranches.map((b) => b.id), 31) + 1;
  nextUserId = Math.max(...exportedUsersData.map((u) => u.id), 357) + 1;
  version = 0;
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = () => this.version;

  notify() {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }

  getOnboardingRoles(): OnboardingRole[] {
    return this.roles.map((r) => ({ id: r.role.id, name: r.role.name }));
  }

  getCapabilityContract(activeRoleId = this.activeRoleId) {
    const roleConfig = this.roles.find((r) => r.role.id === activeRoleId) ?? this.roles[0];
    const caps = new Set(roleConfig.capability_keys);
    const hasWeb =
      roleConfig.role.allowed_platforms.includes("web") && caps.has("platform.web.access");
    const hasMobile =
      roleConfig.role.allowed_platforms.includes("mobile") && caps.has("platform.mobile.access");

    const screens = [
      ...PRODUCT_SCREEN_KEYS.map((key) => {
        const needsAdmin =
          key === "audit-log" || key === "lead-rules" || key === "role-management";
        const hasAdmin = caps.has("platform.role-management.admin");
        const hasScreen =
          key === "audit-log" || key === "lead-rules"
            ? hasAdmin
            : caps.has(`screen.${key}.view`) && (!needsAdmin || hasAdmin);
        return {
          key,
          visible: hasWeb && hasScreen,
        };
      }),
      ...MOBILE_SCREEN_KEYS.map((key) => ({
        key,
        visible: hasMobile && caps.has(`screen.${key}.view`),
      })),
    ];

    return {
      contractVersion: 1 as const,
      authorizationVersion: "2026-12-01-mockup",
      generatedAt: new Date().toISOString(),
      platforms: roleConfig.role.allowed_platforms,
      capabilities: Array.from(caps),
      screens,
      scopeHints: {
        leads: { assignedOnly: false, reportingScope: "descendants" as const },
      },
    };
  }

  getRoleConfiguration(roleId: number): RoleConfiguration | undefined {
    const found = this.roles.find((r) => r.role.id === roleId);
    if (!found) return undefined;
    return {
      ...found,
      role: { ...found.role, allowed_platforms: [...found.role.allowed_platforms] },
      capability_keys: [...found.capability_keys],
    };
  }

  updateRoleConfiguration(roleId: number, input: UpdateRoleConfigurationInput): RoleConfiguration {
    const target = this.roles.find((r) => r.role.id === roleId);
    if (!target) throw new Error("Role not found");
    if (target.locked) throw new Error("SuperAdmin role cannot be modified");

    const nextKeys = new Set(input.capability_keys);
    if (input.allowed_platforms.includes("web")) nextKeys.add("platform.web.access");
    else nextKeys.delete("platform.web.access");

    if (input.allowed_platforms.includes("mobile")) nextKeys.add("platform.mobile.access");
    else nextKeys.delete("platform.mobile.access");

    target.role.allowed_platforms = [...input.allowed_platforms];
    target.capability_keys = Array.from(nextKeys);
    target.source = "explicit";
    return this.getRoleConfiguration(roleId)!;
  }

  createRoleConfiguration(input: CreateRoleConfigurationInput): RoleConfiguration {
    const trimmed = input.name.trim();
    if (!trimmed) throw new Error("Role name is required");
    if (this.roles.some((r) => r.role.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error(`Role "${trimmed}" already exists`);
    }

    const keys = new Set(input.capability_keys);
    if (input.allowed_platforms.includes("web")) keys.add("platform.web.access");
    if (input.allowed_platforms.includes("mobile")) keys.add("platform.mobile.access");

    const created: RoleConfiguration = {
      role: {
        id: this.nextRoleId++,
        name: trimmed,
        hierarchy_level: input.hierarchy_level ?? 0,
        system_role_name: null,
        access_level: "write",
        can_assign_leads: keys.has("leads.assign"),
        can_manage_users: keys.has("users.manage"),
        can_manage_roles: keys.has("roles.manage"),
        can_manage_branches: keys.has("branches.manage"),
        can_import_data: keys.has("leads.import"),
        allowed_platforms: [...input.allowed_platforms],
      },
      capability_keys: Array.from(keys),
      available_capabilities: availableCapabilities,
      source: "explicit",
      locked: false,
    };

    this.roles = [...this.roles, created];
    return this.getRoleConfiguration(created.role.id)!;
  }

  getActivePolicies(): ActiveRoleOnboardingPolicy[] {
    const result: ActiveRoleOnboardingPolicy[] = [];
    this.policies.forEach((policy, roleId) => {
      if (!policy.active) return;
      const roleConfig = this.roles.find((r) => r.role.id === roleId);
      if (!roleConfig) return;
      const fixedSub = policy.fixed_submodule_id
        ? this.submodules.find((s) => s.id === policy.fixed_submodule_id)
        : null;
      result.push({
        ...policy,
        role_id: roleId,
        role: {
          id: roleConfig.role.id,
          name: roleConfig.role.name,
          hierarchy_level: roleConfig.role.hierarchy_level,
        },
        fixed_submodule: fixedSub ? { id: fixedSub.id, name: fixedSub.name } : null,
      });
    });
    return result;
  }

  getRoleOnboardingPolicy(roleId: number): RoleOnboardingPolicy | null {
    return this.policies.get(roleId) ?? null;
  }

  updateRoleOnboardingPolicy(roleId: number, input: OnboardingPolicyInput): RoleOnboardingPolicy {
    const next: RoleOnboardingPolicy = {
      ...input,
      role_id: roleId,
      active: true,
    };
    this.policies.set(roleId, next);
    return next;
  }

  deactivateRoleOnboardingPolicy(roleId: number): void {
    this.policies.delete(roleId);
  }

  getRoleOnboardingOptions(roleId: number, branchIds: number[] = []) {
    const isTeamLead = roleId === 16;
    const isServiceAdvisor = roleId === 14;
    const policy: OnboardingPolicy | null = this.policies.get(roleId) ?? {
      policy_kind:
        roleId === 1 ? "superadmin" : isServiceAdvisor ? "service_advisor" : "generic",
      branch_selection:
        roleId === 1 ? "organization" : isTeamLead || isServiceAdvisor ? "single" : "multiple",
      submodule_selection:
        roleId === 1 || isServiceAdvisor || isTeamLead ? "all" : "multiple",
      fixed_submodule_id: null,
      reporting_policy: isServiceAdvisor ? "team_lead" : "none",
      onboard_scope: roleId === 1 ? "organization" : "none",
      contact_edit_scope: roleId === 1 ? "organization" : "none",
      onboardable_role_ids: this.roles.map((r) => r.role.id),
    };

    const reportingCandidates = this.users
      .filter((u) => {
        if (u.is_active === false) return false;
        if (policy.reporting_policy === "team_lead") {
          const isTl =
            u.role?.id === 16 ||
            u.role?.name.toLowerCase().includes("team lead");
          if (!isTl) return false;
          if (branchIds.length === 1) {
            return (u.branch_ids ?? []).includes(branchIds[0]);
          }
          return true;
        }
        return true;
      })
      .map((u) => ({ user_id: Number(u.user_id), name: u.name }));

    return {
      policy,
      branches: this.branches,
      submodules: this.submodules,
      reporting_candidates: reportingCandidates,
    };
  }
}

export const mockStore = new MockAdminStore();
