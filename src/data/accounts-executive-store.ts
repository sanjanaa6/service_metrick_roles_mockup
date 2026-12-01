import { useSyncExternalStore } from "react";
import exportedUsers from "./exported-users.json";
import exportedRoles from "./exported-roles.json";

export type AeIncentiveStatus =
  | "To be Paid"
  | "Requested"
  | "Approved"
  | "On Hold"
  | "Rejected"
  | "Paid";

export const AE_STATUSES: AeIncentiveStatus[] = [
  "To be Paid",
  "Requested",
  "Approved",
  "On Hold",
  "Rejected",
  "Paid",
];

export type ModuleIncentiveConfig = {
  submoduleId: number;
  submoduleName: string;
  moduleName: string;
  amountPerQualifiedLead: number;
  enabled: boolean;
};

export type SaLeadItem = {
  id: string;
  vehicleNumber: string;
  submoduleId: number;
  qualified: boolean;
  converted: boolean;
  lockedAmount?: number;
};

export type SaBsaUserRecord = {
  userId: number;
  empId: string;
  name: string;
  roleType: "SA" | "BSA";
  branchId: number;
  branchName: string;
  status: AeIncentiveStatus;
  utrNumber: string | null;
  paidAt: string | null;
  decisionNote: string | null;
  leads: SaLeadItem[];
};

const subModulesRaw = exportedRoles.sub_modules;
const branchesRaw = exportedRoles.branches;

export const INITIAL_MODULE_CONFIGS: ModuleIncentiveConfig[] = subModulesRaw.map((sm) => {
  const defaultRates: Record<number, number> = {
    1: 350, // Dent
    2: 500, // Insurance
    3: 200, // Emission
    4: 250, // FC
    9: 450, // Extended Warranty
    10: 300, // Battery
  };
  return {
    submoduleId: sm.id,
    submoduleName: sm.name,
    moduleName: sm.module_name,
    amountPerQualifiedLead: defaultRates[sm.id] ?? 300,
    enabled: true,
  };
});

const saUsersFromExport = exportedUsers.filter((u) => u.primary_role_name === "Service Advisor");

const seedLeadsForUser = (userId: number, seedIdx: number): SaLeadItem[] => {
  const prefixes = ["KA01MN", "KA03AB", "KA05CD", "KA02EF", "KA04GH"];
  const leads: SaLeadItem[] = [];
  const modPattern = [2, 1, 10, 9, 3, 4];
  const count = 3 + (seedIdx % 4);
  for (let i = 0; i < count; i++) {
    const subId = modPattern[(seedIdx + i) % modPattern.length];
    leads.push({
      id: `L-${userId}-${i + 1}`,
      vehicleNumber: `${prefixes[(seedIdx + i) % prefixes.length]}${1100 + userId * 17 + i * 29}`,
      submoduleId: subId,
      qualified: true,
      converted: i % 2 === 0,
    });
  }
  return leads;
};

const bsaUsersSeed = [
  { id: 201, name: "Rajeshwari K", emp_id: "NT-BSA-101", roleType: "BSA" as const, branchIdx: 0 },
  { id: 202, name: "Nikhil Gowda", emp_id: "NT-BSA-102", roleType: "BSA" as const, branchIdx: 1 },
];

export const INITIAL_SA_BSA_USERS: SaBsaUserRecord[] = [
  ...saUsersFromExport.map((u, idx) => {
    const branch = branchesRaw[idx % branchesRaw.length];
    const leads = seedLeadsForUser(u.id, idx);
    return {
      userId: u.id,
      empId: u.emp_id && u.emp_id.trim() ? u.emp_id.trim() : `NT-SA-${1000 + u.id}`,
      name: u.name.trim(),
      roleType: "SA" as const,
      branchId: branch.id,
      branchName: branch.name.trim(),
      status: "To be Paid" as AeIncentiveStatus,
      utrNumber: null,
      paidAt: null,
      decisionNote: null,
      leads,
    };
  }),
  ...bsaUsersSeed.map((u, idx) => {
    const branch = branchesRaw[u.branchIdx % branchesRaw.length];
    return {
      userId: u.id,
      empId: u.emp_id,
      name: u.name,
      roleType: u.roleType,
      branchId: branch.id,
      branchName: branch.name.trim(),
      status: "To be Paid" as AeIncentiveStatus,
      utrNumber: null,
      paidAt: null,
      decisionNote: null,
      leads: seedLeadsForUser(u.id, idx + 7),
    };
  }),
];

export type UserModuleBreakdown = {
  submoduleId: number;
  submoduleName: string;
  moduleName: string;
  rate: number;
  enabled: boolean;
  qualifiedCount: number;
  convertedCount: number;
  incentiveAmount: number;
  leads: SaLeadItem[];
};

export const computeUserBreakdown = (
  user: SaBsaUserRecord,
  configs: ModuleIncentiveConfig[],
): {
  modules: UserModuleBreakdown[];
  totalQualified: number;
  totalIncentive: number;
} => {
  const modules: UserModuleBreakdown[] = configs.map((cfg) => {
    const modLeads = user.leads.filter((l) => l.submoduleId === cfg.submoduleId);
    const qualifiedLeads = modLeads.filter((l) => l.qualified);
    const convertedCount = qualifiedLeads.filter((l) => l.converted).length;
    const incentiveAmount = qualifiedLeads.reduce((sum, l) => {
      if (l.lockedAmount !== undefined) return sum + l.lockedAmount;
      return sum + (cfg.enabled ? cfg.amountPerQualifiedLead : 0);
    }, 0);

    return {
      submoduleId: cfg.submoduleId,
      submoduleName: cfg.submoduleName,
      moduleName: cfg.moduleName,
      rate: cfg.amountPerQualifiedLead,
      enabled: cfg.enabled,
      qualifiedCount: qualifiedLeads.length,
      convertedCount,
      incentiveAmount,
      leads: modLeads,
    };
  });

  const totalQualified = modules.reduce((sum, m) => sum + m.qualifiedCount, 0);
  const totalIncentive = modules.reduce((sum, m) => sum + m.incentiveAmount, 0);
  return { modules, totalQualified, totalIncentive };
};

export const formatCurrencyINR = (amount: number): string =>
  `₹${amount.toLocaleString("en-IN")}`;

type AeStoreSnapshot = {
  configs: ModuleIncentiveConfig[];
  users: SaBsaUserRecord[];
};

let snapshot: AeStoreSnapshot = {
  configs: INITIAL_MODULE_CONFIGS,
  users: INITIAL_SA_BSA_USERS,
};

const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => snapshot;

export const getPersistedAeConfigs = () => snapshot.configs;
export const setPersistedAeConfigs = (next: ModuleIncentiveConfig[]) => {
  snapshot = { ...snapshot, configs: next };
  notify();
};

export const getPersistedAeUsers = () => snapshot.users;
export const updatePersistedAeUsers = (
  updater: (prev: SaBsaUserRecord[]) => SaBsaUserRecord[],
) => {
  snapshot = { ...snapshot, users: updater(snapshot.users) };
  notify();
  return snapshot.users;
};

export const syncDecisionFromSuperAdmin = (
  userIds: number[],
  status: "Approved" | "On Hold" | "Rejected",
  note?: string | null,
) => {
  const idSet = new Set(userIds);
  snapshot = {
    ...snapshot,
    users: snapshot.users.map((u) =>
      idSet.has(u.userId) ? { ...u, status, decisionNote: note ?? null } : u,
    ),
  };
  notify();
};

export const useAccountsExecutiveStore = () => {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    configs: state.configs,
    users: state.users,
    setConfigs: setPersistedAeConfigs,
    updateUsers: updatePersistedAeUsers,
  };
};
