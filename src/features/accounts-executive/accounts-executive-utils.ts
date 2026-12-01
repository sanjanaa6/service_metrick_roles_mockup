import { toast } from "sonner";
import {
  computeUserBreakdown,
  type AeIncentiveStatus,
  type ModuleIncentiveConfig,
  type SaBsaUserRecord,
} from "@/data/accounts-executive-store";

export const AE_STATUS_BADGE_STYLES: Record<AeIncentiveStatus, string> = {
  "To be Paid": "border-slate-200 bg-slate-100 text-slate-800",
  Requested: "border-amber-200 bg-amber-50 text-amber-800",
  Approved: "border-sky-200 bg-sky-50 text-sky-800",
  "On Hold": "border-orange-200 bg-orange-50 text-orange-800",
  Rejected: "border-rose-200 bg-rose-50 text-rose-800",
  Paid: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

export type EnrichedSaBsaRow = ReturnType<typeof computeUserBreakdown> & {
  user: SaBsaUserRecord;
};

export type ParsedUtrRow = {
  userId: number;
  empId: string;
  name: string;
  branchName: string;
  amount: number;
  utr: string;
  status: "Paid";
};

export function downloadApprovedIncentiveExcel(
  rows: EnrichedSaBsaRow[],
  configs: ModuleIncentiveConfig[],
) {
  if (rows.length === 0) return;
  const headers = [
    "User ID",
    "Employee ID",
    "Name",
    "Role",
    "Branch",
    "Qualified Leads",
    ...configs.map((c) => `${c.submoduleName} Incentive (INR)`),
    "Total Incentive (INR)",
    "Status",
    "UTR Number",
  ];

  const lines = [
    headers.join(","),
    ...rows.map(({ user, modules, totalQualified, totalIncentive }) => {
      const modValues = configs.map(
        (c) => modules.find((m) => m.submoduleId === c.submoduleId)?.incentiveAmount ?? 0,
      );
      return [
        user.userId,
        user.empId,
        `"${user.name.replace(/"/g, '""')}"`,
        user.roleType,
        `"${user.branchName.replace(/"/g, '""')}"`,
        totalQualified,
        ...modValues,
        totalIncentive,
        "Approved",
        "",
      ].join(",");
    }),
  ];

  const csv = `\uFEFF${lines.join("\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `approved-sa-bsa-incentives-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  toast.success(`Downloaded Approved Excel sheet for ${rows.length} user(s)`);
}

export function buildSampleUtrRows(enrichedUsers: EnrichedSaBsaRow[]): ParsedUtrRow[] {
  const approved = enrichedUsers.filter((r) => r.user.status === "Approved");
  const source = approved.length > 0 ? approved : enrichedUsers.slice(0, 2);
  if (approved.length === 0) {
    toast.info("No Approved rows yet — previewing sample from top users (approve requests first for real UTR settlement).");
  }
  const stamp = Date.now().toString().slice(-6);
  return source.map(({ user, totalIncentive }, idx) => ({
    userId: user.userId,
    empId: user.empId,
    name: user.name,
    branchName: user.branchName,
    amount: totalIncentive,
    utr: `UTR${stamp}${String(idx + 1).padStart(3, "0")}`,
    status: "Paid",
  }));
}

export function parseUtrCsvText(
  text: string,
  enrichedUsers: EnrichedSaBsaRow[],
): ParsedUtrRow[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return buildSampleUtrRows(enrichedUsers);

  const headerCells = lines[0]
    .split(",")
    .map((h) => h.trim().replace(/^"|"$/g, "").toLowerCase());
  const idIdx = headerCells.findIndex((h) => h.includes("user id") || h === "id");
  const utrIdx = headerCells.findIndex((h) => h.includes("utr"));
  const parsed: ParsedUtrRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const uid = idIdx >= 0 ? Number(cols[idIdx]) : Number(cols[0]);
    const match = enrichedUsers.find((r) => r.user.userId === uid);
    if (!match) continue;
    const utrVal =
      (utrIdx >= 0 ? cols[utrIdx] : cols[cols.length - 1]) ||
      `UTR${Date.now().toString().slice(-6)}${i}`;
    parsed.push({
      userId: match.user.userId,
      empId: match.user.empId,
      name: match.user.name,
      branchName: match.user.branchName,
      amount: match.totalIncentive,
      utr: utrVal,
      status: "Paid",
    });
  }

  return parsed.length > 0 ? parsed : buildSampleUtrRows(enrichedUsers);
}
