import type {
  BackendLeadSummaryRow,
  SaLeadSummaryRow,
} from "./types";

export interface BranchOption {
  label: string;
  value: number;
}

export const formatCount = (value: number): string =>
  new Intl.NumberFormat("en-IN").format(value);

export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export const getBranchOptions = (
  saRows: SaLeadSummaryRow[],
  backendRows: BackendLeadSummaryRow[],
): BranchOption[] => {
  const branchMap = new Map<number, string>();

  saRows.forEach((row) => {
    branchMap.set(row.branchId, row.branch);
  });

  const collectBackendBranches = (rows: BackendLeadSummaryRow[]) => {
    rows.forEach((row) => {
      branchMap.set(row.branchId, row.branch);
      if (row.children?.length) {
        collectBackendBranches(row.children);
      }
    });
  };

  collectBackendBranches(backendRows);

  return Array.from(branchMap.entries())
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

export const filterSaRowsByBranch = (
  rows: SaLeadSummaryRow[],
  branchId?: number,
): SaLeadSummaryRow[] => {
  if (!branchId) return rows;
  return rows.filter((row) => row.branchId === branchId);
};

export const filterBackendRowsByBranch = (
  rows: BackendLeadSummaryRow[],
  branchId?: number,
): BackendLeadSummaryRow[] => {
  if (!branchId) return rows;

  const filteredRows: BackendLeadSummaryRow[] = [];

  rows.forEach((row) => {
    const filteredChildren = row.children?.filter(
      (child) => child.branchId === branchId,
    );
    const isParentMatch = row.branchId === branchId;

    if (!isParentMatch && (!filteredChildren || filteredChildren.length === 0)) {
      return;
    }

    filteredRows.push({
      ...row,
      children: filteredChildren && filteredChildren.length > 0
        ? filteredChildren
        : undefined,
    });
  });

  return filteredRows;
};
