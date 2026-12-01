import api from "@/config/axios-instance";
import { call } from "@/services/incentive-client";

export type LeadRuleMeta = {
  key: string;
  group: string;
  label: string;
  help: string;
  unit: "days" | "years" | "month" | "day" | "flag";
  min: number;
  max: number;
  options?: { value: number; label: string }[];
};

export type LeadRuleSubmodule = {
  id: number;
  name: string;
  moduleId: number | null;
  moduleName: string | null;
  rules: {
    key: string;
    defaultValue: number;
    orgValue: number | null;
    overrides: { branchId: number; branchName: string | null; value: number }[];
  }[];
};

export type LeadRules = {
  organizationId: number;
  organizationName: string;
  rules: LeadRuleMeta[];
  submodules: LeadRuleSubmodule[];
  branches: { id: number; name: string }[];
};

export type RuleChange = {
  id: number;
  /** ISO time the change was saved; it applies to leads created from then on */
  at: string;
  actorName: string | null;
  ruleKey: string;
  submoduleId: number;
  submoduleName: string;
  /** null = the organization default */
  branchId: number | null;
  branchName: string | null;
  /** null = nothing was set, so the level above applied */
  oldValue: number | null;
  /** null = reset to the level above */
  newValue: number | null;
};

export type SetLeadRuleInput = {
  rule_key: string;
  /** null resets to the level above. */
  value: number | null;
  scope: { submodule_ids?: number[]; module_id?: number; branch_ids?: number[] };
};

/** Always the signed-in user's own organization; the server ignores any other id. */
export const getLeadRules = () => call<LeadRules>(() => api.get("/lead-config/rules"), "Failed to load lead rules");

export const setLeadRule = (input: SetLeadRuleInput) =>
  call<{ changed: number }>(() => api.put("/lead-config/rules", input), "Failed to save lead rule");

/** Every saved change, newest first, optionally for one rule. */
export const getLeadRuleHistory = (ruleKey?: string) =>
  call<RuleChange[]>(
    () => api.get("/lead-config/rules/history", { params: ruleKey ? { rule_key: ruleKey } : {} }),
    "Failed to load the change history",
  );
