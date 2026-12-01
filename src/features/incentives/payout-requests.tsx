import { Fragment, useRef, useState } from "react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { ChevronDown, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  decideIncentiveRequests, getIncentiveRequests, markIncentivesSent, withdrawIncentiveRequest,
  type IncentiveRequest, type IncentiveStatus, type PayoutDownload,
} from "@/services/incentive-client";
import { RequestDetails } from "./payout-details";
import { formatPayoutPeriod, isDownloadable, PAYOUT_STATUSES, statusLabel, type PayoutCapabilities } from "./status";
import { EmptyRow, Field, FilterSelect, money, Pill, SkeletonRows, STATUS_TONE, tdCls, thCls } from "./ui";

type Action = "approve" | "reject" | "withdraw" | "sent";
type RequestStatus = IncentiveStatus | "partially_paid" | "";
const requestStatusLabel = (status: IncentiveStatus | "mixed" | "partially_paid") =>
  status === "partially_paid" ? "Partially paid" : statusLabel(status);
const actionText: Record<Action, string> = {
  approve: "Approve",
  reject: "Reject",
  withdraw: "Withdraw",
  sent: "Mark sent for payment",
};

export function PayoutRequests({ queue, caps, myId, selfApprove, download, downloading, refresh, focusList }: {
  queue: "review" | "payments" | "overview";
  caps: PayoutCapabilities;
  myId: number;
  selfApprove: boolean;
  download: (target: PayoutDownload) => void;
  downloading: boolean;
  refresh: () => void;
  focusList: () => void;
}) {
  const [status, setStatus] = useState<RequestStatus>(queue === "review" ? "requested" : queue === "payments" ? "approved" : "");
  const [picked, setPicked] = useState(new Set<string>());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ action: Action; rows: IncentiveRequest[]; selectedCount: number } | null>(null);
  const [note, setNote] = useState("");
  const trigger = useRef<HTMLButtonElement | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const requests = useInfiniteQuery({
    queryKey: ["incentive", "requests", status],
    queryFn: ({ pageParam }) => getIncentiveRequests(status || undefined, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextAfterId ?? undefined,
  });
  const rows = requests.data?.pages.flatMap((page) => page.requests) ?? [];
  const canDecide = (r: IncentiveRequest) => queue === "review" && caps.decide && r.statuses.includes("requested") && (selfApprove || r.submittedBy !== myId);
  const canWithdraw = (r: IncentiveRequest) => queue === "review" && caps.submit && r.statuses.length === 1 && r.statuses[0] === "requested";
  const canSend = (r: IncentiveRequest) => queue === "payments" && status === "approved" && caps.settle && r.statuses.includes("approved");
  const canDownload = (r: IncentiveRequest) => queue === "payments" && caps.export &&
    (status === "partially_paid" || (status !== "" && isDownloadable(status))) &&
    r.outstandingAmount != null && r.outstandingAmount > 0 && !r.legacySettlement;
  const selectable = rows.filter((r) => canDecide(r) || canWithdraw(r) || canSend(r) || canDownload(r));
  const selected = selectable.filter((r) => picked.has(r.paymentRequestId));
  const pending = selected.filter(canDecide);
  const withdrawable = selected.filter(canWithdraw);
  const sendable = selected.filter(canSend);
  const exportable = selected.filter(canDownload);
  const showSelection = queue !== "overview" && status !== "paid";
  const cols = showSelection ? 5 : 4;

  const apply = useMutation({
    mutationFn: async ({ action, rows: targets }: NonNullable<typeof confirmation>) => {
      const ids = targets.map((r) => r.paymentRequestId);
      if (action === "sent") await markIncentivesSent(ids);
      else if (action !== "withdraw") await decideIncentiveRequests({ payment_request_ids: ids, action, note: note.trim() || undefined });
      else {
        let withdrawn = 0;
        for (const id of ids) {
          try {
            await withdrawIncentiveRequest(id);
            withdrawn++;
          } catch (e) {
            if (!withdrawn) throw e;
            throw new Error(`${withdrawn} of ${ids.length} requests were withdrawn before the operation stopped. Refresh the list before trying again.`);
          }
        }
      }
      return { action, count: ids.length };
    },
    onSuccess: ({ action, count }) => {
      const label = { approve: "approved", reject: "rejected", withdraw: "withdrawn", sent: "marked sent for payment" }[action];
      toast.success(`${count} ${count === 1 ? "request" : "requests"} ${label}.`);
      setConfirmation(null);
      setPicked(new Set());
      refresh();
    },
    onError: refresh,
  });

  function confirm(action: Action, targets: IncentiveRequest[], button: HTMLButtonElement) {
    if (!targets.length || targets.length > 500) return;
    trigger.current = button;
    apply.reset();
    setNote("");
    setConfirmation({ action, rows: targets, selectedCount: selected.length });
  }
  const confirmRows = confirmation?.rows ?? [];
  const actionStatus = confirmation?.action === "sent" ? "approved" : "requested";
  const batches = confirmRows.map((r) => r.byStatus?.[actionStatus]);
  const confirmTotal = batches.length && batches.every(Boolean)
    ? money(batches.reduce((cents, batch) => cents + Math.round((batch?.amount ?? 0) * 100), 0) / 100)
    : null;
  const allSelected = selectable.length > 0 && selected.length === selectable.length;
  const statusOptions: Exclude<RequestStatus, "">[] = queue === "payments" ? ["approved", "payment_waiting", "partially_paid", "paid"]
    : [...PAYOUT_STATUSES.filter((s) => s !== "to_be_paid"), "partially_paid"];

  return (
    <>
      {queue !== "review" && (
        <div className="border-b px-4 py-4 sm:px-5">
          <Field label="Request status" className="max-w-xs">
            <FilterSelect ariaLabel="Request status" value={status} allLabel={queue === "payments" ? undefined : "All statuses"}
              options={statusOptions.map((s) => ({ value: s, label: requestStatusLabel(s) }))}
              onChange={(s) => { setPicked(new Set()); setExpanded(null); setStatus(s as RequestStatus); }} />
          </Field>
        </div>
      )}
      {showSelection && (
        <div className={cn("space-y-2 border-b px-4 py-3 sm:px-5", selected.length > 0 && "bg-primary/5")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm" aria-live="polite">
              {selected.length ? `${selected.length} ${selected.length === 1 ? "request" : "requests"} selected`
                : queue === "review" ? "Open a request to check its details, then select it to take action."
                  : "Select requests to see the actions available for them."}
            </p>
            {selected.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>Clear selection</Button>
                {pending.length > 0 && <Button size="sm" disabled={pending.length > 500} onClick={(e) => confirm("approve", pending, e.currentTarget)}>Approve {pending.length}</Button>}
                {pending.length > 0 && <Button size="sm" variant="destructiveOutline" disabled={pending.length > 500} onClick={(e) => confirm("reject", pending, e.currentTarget)}>Reject {pending.length}</Button>}
                {withdrawable.length > 0 && <Button size="sm" variant="outline" disabled={withdrawable.length > 500} onClick={(e) => confirm("withdraw", withdrawable, e.currentTarget)}>Withdraw {withdrawable.length}</Button>}
                {exportable.length > 0 && <Button size="sm" variant="outline" loading={downloading} onClick={() => download({ scope: "selected", ids: exportable.map((r) => r.paymentRequestId) })}>
                  <Download /> Download {exportable.length} selected
                </Button>}
                {sendable.length > 0 && <Button size="sm" disabled={sendable.length > 500} onClick={(e) => confirm("sent", sendable, e.currentTarget)}>Mark {sendable.length} sent for payment</Button>}
              </div>
            )}
          </div>
          {selected.length > 500 && <p className="text-sm">Select up to 500 requests to change their status at once.</p>}
          {exportable.length > 0 && <p className="text-sm text-muted-foreground">The download shows original gross and the current balance for each eligible request.</p>}
        </div>
      )}
      <Table>
        <TableHeader><TableRow>
          {showSelection && <TableHead className={`${thCls} w-10`}>
            <Checkbox aria-label="Select eligible requests shown" disabled={!selectable.length}
              checked={allSelected ? true : selected.length > 0 ? "indeterminate" : false}
              onCheckedChange={(v) => setPicked(v === true ? new Set(selectable.map((r) => r.paymentRequestId)) : new Set())} />
          </TableHead>}
          <TableHead className={thCls}>Person</TableHead>
          <TableHead className={`${thCls} text-right`}>{queue === "payments" || status === "partially_paid" ? "Outstanding" : status ? `${requestStatusLabel(status)} (before tax)` : "Request total (before tax)"}</TableHead>
          <TableHead className={thCls}>Status</TableHead>
          <TableHead className={thCls}>Request period</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {requests.isLoading ? <SkeletonRows cols={cols} /> : requests.isError && !rows.length ? (
            <TableRow><TableCell colSpan={cols} className="space-y-2 p-5 text-center">
              <p role="alert" className="text-destructive">Could not load requests.</p>
              <Button size="sm" variant="outline" onClick={() => void requests.refetch()}>Try again</Button>
            </TableCell></TableRow>
          ) : !rows.length ? <EmptyRow cols={cols} text={queue === "review" ? "No requests are awaiting approval." : "No payment requests match this status."} />
            : rows.map((r) => {
              const id = r.paymentRequestId;
              const open = expanded === id;
              const stageAmount = queue === "payments" || status === "partially_paid"
                ? r.outstandingAmount : status ? r.byStatus?.[status]?.amount : r.grossTotal;
              const canSelect = canDecide(r) || canWithdraw(r) || canSend(r) || canDownload(r);
              return (
                <Fragment key={id}>
                  <TableRow data-state={picked.has(id) ? "selected" : undefined}>
                    {showSelection && <TableCell className={tdCls}>
                      <Checkbox aria-label={`Select request for ${r.name}, ${id}`} checked={picked.has(id) && canSelect} disabled={!canSelect}
                        onCheckedChange={(v) => setPicked((prev) => {
                          const next = new Set(prev);
                          if (v === true) next.add(id); else next.delete(id);
                          return next;
                        })} />
                    </TableCell>}
                    <TableCell className={`${tdCls} min-w-36 whitespace-normal`}>
                      <Button size="sm" variant="ghost" className="h-auto max-w-full justify-start whitespace-normal px-1 text-left font-semibold"
                        aria-expanded={open} aria-controls={open ? `payout-request-${id}` : undefined} onClick={() => setExpanded(open ? null : id)}>
                         <ChevronDown className={cn(open && "rotate-180")} aria-hidden="true" /> {r.name}
                       </Button>
                      <p className="pl-1 text-xs text-muted-foreground">{id}</p>
                      {queue === "review" && caps.decide && !selfApprove && myId === r.submittedBy && (
                        <p className="pl-1 text-xs text-muted-foreground">You submitted this. Another approver must decide.</p>
                      )}
                    </TableCell>
                    <TableCell className={`${tdCls} text-right font-medium tabular-nums`}>{stageAmount == null ? "—" : money(stageAmount)}</TableCell>
                    <TableCell className={tdCls}><div className="flex flex-wrap gap-1">
                      {r.settlementStatus === "partially_paid" && <Pill tone="amber">Partially paid</Pill>}
                      {r.legacySettlement && <Pill>Historical record</Pill>}
                      {PAYOUT_STATUSES.filter((s) => r.statuses.includes(s)).map((s) => <Pill key={s} tone={STATUS_TONE[s]}>{statusLabel(s)}</Pill>)}
                    </div></TableCell>
                    <TableCell className={tdCls}>{formatPayoutPeriod(r.periodFrom, r.periodTo)}</TableCell>
                  </TableRow>
                  {open && <TableRow className="bg-muted/20 hover:bg-muted/20">
                    <TableCell colSpan={cols} className="px-4 py-3">
                      <div id={`payout-request-${id}`} className="w-0 min-w-full whitespace-normal">
                        <RequestDetails request={r} />
                      </div>
                    </TableCell>
                  </TableRow>}
                </Fragment>
              );
            })}
        </TableBody>
      </Table>
      {(requests.hasNextPage || requests.isFetchNextPageError) && (
        <div className="border-t p-3 text-center">
          {requests.isFetchNextPageError && <p role="alert" className="text-sm text-destructive">Could not load more requests.</p>}
          <Button size="sm" variant="outline" loading={requests.isFetchingNextPage} onClick={() => void requests.fetchNextPage()}>Show more requests</Button>
        </div>
      )}
      {confirmation && (
        <Dialog open onOpenChange={(open) => { if (!open && !apply.isPending) setConfirmation(null); }}>
          <DialogContent
            className="max-h-[90dvh] overflow-y-auto"
            showCloseButton={!apply.isPending}
            onOpenAutoFocus={(e) => { e.preventDefault(); title.current?.focus(); }}
            onCloseAutoFocus={(e) => { e.preventDefault(); if (trigger.current?.isConnected) trigger.current.focus(); else focusList(); }}
          >
            <DialogHeader>
              <DialogTitle ref={title} tabIndex={-1}>{actionText[confirmation.action]}?</DialogTitle>
              <DialogDescription>
                {confirmation.action === "approve" ? "Only incentives awaiting approval will be approved. Approval cannot be undone."
                  : confirmation.action === "reject" ? "Only incentives awaiting approval will be rejected."
                    : confirmation.action === "withdraw" ? "The incentives will go back to Ready to request. This does not cancel any completed payments."
                      : "Only approved incentives will be marked sent. This does not send money or mark them as paid."}
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              <p className="font-semibold">{confirmRows.length} of {confirmation.selectedCount} selected {confirmation.selectedCount === 1 ? "request" : "requests"}{confirmTotal ? ` · ${confirmTotal} before tax` : ""}</p>
              <div className="mt-1 max-h-32 overflow-auto break-words" tabIndex={0} role="region" aria-label="People affected">
                {confirmRows.map((r) => r.name).join(", ")}
              </div>
            </div>
            {(confirmation.action === "approve" || confirmation.action === "reject") && (
              <Field label={confirmation.action === "approve" ? "Approval note (required)" : "Rejection reason (optional)"}>
                <Input maxLength={1000} disabled={apply.isPending} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            )}
            {apply.isError && <p role="alert" className="text-sm text-destructive">{apply.error.message} Close this dialog and check the latest status before trying again.</p>}
            <DialogFooter>
              <Button variant="outline" disabled={apply.isPending} onClick={() => setConfirmation(null)}>{apply.isError ? "Close" : "Cancel"}</Button>
              <Button variant={confirmation.action === "reject" ? "destructive" : "default"}
                disabled={apply.isError || (confirmation.action === "approve" && !note.trim())} loading={apply.isPending} onClick={() => apply.mutate(confirmation)}>
                {actionText[confirmation.action]}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
