import type { IncentiveSwitchRow } from "@/services/incentive-client";

export type BulkKind = "zone" | "dealership" | "module" | "branch";

export type BulkScope = {
  branch_ids?: number[];
  dealership_id?: number;
  zone_id?: number;
  module_id?: number;
  submodule_ids?: number[];
};

/** Distinct choices for a bulk-apply level, taken from the switch grid itself. */
export function bulkOptions(rows: readonly IncentiveSwitchRow[], kind: BulkKind) {
  const seen = new Map<number, string>();
  for (const r of rows) {
    const [id, name] =
      kind === "zone" ? [r.zoneId, r.zoneName]
      : kind === "dealership" ? [r.dealershipId, r.dealershipName]
      : kind === "module" ? [r.moduleId, r.moduleName]
      : [r.branchId, r.branchName];
    if (id != null && !seen.has(id)) seen.set(id, name ?? `#${id}`);
  }
  return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Scope body for PUT /incentives/switches. An optional category narrows any level. */
export function buildBulkScope(kind: BulkKind, id: number, submoduleId?: number): BulkScope {
  const scope: BulkScope =
    kind === "zone" ? { zone_id: id }
    : kind === "dealership" ? { dealership_id: id }
    : kind === "module" ? { module_id: id }
    : { branch_ids: [id] };
  if (submoduleId) scope.submodule_ids = [submoduleId];
  return scope;
}
