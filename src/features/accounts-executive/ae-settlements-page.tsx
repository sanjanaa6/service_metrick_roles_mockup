import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ReceiptIndianRupee,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardStatCard } from "@/components/dashboard/cards/dashboard-stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  computeUserBreakdown,
  formatCurrencyINR,
  useAccountsExecutiveStore,
} from "@/data/accounts-executive-store";
import {
  buildSampleUtrRows,
  downloadApprovedIncentiveExcel,
  parseUtrCsvText,
  type ParsedUtrRow,
} from "./accounts-executive-utils";

export default function AeSettlementsPage() {
  const { configs, users, updateUsers } = useAccountsExecutiveStore();
  const [utrRows, setUtrRows] = useState<ParsedUtrRow[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const enriched = useMemo(
    () => users.map((u) => ({ user: u, ...computeUserBreakdown(u, configs) })),
    [users, configs],
  );

  const approvedRows = useMemo(
    () => enriched.filter((r) => r.user.status === "Approved"),
    [enriched],
  );
  const paidRows = useMemo(
    () => enriched.filter((r) => r.user.status === "Paid"),
    [enriched],
  );

  const approvedTotal = approvedRows.reduce((s, r) => s + r.totalIncentive, 0);
  const paidTotal = paidRows.reduce((s, r) => s + r.totalIncentive, 0);

  const handleLoadSample = () => {
    setUtrRows(buildSampleUtrRows(enriched));
    setUploadedFileName("external-team-utr-paid-sheet.csv");
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const text = await file.text();
    setUtrRows(parseUtrCsvText(text, enriched));
  };

  const handleConfirmUpload = () => {
    if (utrRows.length === 0) return;
    const utrById = new Map(utrRows.map((r) => [r.userId, r.utr]));
    const now = new Date().toISOString();
    updateUsers((prev) =>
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
    setUtrRows([]);
    setUploadedFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.success(`Marked ${utrById.size} user(s) as Paid with UTR reference`);
  };

  return (
    <>
      <PageHeader>
        <div>
          <h1 className="mt-2 text-[25px] font-semibold tracking-tight text-foreground">
            UTR &amp; Bank Settlement
          </h1>
          <p className="mt-0.2 text-[16px] text-muted-foreground">
            Download Approved Excel sheets for external bank payout and upload returned UTR files to mark Paid
          </p>
        </div>
        <Button
          disabled={approvedRows.length === 0}
          onClick={() => downloadApprovedIncentiveExcel(approvedRows, configs)}
          className="gap-2 bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Download className="size-4" />
          Download Approved Excel ({approvedRows.length})
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-6 px-6 py-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <DashboardStatCard
            label="Approved Ready for Download"
            value={formatCurrencyINR(approvedTotal)}
            icon={FileSpreadsheet}
            subtitle={`${approvedRows.length} approved user(s)`}
            variant="gradient"
            gradientClass="bg-gradient-to-br from-sky-600 via-sky-500 to-indigo-600 shadow-lg shadow-sky-200/50"
            iconBgClass="bg-white/20"
            iconColorClass="text-white"
          />
          <DashboardStatCard
            label="Settled (Paid via UTR)"
            value={formatCurrencyINR(paidTotal)}
            icon={CheckCircle2}
            subtitle={`${paidRows.length} paid user(s)`}
            variant="gradient"
            gradientClass="bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-600 shadow-lg shadow-emerald-200/50"
            iconBgClass="bg-white/20"
            iconColorClass="text-white"
          />
          <DashboardStatCard
            label="Matched UTR Preview"
            value={utrRows.length}
            icon={ReceiptIndianRupee}
            subtitle={uploadedFileName ?? "No sheet staged yet"}
            labelClass="text-indigo-700"
            iconBgClass="bg-indigo-100"
            iconColorClass="text-indigo-600"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Card 1: Approved Payouts Queue */}
          <Card className="overflow-hidden border-border/70 shadow-sm">
            <div className="h-1 bg-sky-500" />
            <CardHeader className="border-b bg-muted/20 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">1. Approved Payouts for External Team</CardTitle>
                  <CardDescription className="mt-1">
                    Download Excel once SuperAdmin approves requests.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={approvedRows.length === 0}
                  onClick={() => downloadApprovedIncentiveExcel(approvedRows, configs)}
                  className="gap-1.5"
                >
                  <Download className="size-3.5" /> Download
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="px-4 text-xs">SA / BSA User</TableHead>
                    <TableHead className="px-3 text-xs">Branch</TableHead>
                    <TableHead className="px-4 text-right text-xs">Approved Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvedRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="py-10 text-center text-sm text-muted-foreground">
                        No requests are in <strong>Approved</strong> status right now. Approve requests in SA/BSA Users List to enable Download.
                      </TableCell>
                    </TableRow>
                  ) : (
                    approvedRows.map(({ user, totalIncentive, totalQualified }) => (
                      <TableRow key={user.userId}>
                        <TableCell className="px-4 py-2.5">
                          <p className="font-semibold text-sm">{user.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {user.empId} · {totalQualified} leads
                          </p>
                        </TableCell>
                        <TableCell className="px-3 text-xs text-muted-foreground">
                          {user.branchName}
                        </TableCell>
                        <TableCell className="px-4 text-right font-bold tabular-nums">
                          {formatCurrencyINR(totalIncentive)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Card 2: Upload Returned UTR Excel */}
          <Card className="overflow-hidden border-border/70 shadow-sm">
            <div className="h-1 bg-indigo-500" />
            <CardHeader className="border-b bg-muted/20 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">2. Upload UTR Excel Sheet</CardTitle>
                  <CardDescription className="mt-1">
                    Upload returned Excel/CSV with User ID, Name &amp; UTR reference to mark Paid.
                  </CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={handleLoadSample}>
                  Fill sample UTR sheet
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/20 p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xls,.xlsx"
                  onChange={(e) => void handleFileChange(e)}
                  className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-xs file:font-medium"
                />
                <Button
                  size="sm"
                  disabled={utrRows.length === 0}
                  onClick={handleConfirmUpload}
                  className="gap-1.5"
                >
                  <Upload className="size-3.5" /> Confirm &amp; Mark Paid ({utrRows.length})
                </Button>
              </div>

              {utrRows.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="px-3 text-xs">User</TableHead>
                        <TableHead className="px-3 text-xs">UTR Number</TableHead>
                        <TableHead className="px-3 text-right text-xs">Amount</TableHead>
                        <TableHead className="px-3 text-xs">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {utrRows.map((r) => (
                        <TableRow key={r.userId}>
                          <TableCell className="px-3 text-xs font-medium">{r.name}</TableCell>
                          <TableCell className="px-3 font-mono text-xs">{r.utr}</TableCell>
                          <TableCell className="px-3 text-right text-xs font-semibold tabular-nums">
                            {formatCurrencyINR(r.amount)}
                          </TableCell>
                          <TableCell className="px-3">
                            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                              {r.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Paid UTR Ledger */}
        <Card className="overflow-hidden border-border/70 shadow-sm">
          <div className="h-1 bg-emerald-500" />
          <CardHeader className="border-b bg-muted/20 pb-3">
            <CardTitle className="text-base">3. Paid UTR History</CardTitle>
            <CardDescription>All incentives confirmed Paid after UTR upload.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="px-4 text-xs">SA / BSA User</TableHead>
                  <TableHead className="px-3 text-xs">Branch</TableHead>
                  <TableHead className="px-3 text-xs">UTR Number</TableHead>
                  <TableHead className="px-3 text-right text-xs">Qualified Leads</TableHead>
                  <TableHead className="px-4 text-right text-xs">Settled Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paidRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                      No payouts marked Paid yet. Upload a UTR sheet above to complete settlement.
                    </TableCell>
                  </TableRow>
                ) : (
                  paidRows.map(({ user, totalQualified, totalIncentive }) => (
                    <TableRow key={user.userId}>
                      <TableCell className="px-4 py-3 font-semibold text-sm">
                        {user.name}{" "}
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                          ({user.empId})
                        </span>
                      </TableCell>
                      <TableCell className="px-3 text-xs text-muted-foreground">
                        {user.branchName}
                      </TableCell>
                      <TableCell className="px-3 font-mono text-xs text-emerald-700">
                        {user.utrNumber ?? "UTR-CONFIRMED"}
                      </TableCell>
                      <TableCell className="px-3 text-right text-xs tabular-nums">
                        {totalQualified}
                      </TableCell>
                      <TableCell className="px-4 text-right font-bold tabular-nums text-emerald-700">
                        {formatCurrencyINR(totalIncentive)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
