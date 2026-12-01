import { useState } from "react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { Download, FileBarChart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  cardCls,
  EmptyRow,
  Field,
  FilterSelect,
  IncentivePage,
  money,
  SkeletonRows,
  tdCls,
  thCls,
} from "@/features/incentives/ui";
import {
  downloadIncentiveLedger,
  downloadIncentiveReport,
  getIncentiveReport,
  getPaymentReport,
  type ReportDimension,
} from "@/services/incentive-client";

const DIMENSIONS: { value: ReportDimension; label: string }[] = [
  { value: "overall", label: "Everything together" },
  { value: "user", label: "Each person" },
  { value: "branch", label: "Each branch" },
  { value: "branch-user", label: "Each person, split by branch" },
  { value: "category", label: "Each category" },
];
const DATE_TYPES = [
  { value: "lead", label: "Date lead was created" },
  { value: "qualified", label: "Date lead qualified" },
];

const pct = (a: number, b: number) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);
function Bar({ value, of, className = "h-1.5" }: { value: number; of: number; className?: string }) {
  return (
    <div role="progressbar" aria-valuenow={pct(value, of)} aria-valuemin={0} aria-valuemax={100} aria-label="Share of gross closed" className={`w-full overflow-hidden rounded-full bg-muted ${className}`}>
      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct(value, of)}%` }} />
    </div>
  );
}

export default function IncentiveReportsPage() {
  const [dimension, setDimension] = useState<ReportDimension>("overall");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [dateType, setDateType] = useState<"lead" | "qualified">("lead");
  const [tab, setTab] = useState<"report" | "payments">("report");
  const incomplete = Boolean(from) !== Boolean(to);
  const reversed = Boolean(from && to && from > to);
  const invalidRange = incomplete || reversed;
  const filter = from && to ? { from, to, date_type: dateType } : {};

  const reportQ = useInfiniteQuery({
    queryKey: ["incentive", "report", dimension, filter],
    queryFn: ({ pageParam }) => getIncentiveReport(dimension, filter, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: tab === "report" && !invalidRange,
  });
  const paymentsQ = useInfiniteQuery({
    queryKey: ["incentive", "payments", from, to],
    queryFn: ({ pageParam }) => getPaymentReport({ ...(from && to ? { from, to } : {}), after_id: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextAfterId ?? undefined,
    enabled: tab === "payments" && !invalidRange,
  });
  const exportXlsx = useMutation({
    mutationFn: (target: ReportDimension | "ledger") =>
      target === "ledger" ? downloadIncentiveLedger(filter) : downloadIncentiveReport(target, filter),
    onSuccess: (blob, target) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `incentives-${target}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Export failed"),
  });

  const showUser = dimension === "user" || dimension === "branch-user";
  const showBranch = dimension === "branch" || dimension === "branch-user";
  const rows = invalidRange ? [] : reportQ.data?.pages.flatMap((p) => p.rows) ?? [];
  const payments = invalidRange ? [] : paymentsQ.data?.pages.flatMap((p) => p.payments) ?? [];
  // Totals cover the whole report (the server sums everything), not only the rows loaded so far.
  const total = invalidRange ? null : reportQ.data?.pages[0]?.totals;
  const activeQuery = tab === "report" ? reportQ : paymentsQ;
  const reportCols = 8 + Number(showBranch) + Number(showUser) * 2 + Number(dimension === "category");

  return (
    <IncentivePage
      icon={FileBarChart}
      title="Incentive reports"
      description="Review incentive gross by lead period, or actual bank transfers by transfer date."
      actions={
        tab === "report" && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" loading={exportXlsx.isPending && exportXlsx.variables !== "ledger"} disabled={invalidRange || exportXlsx.isPending} onClick={() => exportXlsx.mutate(dimension)}>
              <Download /> Export summary Excel
            </Button>
            <Button variant="outline" loading={exportXlsx.isPending && exportXlsx.variables === "ledger"} disabled={invalidRange || exportXlsx.isPending} onClick={() => exportXlsx.mutate("ledger")}>
              <Download /> Export ledger Excel
            </Button>
          </div>
        )
      }
    >
      {tab === "report" && (
        <section aria-label="Summary" className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[
              { label: "Earned", value: total?.earned, help: "Approved, sent for payment or paid", dot: "bg-blue-500" },
              { label: "Closed gross", value: total?.paid, help: "Gross of closed incentive lines, not cash", dot: "bg-emerald-500", cls: "text-emerald-700" },
              { label: "Open gross", value: total?.awaitingPayment, help: "Gross before subtracting partial transfers", dot: "bg-amber-500", cls: "text-amber-700" },
              { label: "Not yet approved", value: total?.inProgress, help: "Waiting to be requested or approved", dot: "bg-slate-400" },
              { label: "Rejected", value: total?.rejected, help: "Approver said no", dot: "bg-red-500", cls: "text-red-700" },
            ].map((t) => (
              <div key={t.label} className="rounded-xl border bg-card p-4 shadow-sm">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className={`size-2 rounded-full ${t.dot}`} aria-hidden="true" /> {t.label}
                </p>
                {reportQ.isLoading ? (
                  <div className="mt-2 h-7 w-24 animate-pulse rounded bg-muted" />
                ) : (
                  <p className={`mt-1 text-xl font-semibold tabular-nums ${t.cls ?? ""}`}>{t.value === undefined ? "—" : money(t.value)}</p>
                )}
                <p className="mt-0.5 text-xs leading-tight text-muted-foreground">{t.help}</p>
              </div>
            ))}
          </div>
          {total && total.earned > 0 && (
            <div className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{pct(total.paid, total.earned)}% of earned gross is closed</span>
                <span className="text-muted-foreground">{money(total.awaitingPayment)} open gross</span>
              </div>
              <Bar value={total.paid} of={total.earned} className="mt-2 h-2.5" />
            </div>
          )}
          <details className="rounded-xl border bg-card px-4 py-3 text-sm shadow-sm">
            <summary className="cursor-pointer font-medium">How are these numbers worked out?</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              <li><b className="text-foreground">Earned</b> = incentives that are approved, sent for payment or paid.</li>
              <li><b className="text-foreground">Open gross</b> = earned minus closed gross. Partial transfers are not allocated to lead lines; see Payments made for cash.</li>
              <li><b className="text-foreground">Not yet approved</b> = incentives still waiting to be requested or approved.</li>
              <li><b className="text-foreground">Leads created</b> always uses creation date. <b className="text-foreground">Leads qualified for incentives</b> counts non-cancelled incentive records, including ones worth ₹0.</li>
              <li>Amounts are before tax. Cancelled incentives (for example, a lead that went cold before approval) are left out.</li>
              <li>Export ledger Excel lists one row per incentive for the selected dates. “Show me” changes only the summary.</li>
            </ul>
          </details>
        </section>
      )}
      <Card className={cardCls}>
        <CardHeader className="border-b bg-muted/20 pb-4">
          <div className="flex flex-col gap-4">
            <Tabs value={tab} onValueChange={(v) => setTab(v as "report" | "payments")}>
              <TabsList>
                <TabsTrigger value="report">Earnings</TabsTrigger>
                <TabsTrigger value="payments">Payments made</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="From">
                <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
              </Field>
              <Field label="To">
                <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
              </Field>
              {tab === "report" && (
                <>
                  <Field label="Filter dates by">
                    <FilterSelect value={dateType} onChange={(v) => setDateType(v as "lead" | "qualified")} options={DATE_TYPES} />
                  </Field>
                  <Field label="Show me">
                    <FilterSelect value={dimension} onChange={(v) => setDimension(v as ReportDimension)} options={DIMENSIONS} />
                  </Field>
                </>
              )}
            </div>
            {invalidRange && (
              <p role="alert" className="text-sm text-destructive">
                {reversed ? "From must be on or before To." : "Pick both From and To dates to filter, or clear both to see everything."}
              </p>
            )}
            {!invalidRange && activeQuery.isError && (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                {activeQuery.isFetchNextPageError ? "Could not load more rows. The rows below are still available." :
                  activeQuery.data ? "Could not refresh this report. The last loaded values are shown." : "Could not load this report."}
                {!activeQuery.isFetchNextPageError && <Button size="sm" variant="ghost" onClick={() => void activeQuery.refetch()}>Try again</Button>}
              </div>
            )}
          </div>
        </CardHeader>

        {tab === "payments" && (
          <CardHeader className="pb-0 pt-5">
            <CardTitle className="text-base">Completed payments</CardTitle>
            <CardDescription>Each confirmed bank transfer appears in its transfer month, even if the request is still open. Historical records show old ledger gross, not verified cash. UTR is the bank reference number.</CardDescription>
          </CardHeader>
        )}
        <CardContent className="p-0">
          {tab === "report" && !invalidRange && (!reportQ.isError || reportQ.data) ? (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {showBranch && <TableHead className={thCls}>Branch</TableHead>}
                  {showUser && <TableHead className={thCls}>Name</TableHead>}
                  {showUser && <TableHead className={thCls}>Employee ID</TableHead>}
                  {dimension === "category" && <TableHead className={thCls}>Category</TableHead>}
                  <TableHead className={`${thCls} text-right`}>Leads created</TableHead>
                  <TableHead className={`${thCls} text-right`}>Leads qualified for incentives</TableHead>
                  <TableHead className={`${thCls} text-right`}>Earned</TableHead>
                  <TableHead className={`${thCls} text-right`}>Closed gross</TableHead>
                  <TableHead className={thCls}>Paid so far</TableHead>
                  <TableHead className={`${thCls} text-right`}>Open gross</TableHead>
                  <TableHead className={`${thCls} text-right`}>Not yet approved</TableHead>
                  <TableHead className={`${thCls} text-right`}>Rejected</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportQ.isLoading ? (
                  <SkeletonRows cols={reportCols} />
                ) : rows.length === 0 ? (
                  <EmptyRow cols={reportCols} text="No incentives match these filters." />
                ) : (
                  rows.map((r, i) => (
                    <TableRow key={`${r.branchId}-${r.userId}-${r.submoduleId}-${i}`}>
                      {showBranch && <TableCell className={tdCls}>{r.branchName ?? ""}</TableCell>}
                      {showUser && <TableCell className={`${tdCls} font-medium`}>{r.userName ?? "System / webhook"}</TableCell>}
                      {showUser && <TableCell className={`${tdCls} text-muted-foreground`}>{r.empId ?? ""}</TableCell>}
                      {dimension === "category" && <TableCell className={`${tdCls} font-medium`}>{r.categoryName ?? ""}</TableCell>}
                      <TableCell className={`${tdCls} text-right tabular-nums`}>{r.leadsGenerated}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums`}>{r.qualified}</TableCell>
                      <TableCell className={`${tdCls} text-right font-medium tabular-nums`}>{money(r.earned)}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums text-emerald-700`}>{money(r.paid)}</TableCell>
                      <TableCell className={`${tdCls} min-w-28`}>
                        {r.earned > 0 ? (
                          <div className="flex items-center gap-2">
                            <Bar value={r.paid} of={r.earned} />
                            <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{pct(r.paid, r.earned)}%</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Nothing earned</span>
                        )}
                      </TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums`}>{money(r.awaitingPayment)}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums text-muted-foreground`}>{money(r.inProgress)}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums text-red-700`}>{money(r.rejected)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          ) : null}
          {tab === "report" && !invalidRange && reportQ.hasNextPage && (
            <div className="border-t p-3 text-center">
              <Button variant="outline" size="sm" loading={reportQ.isFetchingNextPage} onClick={() => reportQ.fetchNextPage()}>
                Load more
              </Button>
              <p className="mt-1 text-xs text-muted-foreground">Totals and both Excel exports cover all matching records, not only those shown.</p>
            </div>
          )}
          {tab === "payments" && !invalidRange && (!paymentsQ.isError || paymentsQ.data) ? (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={thCls}>Payment request</TableHead>
                  <TableHead className={thCls}>User</TableHead>
                  <TableHead className={thCls}>Transfer date</TableHead>
                  <TableHead className={`${thCls} text-right`}>Actual cash</TableHead>
                  <TableHead className={thCls}>Approved by</TableHead>
                  <TableHead className={`${thCls} text-right`}>Deduction</TableHead>
                  <TableHead className={`${thCls} text-right`}>Historical gross</TableHead>
                  <TableHead className={thCls}>UTR</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentsQ.isLoading ? (
                  <SkeletonRows cols={8} />
                ) : payments.length === 0 ? (
                  <EmptyRow cols={8} text="No completed payments in this period." />
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.paymentId}>
                      <TableCell className={`${tdCls} font-mono text-xs`}>{p.paymentRequestId}</TableCell>
                      <TableCell className={`${tdCls} font-medium`}>{p.name}<p className="text-xs text-muted-foreground">User {p.userId}{p.empId ? ` · Emp ${p.empId}` : ""}</p></TableCell>
                      <TableCell className={tdCls}>{p.payoutDate ?? "—"}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums`}>{p.cashAmount == null ? "—" : money(p.cashAmount)}</TableCell>
                      <TableCell className={`${tdCls} text-muted-foreground`}>{p.approvedBy ?? ""}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums`}>{p.deductionAmount == null ? "—" : money(p.deductionAmount)}</TableCell>
                      <TableCell className={`${tdCls} text-right tabular-nums`}>{p.source === "legacy" && p.amount != null ? money(p.amount) : "—"}</TableCell>
                      <TableCell className={`${tdCls} font-mono text-xs`}>{p.utr ?? ""}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          ) : null}
          {tab === "payments" && !invalidRange && paymentsQ.hasNextPage && (
            <div className="border-t p-3 text-center">
              <Button variant="outline" size="sm" loading={paymentsQ.isFetchingNextPage} onClick={() => paymentsQ.fetchNextPage()}>
                Load more
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </IncentivePage>
  );
}
