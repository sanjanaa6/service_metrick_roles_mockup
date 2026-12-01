import type { TableColumnsType } from "antd";
import type {
  BackendLeadSummaryRow,
  BackendRoleCategory,
  SaLeadSummaryRow,
} from "./types";
import { formatCount, formatCurrency } from "./table-utils";

const BACKEND_ROLE_ID_MAP: Record<number, BackendRoleCategory> = {
  1001: "Primary PIC",
  1002: "Secondary PIC",
  1003: "Branch PIC",
};

const roleToneClass: Record<BackendRoleCategory, string> = {
  "Primary PIC": "role-pill-primary",
  "Secondary PIC": "role-pill-secondary",
  "Branch PIC": "role-pill-branch",
};

const inferRoleCategoryFromLabel = (
  roleLabel: string | undefined,
): BackendRoleCategory | undefined => {
  const normalizedLabel = roleLabel?.toLowerCase() ?? "";

  if (normalizedLabel.includes("secondary")) return "Secondary PIC";
  if (normalizedLabel.includes("branch")) return "Branch PIC";
  if (normalizedLabel.includes("primary")) return "Primary PIC";

  return undefined;
};

const getRoleCategory = (row: BackendLeadSummaryRow): BackendRoleCategory =>
  row.roleCategory ??
  inferRoleCategoryFromLabel(row.roleLabel) ??
  BACKEND_ROLE_ID_MAP[row.roleId] ??
  "Primary PIC";

const getRoleLabel = (row: BackendLeadSummaryRow): string => {
  if (row.roleLabel) return row.roleLabel;
  const roleCategory = getRoleCategory(row);
  return `${row.module} ${roleCategory}`;
};

export const getSaColumns = (): TableColumnsType<SaLeadSummaryRow> => [
  {
    title: "Role",
    dataIndex: "role",
    key: "role",
    align: "left",
    width: 170,
  },
  {
    title: "Name",
    dataIndex: "name",
    key: "name",
    align: "left",
    width: 180,
  },
  {
    title: "Qualified Leads",
    dataIndex: "qualifiedLeads",
    key: "qualifiedLeads",
    width: 160,
    align: "left",
    render: (value: number) => formatCount(value),
  },
  {
    title: "Converted Leads",
    dataIndex: "totalConvertedLeads",
    key: "totalConvertedLeads",
    width: 140,
    align: "left",
    render: (value: number) => formatCount(value),
  },
  {
    title: "Qualified Revenue",
    dataIndex: "qualifiedRevenue",
    key: "qualifiedRevenue",
    width: 180,
    align: "left",
    render: (value: number) => formatCurrency(value),
  },
  {
    title: "Generated Revenue",
    dataIndex: "generatedRevenue",
    key: "generatedRevenue",
    width: 170,
    align: "left",
    render: (value: number) => formatCurrency(value),
  },
];

export const getBackendColumns = (): TableColumnsType<BackendLeadSummaryRow> => [
  {
    title: "Role",
    dataIndex: "roleId",
    key: "role",
    width: 190,
    align: "left",
    render: (_value: number, row: BackendLeadSummaryRow) => {
      const roleCategory = getRoleCategory(row);
      const roleLabel = getRoleLabel(row);
      return (
        <span
          className={`role-pill ${roleToneClass[roleCategory]}`}
          title={roleLabel}
        >
          {roleLabel}
        </span>
      );
    },
  },
  {
    title: "Name",
    dataIndex: "name",
    key: "name",
    align: "left",
    width: 140,
  },
  {
    title: "Qualified Leads",
    dataIndex: "qualifiedLeads",
    key: "qualifiedLeads",
    width: 140,
    align: "left",
    render: (value: number) => formatCount(value),
  },
  {
    title: "SA Converted Leads",
    dataIndex: "saConvertedLeads",
    key: "saConvertedLeads",
    width: 160,
    align: "left",
    render: (value: number) => formatCount(value),
  },
  {
    title: "Backend Converted Leads",
    dataIndex: "backendConvertedLeads",
    key: "backendConvertedLeads",
    width: 190,
    align: "left",
    render: (value: number) => formatCount(value),
  },
  {
    title: "Total Converted Leads",
    dataIndex: "totalConvertedLeads",
    key: "totalConvertedLeads",
    width: 190,
    align: "left",
    render: (value: number) => formatCount(value),
  },
  {
    title: "Qualified Revenue",
    dataIndex: "qualifiedRevenue",
    key: "qualifiedRevenue",
    width: 160,
    align: "left",
    render: (value: number) => formatCurrency(value),
  },
  {
    title: "Generated Revenue",
    dataIndex: "generatedRevenue",
    key: "generatedRevenue",
    width: 170,
    align: "left",
    render: (value: number) => formatCurrency(value),
  },
];
