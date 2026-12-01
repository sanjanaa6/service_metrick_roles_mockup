import { Fragment, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Lock,
  PauseCircle,
  Plus,
  Search,
  Send,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  AE_STATUSES,
  computeUserBreakdown,
  formatCurrencyINR,
  type AeIncentiveStatus,
  type ModuleIncentiveConfig,
  type SaBsaUserRecord,
} from "@/data/accounts-executive-store";
import { mockIncentiveRequests } from "@/data/mock-pages-data";
import {
  AE_STATUS_BADGE_STYLES as STATUS_STYLES,
  buildSampleUtrRows,
  downloadApprovedIncentiveExcel,
  parseUtrCsvText,
  type ParsedUtrRow,
} from "./accounts-executive-utils";

export type SaUsersTabMode = "accounts_executive" | "superadmin";

const SUPERADMIN_STATUS_LABELS: Record<AeIncentiveStatus, string> = {
  "To be Paid": "Yet to Pay",
  Requested: "Waiting for approval",
  Approved: "Approved",
  "On Hold": "On hold",
  Rejected: "Rejected",
  Paid: "Paid",
};

interface SaUsersListTabProps {
  mode: SaUsersTabMode;
  users: SaBsaUserRecord[];
  configs: ModuleIncentiveConfig[];
  initialStatus?: AeIncentiveStatus | "All";
  onUpdateUsers: (updater: (prev: SaBsaUserRecord[]) => SaBsaUserRecord[]) => void;
}

export function SaUsersListTab({
  mode,
  users,
  configs,
  initialStatus = "All",
  onUpdateUsers,
}: SaUsersListTabProps) {
  const isSuperAdminView = mode === "superadmin";
  const statusLabel = (s: AeIncentiveStatus) =>
    isSuperAdminView ? SUPERADMIN_STATUS_LABELS[s] : s;

  const [statusFilter, setStatusFilter] = useState<AeIncentiveStatus | "All">(initialStatus);
  const [branchFilter, setBranchFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);
  const [decisionModal, setDecisionModal] = useState<"On Hold" | "Rejected" | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [utrRows, setUtrRows] = useState<ParsedUtrRow[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const enrichedUsers = useMemo(
    () =>
      users.map((u) => {
        const calc = computeUserBreakdown(u, configs);
        return { user: u, ...calc };
      }),
    [users, configs],
  );

  const kpiStats = useMemo(() => {
    const map: Record<AeIncentiveStatus, { count: number; leads: number; amount: number }> = {
      "To be Paid": { count: 0, leads: 0, amount: 0 },
      Requested: { count: 0, leads: 0, amount: 0 },
      Approved: { count: 0, leads: 0, amount: 0 },
      "On Hold": { count: 0, leads: 0, amount: 0 },
      Rejected: { count: 0, leads: 0, amount: 0 },
      Paid: { count: 0, leads: 0, amount: 0 },
    };
    for (const row of enrichedUsers) {
      const bucket = map[row.user.status];
      bucket.count += 1;
      bucket.leads += row.totalQualified;
      bucket.amount += row.totalIncentive;
    }
    return map;
  }, [enrichedUsers]);

  const branchOptions = useMemo(
    () => Array.from(new Set(users.map((u) => u.branchName))).sort(),
    [users],
  );

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedUsers.filter(({ user }) => {
      if (statusFilter !== "All" && user.status !== statusFilter) return false;
      if (branchFilter !== "All" && user.branchName !== branchFilter) return false;
      if (q) {
        const hay = `${user.name} ${user.empId} ${user.branchName} ${user.roleType} ${statusLabel(user.status)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedUsers, statusFilter, branchFilter, search, isSuperAdminView]);

  const isRowSelectable = (status: AeIncentiveStatus) => {
    if (isSuperAdminView) {
      // SuperAdmin can only select "Waiting for approval" (Requested) or "On hold" rows
      return status === "Requested" || status === "On Hold";
    }
    return true;
  };

  const selectableVisibleRows = visibleRows.filter(({ user }) => isRowSelectable(user.status));
  const allVisibleSelected =
    selectableVisibleRows.length > 0 &&
    selectableVisibleRows.every(({ user }) => selectedIds.has(user.userId));

  const toggleAllVisible = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const { user } of selectableVisibleRows) {
        if (checked) next.add(user.userId);
        else next.delete(user.userId);
      }
      return next;
    });
  };

  const toggleOne = (userId: number, status: AeIncentiveStatus, checked: boolean) => {
    if (!isRowSelectable(status)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(userId);
      else next.delete(userId);
      return next;
    });
  };

  const selectedRows = enrichedUsers.filter(({ user }) => selectedIds.has(user.userId));

  // Accounts Executive selection buckets
  const submittableSelected = selectedRows.filter(
    ({ user }) => user.status === "To be Paid" || user.status === "Rejected",
  );
  const approvedSelected = selectedRows.filter(({ user }) => user.status === "Approved");
  const allApproved = enrichedUsers.filter(({ user }) => user.status === "Approved");
  const downloadableRows = selectedRows.length > 0 ? approvedSelected : allApproved;
  const canDownload = !isSuperAdminView && downloadableRows.length > 0;

  // SuperAdmin selection buckets
  const approvableOrRejectableSelected = selectedRows.filter(
    ({ user }) => user.status === "Requested" || user.status === "On Hold",
  );
  const holdableSelected = selectedRows.filter(({ user }) => user.status === "Requested");

  const lockAmountsForUser = (user: SaBsaUserRecord): SaBsaUserRecord["leads"] =>
    user.leads.map((l) => {
      if (!l.qualified) return l;
      const cfg = configs.find((c) => c.submoduleId === l.submoduleId);
      return {
        ...l,
        lockedAmount: l.lockedAmount ?? (cfg?.enabled ? cfg.amountPerQualifiedLead : 0),
      };
    });

  const handleSubmitSelected = () => {
    if (submittableSelected.length === 0) return;
    const targetIds = new Set(submittableSelected.map((r) => r.user.userId));
    onUpdateUsers((prev) =>
      prev.map((u) =>
        targetIds.has(u.userId)
          ? {
              ...u,
              status: "Requested",
              decisionNote: null,
              leads: lockAmountsForUser(u),
            }
          : u,
      ),
    );

    const now = new Date().toISOString();
    const monthStart = `${now.slice(0, 8)}01`;
    const today = now.slice(0, 10);
    for (const row of submittableSelected) {
      const reqId = `PR-AE-${row.user.userId}`;
      const existingIdx = mockIncentiveRequests.findIndex((r) => r.paymentRequestId === reqId);
      const entry = {
        paymentRequestId: reqId,
        userId: row.user.userId,
        name: row.user.name,
        empId: row.user.empId,
        periodFrom: monthStart,
        periodTo: today,
        grossTotal: row.totalIncentive,
        submittedBy: 354,
        submittedAt: now,
        submitComment: `Submitted by Accounts Executive (${row.totalQualified} qualified leads)`,
        decisionNote: null,
        statuses: ["requested" as const],
        byStatus: { requested: { count: row.totalQualified, amount: row.totalIncentive } },
        taxAmount: null,
        netAmount: null,
        settlementStatus: null,
        cashPaid: null,
        deductionRecorded: null,
        outstandingAmount: row.totalIncentive,
        legacySettlement: false,
      };
      if (existingIdx >= 0) mockIncentiveRequests[existingIdx] = entry;
      else mockIncentiveRequests.unshift(entry);
    }
    setSelectedIds(new Set());
    toast.success(`Submitted ${targetIds.size} user(s) for SuperAdmin approval`, {
      description: "Status changed to Requested (Waiting for approval for SuperAdmin).",
    });
  };

  const applySuperAdminDecision = (
    targetStatus: "Approved" | "On Hold" | "Rejected",
    note?: string,
  ) => {
    const eligible =
      targetStatus === "On Hold" ? holdableSelected : approvableOrRejectableSelected;
    if (eligible.length === 0) return;

    const targetIds = new Set(eligible.map((r) => r.user.userId));
    onUpdateUsers((prev) =>
      prev.map((u) =>
        targetIds.has(u.userId)
          ? {
              ...u,
              status: targetStatus,
              decisionNote: note?.trim() ? note.trim() : null,
            }
          : u,
      ),
    );

    // Keep mockIncentiveRequests synced for Review Requests tab as well
    for (const req of mockIncentiveRequests) {
      if (!targetIds.has(req.userId)) continue;
      if (targetStatus === "Approved") req.statuses = ["approved"];
      else if (targetStatus === "Rejected") req.statuses = ["rejected"];
      req.decisionNote = note?.trim() ? note.trim() : null;
    }

    setSelectedIds(new Set());
    setDecisionModal(null);
    setDecisionNote("");
    toast.success(
      `Updated ${targetIds.size} user(s) to ${targetStatus === "On Hold" ? "On hold" : targetStatus}`,
    );
  };

  const handleDownloadApprovedExcel = () => {
    if (!canDownload) return;
    downloadApprovedIncentiveExcel(downloadableRows, configs);
  };

  const loadSampleUtrRows = () => {
    setUtrRows(buildSampleUtrRows(enrichedUsers));
    setUploadedFileName("external-team-utr-paid-sheet.csv");
  };

  const handleUtrFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const text = await file.text();
    setUtrRows(parseUtrCsvText(text, enrichedUsers));
  };

  const handleConfirmUtrUpload = () => {
    if (utrRows.length === 0) return;
    const utrById = new Map(utrRows.map((r) => [r.userId, r.utr]));
    const now = new Date().toISOString();
    onUpdateUsers((prev) =>
      prev.map((u) =>
        utrById.has(u.userId)
          ? {
              ...u,
              status: "Paid",
              utrNumber: utrById.get(u.userId) ?? u.utrNumber,
              paidAt: now,
              decisionNote: null,
            }
          : u,
      ),
    );
    setUploadOpen(false);
    setUtrRows([]);
    setUploadedFileName(null);
    setSelectedIds(new Set());
    toast.success(`Marked ${utrById.size} user(s) as Paid with UTR reference`);
  };

  // Lead lifecycle handlers (Accounts Executive Rules #7 & #8)
  const addQualifiedLead = (userId: number, submoduleId: number) => {
    onUpdateUsers((prev) =>
      prev.map((u) => {
        if (u.userId !== userId) return u;
        const nextIdx = u.leads.length + 1;
        return {
          ...u,
          leads: [
            ...u.leads,
            {
              id: `L-${userId}-${Date.now().toString().slice(-4)}-${nextIdx}`,
              vehicleNumber: `KA01SM${1000 + Math.floor(Math.random() * 8999)}`,
              submoduleId,
              qualified: true,
              converted: false,
            },
          ],
        };
      }),
    );
    const modName = configs.find((c) => c.submoduleId === submoduleId)?.submoduleName ?? "Module";
    toast.success(`Added qualified lead in ${modName}`, {
      description: "Incentive added immediately even without clicking Convert.",
    });
  };

  const toggleLeadConvert = (userId: number, leadId: string) => {
    onUpdateUsers((prev) =>
      prev.map((u) =>
        u.userId !== userId
          ? u
          : {
              ...u,
              leads: u.leads.map((l) =>
                l.id === leadId ? { ...l, converted: !l.converted } : l,
              ),
            },
      ),
    );
    toast.info("Updated lead conversion flag — incentive stays tied to Qualified status.");
  };

  const markLeadUnqualifiedOrCold = (userId: number, leadId: string) => {
    const targetUser = users.find((u) => u.userId === userId);
    if (!targetUser) return;

    if (targetUser.status !== "To be Paid") {
      toast.warning(`Status is "${statusLabel(targetUser.status)}" — incentive is locked`, {
        description: "Incentive gets reduced only when the user's status is 'To be Paid'.",
      });
      return;
    }

    onUpdateUsers((prev) =>
      prev.map((u) =>
        u.userId !== userId
          ? u
          : {
              ...u,
              leads: u.leads.map((l) =>
                l.id === leadId ? { ...l, qualified: false } : l,
              ),
            },
      ),
    );
    toast.success("Lead moved to Cold / Unqualified — incentive reduced (status: To be Paid)");
  };

  return (
    <div className="space-y-4">
      {/* KPI cards of all statuses */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {AE_STATUSES.map((st) => {
          const stat = kpiStats[st];
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter((cur) => (cur === st ? "All" : st))}
              className={cn(
                "rounded-xl border bg-card p-3.5 text-left shadow-sm transition-all hover:border-indigo-300",
                active ? "border-indigo-500 ring-2 ring-indigo-500/20" : "border-border/70",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                    STATUS_STYLES[st],
                  )}
                >
                  {statusLabel(st)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {stat.count} user{stat.count === 1 ? "" : "s"}
                </span>
              </div>
              <p className="mt-2.5 text-xl font-bold tabular-nums text-foreground">
                {formatCurrencyINR(stat.amount)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {stat.leads} qualified lead{stat.leads === 1 ? "" : "s"}
              </p>
            </button>
          );
        })}
      </div>

      <Card className="border-border/70 shadow-sm">
        {/* Top Action Items Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SA / BSA, Emp ID, branch..."
                className="h-9 w-60 pl-8"
              />
            </div>

            <Select value={branchFilter} onValueChange={setBranchFilter}>
              <SelectTrigger className="h-9 w-48">
                <SelectValue placeholder="All branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All branches</SelectItem>
                {branchOptions.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {statusFilter !== "All" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter("All")}
                className="h-9 text-xs"
              >
                Clear filter ({statusLabel(statusFilter)})
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 && (
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                {selectedIds.size} selected
              </span>
            )}

            {isSuperAdminView ? (
              <>
                <Button
                  size="sm"
                  disabled={approvableOrRejectableSelected.length === 0}
                  onClick={() => applySuperAdminDecision("Approved")}
                  className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="size-3.5" /> Approve
                  {approvableOrRejectableSelected.length > 0
                    ? ` (${approvableOrRejectableSelected.length})`
                    : ""}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={holdableSelected.length === 0}
                  onClick={() => setDecisionModal("On Hold")}
                  className="gap-1.5 border-orange-200 text-orange-700 hover:bg-orange-50"
                >
                  <PauseCircle className="size-3.5" /> On hold
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={approvableOrRejectableSelected.length === 0}
                  onClick={() => setDecisionModal("Rejected")}
                  className="gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  <XCircle className="size-3.5" /> Reject
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  disabled={submittableSelected.length === 0}
                  onClick={handleSubmitSelected}
                  className="gap-1.5"
                >
                  <Send className="size-3.5" /> Submit
                  {submittableSelected.length > 0 ? ` (${submittableSelected.length})` : ""}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canDownload}
                  onClick={handleDownloadApprovedExcel}
                  title={
                    canDownload
                      ? "Download approved payout users in Excel format"
                      : "Enabled once status is Approved"
                  }
                  className="gap-1.5"
                >
                  <Download className="size-3.5" /> Download
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setUtrRows([]);
                    setUploadedFileName(null);
                    setUploadOpen(true);
                  }}
                  className="gap-1.5"
                >
                  <Upload className="size-3.5" /> Upload excel
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-10 px-4">
                  <Checkbox
                    checked={allVisibleSelected}
                    disabled={selectableVisibleRows.length === 0}
                    onCheckedChange={(checked) => toggleAllVisible(checked === true)}
                    aria-label="Select all eligible visible SA and BSA users"
                  />
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  SA / BSA User
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Branch
                </TableHead>
                <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Qualified Leads
                </TableHead>
                <TableHead className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Module Incentives
                </TableHead>
                <TableHead className="px-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Total Incentive
                </TableHead>
                <TableHead className="px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Incentive Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-28 text-center text-sm text-muted-foreground">
                    No SA / BSA users match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                visibleRows.map(({ user, modules, totalQualified, totalIncentive }) => {
                  const isOpen = expandedUserId === user.userId;
                  const earnedModules = modules.filter((m) => m.qualifiedCount > 0);
                  const selectable = isRowSelectable(user.status);
                  const checked = selectedIds.has(user.userId);

                  return (
                    <Fragment key={user.userId}>
                      <TableRow className={cn(checked ? "bg-indigo-50/40" : undefined)}>
                        <TableCell className="px-4">
                          <Checkbox
                            checked={checked}
                            disabled={!selectable}
                            title={
                              selectable
                                ? undefined
                                : "SuperAdmin can select rows once Accounts Executive submits (Waiting for approval) or On hold"
                            }
                            onCheckedChange={(v) =>
                              toggleOne(user.userId, user.status, v === true)
                            }
                            aria-label={`Select ${user.name}`}
                          />
                        </TableCell>
                        <TableCell className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">{user.name}</span>
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {user.roleType}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">{user.empId}</p>
                        </TableCell>
                        <TableCell className="px-3 py-3 text-sm text-muted-foreground">
                          {user.branchName}
                        </TableCell>
                        <TableCell className="px-3 py-3 text-right font-semibold tabular-nums">
                          {totalQualified}
                        </TableCell>
                        <TableCell className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedUserId((cur) =>
                                cur === user.userId ? null : user.userId,
                              )
                            }
                            aria-expanded={isOpen}
                            className="inline-flex items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted/60"
                          >
                            {isOpen ? (
                              <ChevronDown className="size-3.5 text-indigo-600" />
                            ) : (
                              <ChevronRight className="size-3.5 text-muted-foreground" />
                            )}
                            <span>
                              {earnedModules.length} module{earnedModules.length === 1 ? "" : "s"}
                            </span>
                            <span className="hidden text-muted-foreground sm:inline">
                              ·{" "}
                              {earnedModules
                                .map((m) => `${m.submoduleName} (${m.qualifiedCount})`)
                                .join(", ")}
                            </span>
                          </button>
                        </TableCell>
                        <TableCell className="px-3 py-3 text-right font-bold tabular-nums text-foreground">
                          {formatCurrencyINR(totalIncentive)}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <span
                              className={cn(
                                "inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                                STATUS_STYLES[user.status],
                              )}
                            >
                              {statusLabel(user.status)}
                            </span>
                            {user.utrNumber && (
                              <span className="text-[11px] font-medium text-emerald-700">
                                UTR: {user.utrNumber}
                              </span>
                            )}
                            {user.decisionNote && (
                              <span className="text-[11px] text-muted-foreground">
                                Note: {user.decisionNote}
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Collapsible Module Incentive Breakdown */}
                      {isOpen && (
                        <TableRow className="bg-muted/20 hover:bg-muted/20">
                          <TableCell colSpan={7} className="p-4">
                            <div className="space-y-3 rounded-xl border bg-background p-4 shadow-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                                <div>
                                  <p className="text-sm font-semibold">
                                    Module-wise Incentive Breakdown — {user.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {isSuperAdminView
                                      ? "Per-module qualified lead count and accrued incentive total."
                                      : "Qualified leads earn incentive immediately regardless of Convert button. Reducing to Cold/Unqualified only deducts when status is To be Paid."}
                                  </p>
                                </div>
                                {user.status !== "To be Paid" && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                                    <Lock className="size-3" /> {statusLabel(user.status)}
                                  </span>
                                )}
                              </div>

                              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                {modules.map((mod) => (
                                  <div
                                    key={mod.submoduleId}
                                    className="flex flex-col justify-between rounded-lg border bg-card p-3"
                                  >
                                    <div>
                                      <div className="flex items-start justify-between gap-2">
                                        <div>
                                          <p className="text-sm font-semibold">{mod.submoduleName}</p>
                                          <p className="text-xs text-muted-foreground">
                                            Rate: {formatCurrencyINR(mod.rate)} / qualified lead
                                          </p>
                                        </div>
                                        <p className="text-base font-bold tabular-nums text-indigo-700">
                                          {formatCurrencyINR(mod.incentiveAmount)}
                                        </p>
                                      </div>

                                      <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                                        <span>
                                          Qualified:{" "}
                                          <strong className="text-foreground">{mod.qualifiedCount}</strong>
                                        </span>
                                        <span>
                                          Converted:{" "}
                                          <strong className="text-foreground">{mod.convertedCount}</strong>
                                        </span>
                                      </div>

                                      {!isSuperAdminView && mod.leads.length > 0 && (
                                        <div className="mt-2.5 space-y-1.5 border-t pt-2">
                                          {mod.leads.map((lead) => (
                                            <div
                                              key={lead.id}
                                              className="flex flex-wrap items-center justify-between gap-1.5 rounded bg-muted/40 px-2 py-1 text-xs"
                                            >
                                              <div className="flex items-center gap-1.5">
                                                <span className="font-mono font-medium">
                                                  {lead.vehicleNumber}
                                                </span>
                                                <span
                                                  className={cn(
                                                    "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                                    lead.qualified
                                                      ? "bg-emerald-100 text-emerald-700"
                                                      : "bg-slate-200 text-slate-600",
                                                  )}
                                                >
                                                  {lead.qualified ? "Qualified" : "Cold"}
                                                </span>
                                              </div>
                                              {lead.qualified && (
                                                <div className="flex items-center gap-1">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      toggleLeadConvert(user.userId, lead.id)
                                                    }
                                                    className={cn(
                                                      "rounded border px-1.5 py-0.5 text-[10px] font-medium",
                                                      lead.converted
                                                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                                        : "border-border bg-background text-muted-foreground",
                                                    )}
                                                  >
                                                    {lead.converted ? "Converted" : "Not Converted"}
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      markLeadUnqualifiedOrCold(user.userId, lead.id)
                                                    }
                                                    className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 hover:bg-rose-100"
                                                  >
                                                    Unqualify
                                                  </button>
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    {!isSuperAdminView && (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => addQualifiedLead(user.userId, mod.submoduleId)}
                                        className="mt-2 h-7 w-full justify-center gap-1 border border-dashed text-xs"
                                      >
                                        <Plus className="size-3" /> Add qualified lead
                                      </Button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* SuperAdmin On Hold / Rejection Reason Dialog */}
      <Dialog
        open={decisionModal !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDecisionModal(null);
            setDecisionNote("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Mark{" "}
              {decisionModal === "On Hold"
                ? holdableSelected.length
                : approvableOrRejectableSelected.length}{" "}
              request(s) as {decisionModal === "On Hold" ? "On hold" : decisionModal}?
            </DialogTitle>
            <DialogDescription>
              Add an optional note explaining why the incentive request is{" "}
              {decisionModal === "On Hold" ? "On hold" : decisionModal}.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
            placeholder={`Reason for ${decisionModal ?? ""}...`}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecisionModal(null)}>
              Cancel
            </Button>
            <Button
              variant={decisionModal === "Rejected" ? "destructive" : "default"}
              onClick={() =>
                decisionModal && applySuperAdminDecision(decisionModal, decisionNote)
              }
            >
              Confirm {decisionModal === "On Hold" ? "On hold" : decisionModal}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Accounts Executive Upload UTR Excel Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-5 text-indigo-600" />
              Upload UTR Payment Excel
            </DialogTitle>
            <DialogDescription>
              Upload the sheet returned by the external payments team containing User ID, Name, UTR reference, and Paid status.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/20 p-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                onChange={(e) => void handleUtrFileChange(e)}
                className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-xs file:font-medium"
              />
              <Button type="button" size="sm" variant="outline" onClick={loadSampleUtrRows}>
                Fill sample UTR sheet
              </Button>
            </div>

            {uploadedFileName && (
              <p className="text-xs font-medium text-muted-foreground">
                Loaded file: <span className="text-foreground">{uploadedFileName}</span>
              </p>
            )}

            {utrRows.length > 0 && (
              <div className="max-h-60 overflow-y-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="px-3 text-xs">User ID</TableHead>
                      <TableHead className="px-3 text-xs">Name</TableHead>
                      <TableHead className="px-3 text-xs">UTR Number</TableHead>
                      <TableHead className="px-3 text-right text-xs">Total</TableHead>
                      <TableHead className="px-3 text-xs">New Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {utrRows.map((row) => (
                      <TableRow key={row.userId}>
                        <TableCell className="px-3 text-xs">{row.userId}</TableCell>
                        <TableCell className="px-3 text-xs font-medium">{row.name}</TableCell>
                        <TableCell className="px-3 font-mono text-xs">{row.utr}</TableCell>
                        <TableCell className="px-3 text-right text-xs font-semibold tabular-nums">
                          {formatCurrencyINR(row.amount)}
                        </TableCell>
                        <TableCell className="px-3">
                          <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            {row.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button disabled={utrRows.length === 0} onClick={handleConfirmUtrUpload}>
              Confirm & Mark Paid ({utrRows.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
