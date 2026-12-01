import type { BackendLeadSummaryRow, SaLeadSummaryRow } from "./types";
import type { LeadTableDataItem } from "@/services/queries/getLeadTable";

export const mapLeadTableResponseToSaRows = (
  data: LeadTableDataItem[],
): SaLeadSummaryRow[] => {
  return data.map((item) => ({
    key: `sa-${item.id}`,
    branchId: item.branch?.id ?? 0,
    branch: item.branch?.name ?? "",
    role: "Service Advisor" as const,
    name: item.name,
    qualifiedLeads: item.qualified_leads ?? 0,
    totalConvertedLeads: item.converted_leads ?? 0,
    qualifiedRevenue: item.qualified_revenue ?? 0,
    generatedRevenue: item.converted_revenue ?? 0,
  }));
};

export const mapLeadTableResponseToBackendRows = (
  data: LeadTableDataItem[],
): BackendLeadSummaryRow[] => {
  return data.map((item) => {
    const pics = item.pics ?? [];
    const submodule = item.submodule;

    const children: BackendLeadSummaryRow[] = pics.map((pic) => ({
      key: `backend-child-${pic.id}`,
      branchId: item.branch?.id ?? 0,
      branch: "",
      module: pic.submodule?.name ?? "",
      roleId: 0,
      roleCategory: undefined,
      roleLabel: pic.role_name ?? "",
      name: pic.name,
      qualifiedLeads: pic.qualified_leads ?? 0,
      saConvertedLeads: pic.sa_converted_leads ?? 0,
      backendConvertedLeads: pic.backend_converted_leads ?? 0,
      totalConvertedLeads: pic.converted_leads ?? 0,
      qualifiedRevenue: pic.qualified_revenue ?? 0,
      generatedRevenue: pic.converted_revenue ?? 0,
    }));

    return {
      key: `backend-${item.id}`,
      branchId: item.branch?.id ?? 0,
      branch: item.branch?.name ?? "",
      module: submodule?.name ?? "",
      roleId: 0,
      roleCategory: undefined,
      roleLabel: item.role_name ?? "",
      name: item.name,
      qualifiedLeads: item.qualified_leads ?? 0,
      saConvertedLeads: 0,
      backendConvertedLeads: 0,
      totalConvertedLeads: item.converted_leads ?? 0,
      qualifiedRevenue: item.qualified_revenue ?? 0,
      generatedRevenue: item.converted_revenue ?? 0,
      children: children.length > 0 ? children : undefined,
    };
  });
};
