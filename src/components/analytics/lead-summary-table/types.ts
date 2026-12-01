export type LeadSummaryRoleFilter = "sa" | "backend";

export interface SaLeadSummaryRow {
  key: string;
  branchId: number;
  branch: string;
  role: "Service Advisor";
  name: string;
  qualifiedLeads: number;
  totalConvertedLeads: number;
  qualifiedRevenue: number;
  generatedRevenue: number;
}

export type BackendRoleCategory = "Primary PIC" | "Secondary PIC" | "Branch PIC";

export interface BackendLeadSummaryRow {
  key: string;
  branchId: number;
  branch: string;
  module: string;
  roleId: number;
  roleCategory?: BackendRoleCategory;
  roleLabel?: string;
  name: string;
  qualifiedLeads: number;
  saConvertedLeads: number;
  backendConvertedLeads: number;
  totalConvertedLeads: number;
  qualifiedRevenue: number;
  generatedRevenue: number;
  children?: BackendLeadSummaryRow[];
}
