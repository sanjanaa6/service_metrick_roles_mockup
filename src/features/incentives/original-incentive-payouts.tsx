import { useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, CalendarCheck, CircleHelp, Download, FileSpreadsheet, Upload, Wallet } from "lucide-react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { CAPABILITY_KEYS } from "@/authorization/capability-contract";
import { useCapabilityAccess } from "@/authorization/capability-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAccountsExecutiveStore } from "@/data/accounts-executive-store";
import { IncentiveConfigTab } from "@/features/accounts-executive/incentive-config-tab";
import { SaUsersListTab } from "@/features/accounts-executive/sa-users-list-tab";
import { PayoutGuide } from "@/features/incentives/payout-guide";
import { PayoutPaymentDialog } from "@/features/incentives/payout-payment-dialog";
import { PayoutPeople } from "@/features/incentives/payout-people";
import { PayoutRequests } from "@/features/incentives/payout-requests";
import { defaultPayoutQueue, formatPayoutPeriod, PAYOUT_STATUSES, payoutQueues, statusLabel, type PayoutCapabilities, type PayoutQueue } from "@/features/incentives/status";
import { cardCls, IncentivePage, money, Pill, STATUS_TONE } from "@/features/incentives/ui";
import { cn } from "@/lib/utils";
import {
  dismissPreparedRun, downloadPayoutExcel, downloadSamplePayoutExcel, getIncentiveSummary, getPreparedRuns,
  type IncentiveStatus, type PreparedRun,
} from "@/services/incentive-client";
import type { RootState } from "@/store/store";

type SuperAdminExtraTab = "incentive-config" | "sa-users";
type PayoutTab = PayoutQueue | SuperAdminExtraTab;

const payoutKeys = new Set(["summary", "users", "requests", "runs", "items", "report", "payments"]);
const queueTitle: Record<PayoutTab, string> = {
  prepare: "Prepare payouts",
  review: "Review requests",
  payments: "Confirm payments",
  overview: "Overview",
  "incentive-config": "Incentive config",
  "sa-users": "SA/BSA users list",
};
const overviewHelp: Record<IncentiveStatus, string> = {
  to_be_paid: "Earned and not yet requested",
  requested: "Waiting for a decision",
  approved: "Approved and ready to send",
  payment_waiting: "Payment not yet confirmed",
  paid: "Payment confirmed",
  rejected: "Check the reason before requesting again",
};

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function IncentivePayoutsPage() {
  const qc = useQueryClient();
  const { contract } = useCapabilityAccess();
  const has = new Set(contract?.capabilities ?? []);
  const caps: PayoutCapabilities = {
    submit: has.has(CAPABILITY_KEYS.INCENTIVES_PAYOUTS_SUBMIT),
    decide: has.has(CAPABILITY_KEYS.INCENTIVES_PAYOUTS_DECIDE),
    export: has.has(CAPABILITY_KEYS.INCENTIVES_PAYOUTS_EXPORT),
    settle: has.has(CAPABILITY_KEYS.INCENTIVES_PAYOUTS_SETTLE),
  };
  const selfApprove = has.has(CAPABILITY_KEYS.INCENTIVES_PAYOUTS_SELF_APPROVE);
  const myId = Number(useSelector((s: RootState) => s.user.data?.id));
  const roleName = useSelector((s: RootState) => s.user.data?.role_name ?? s.user.data?.role ?? "");
  const isSuperAdmin = roleName === "SuperAdmin";
  const aeStore = useAccountsExecutiveStore();
  const [chosenQueue, setChosenQueue] = useState<PayoutTab | null>(null);
  const available = payoutQueues(caps);
  const availableTabs: PayoutTab[] = isSuperAdmin
    ? [...available, "incentive-config", "sa-users"]
    : available;
  const currentTab: PayoutTab =
    chosenQueue && availableTabs.includes(chosenQueue)
      ? chosenQueue
      : defaultPayoutQueue(caps);
  const queue: PayoutQueue =
    currentTab === "incentive-config" || currentTab === "sa-users"
      ? defaultPayoutQueue(caps)
      : currentTab;
  const [lookup, setLookup] = useState<"people" | "requests">("people");
  const [lookupStatus, setLookupStatus] = useState<IncentiveStatus | "">("");
  const [run, setRun] = useState<PreparedRun>();
  const [guideOpen, setGuideOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const guideTrigger = useRef<HTMLButtonElement>(null);
  const uploadTrigger = useRef<HTMLButtonElement>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);

  const summary = useQuery({ queryKey: ["incentive", "summary", "all"], queryFn: () => getIncentiveSummary({}) });
  const prepared = useInfiniteQuery({
    queryKey: ["incentive", "runs"],
    queryFn: ({ pageParam }) => getPreparedRuns(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.cursor ?? undefined,
    enabled: currentTab === "prepare",
  });
  const refresh = () => {
    void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === "incentive" && payoutKeys.has(String(q.queryKey[1])) });
  };
  const focusList = () => listTitle.current?.focus();
  const download = useMutation({
    mutationFn: downloadPayoutExcel,
    onSuccess: (blob) => { saveBlob(blob, "incentive-payouts.xlsx"); toast.success("Payout sheet downloaded."); },
    onError: (e) => toast.error(e.message),
  });
  const sample = useMutation({
    mutationFn: downloadSamplePayoutExcel,
    onSuccess: (blob) => saveBlob(blob, "incentive-payout-example.xlsx"),
    onError: (e) => toast.error(e.message),
  });
  const dismiss = useMutation({
    mutationFn: dismissPreparedRun,
    onSuccess: (_, id) => {
      if (run?.id === id) setRun(undefined);
      refresh();
      toast.success("Prepared period dismissed.");
    },
    onError: (e) => toast.error(e.message),
  });

  const byStatus = summary.data?.byStatus;
  const ready = byStatus?.to_be_paid.count ?? 0;
  const pending = byStatus?.requested.count ?? 0;
  const approved = byStatus?.approved.count ?? 0;
  const sent = byStatus?.payment_waiting.count ?? 0;
  const rejected = byStatus?.rejected.count ?? 0;
  const uploadFirst = caps.settle && (!caps.export || sent > 0 || approved === 0);
  const next = queue === "prepare" ? {
    title: "Choose incentives to send for approval",
    text: `${ready} ready to request${rejected ? ` · ${rejected} rejected` : ""}. Select people for a period, or pick individual incentives.`,
  } : queue === "review" ? {
    title: caps.decide ? "Check requests awaiting approval" : "Track requests awaiting approval",
    text: `${pending} ${pending === 1 ? "incentive" : "incentives"} awaiting approval. Open a request to see the incentives and the note sent for approval.`,
  } : {
    title: uploadFirst ? "Confirm payments with the returned Excel sheet" : "Download the Excel sheet for your payments team",
    text: `${approved} approved for payment · ${sent} sent for payment. ${uploadFirst ? "Import completed transfers, including partial payments." : "Downloading does not change any payout status."}`,
  };
  const isPeople = queue === "prepare" || (queue === "overview" && lookup === "people");

  return (
    <IncentivePage
      icon={Wallet}
      title="Incentive payouts"
      description="Manage SA / BSA incentive payments, from request to payment confirmation. Amounts shown are before tax unless stated otherwise."
      actions={
        <Button ref={guideTrigger} variant="outline" aria-expanded={guideOpen} aria-controls={guideOpen ? "payout-guide" : undefined} onClick={() => setGuideOpen((open) => !open)}>
          <CircleHelp /> {guideOpen ? "Hide payout guide" : "How payouts work"}
        </Button>
      }
    >
      {guideOpen && <PayoutGuide can={caps} onClose={() => { setGuideOpen(false); guideTrigger.current?.focus(); }} />}
      <Tabs value={currentTab} onValueChange={(v) => {
        setChosenQueue(v as PayoutTab);
        setRun(undefined);
      }} className="min-w-0 gap-4">
        <TabsList aria-label="Payout workspaces" className="h-auto w-full flex-wrap justify-start gap-1 p-1 sm:w-fit">
          {availableTabs.map((name) => <TabsTrigger key={name} value={name} className="min-h-9 flex-none px-3">{queueTitle[name]}</TabsTrigger>)}
        </TabsList>
        {currentTab === "incentive-config" ? (
          <TabsContent value="incentive-config" className="min-w-0 space-y-4">
            <IncentiveConfigTab configs={aeStore.configs} onSave={aeStore.setConfigs} />
          </TabsContent>
        ) : currentTab === "sa-users" ? (
          <TabsContent value="sa-users" className="min-w-0 space-y-4">
            <SaUsersListTab
              mode="superadmin"
              users={aeStore.users}
              configs={aeStore.configs}
              onUpdateUsers={aeStore.updateUsers}
            />
          </TabsContent>
        ) : (
          <TabsContent value={queue} className="min-w-0 space-y-4">
            {queue !== "overview" && (
              <section aria-labelledby="payout-next-step" className="rounded-xl border border-primary/25 bg-card p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">Next step</p>
                    <h2 id="payout-next-step" className="mt-1 text-lg font-semibold">{next.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{byStatus ? next.text : summary.isError ? "Payout totals could not be loaded." : "Checking payout totals…"}</p>
                    {summary.isError && <Button size="sm" variant="ghost" onClick={() => void summary.refetch()}>Retry totals</Button>}
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {queue !== "payments" ? (
                      <Button onClick={focusList}><ArrowDown />{queue === "prepare" ? "Go to people" : "Go to requests"}</Button>
                    ) : (
                      <>
                        {caps.settle && (
                          <Button ref={uploadTrigger} variant={uploadFirst ? "default" : "outline"} onClick={() => setUploadOpen(true)}>
                            <Upload /> Upload payment sheet
                          </Button>
                        )}
                        {caps.export && (
                          <Button variant={uploadFirst ? "outline" : "default"} loading={download.isPending}
                            disabled={Boolean(byStatus) && !approved && !sent} onClick={() => download.mutate({ scope: "all" })}>
                            <Download /> Download all eligible payouts
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
                {queue === "payments" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    {caps.export && <p className="text-sm text-muted-foreground">“Download all” includes approved and sent-for-payment incentives, regardless of the list filters or selection.</p>}
                    <Button size="sm" variant="ghost" loading={sample.isPending} onClick={() => sample.mutate()}><FileSpreadsheet /> Download example sheet</Button>
                  </div>
                )}
              </section>
            )}
            {queue === "prepare" && prepared.data?.pages.flatMap((batch) => batch.rows).map((entry) => (
              <section key={entry.id} aria-label="Prepared payout period" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <CalendarCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-semibold">Prepared period · {formatPayoutPeriod(entry.periodFrom, entry.periodTo)}</h3>
                    <p className="text-sm text-muted-foreground">{entry.eligibleUsers} people · {entry.eligibleLeads} incentives · {money(entry.eligibleAmount)} before tax when prepared</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setRun(entry); focusList(); }}><ArrowRight /> Open prepared period</Button>
                  <Button size="sm" variant="ghost" loading={dismiss.isPending && dismiss.variables === entry.id} onClick={() => dismiss.mutate(entry.id)}>Dismiss</Button>
                </div>
              </section>
            ))}
            {queue === "prepare" && prepared.isError && (
              <p role="alert" className="text-sm text-destructive">
                Could not load prepared periods.
                {!prepared.hasNextPage && <Button size="sm" variant="ghost" onClick={() => void prepared.refetch()}>Try again</Button>}
              </p>
            )}
            {queue === "prepare" && prepared.hasNextPage && (
              <Button variant="outline" size="sm" loading={prepared.isFetchingNextPage} onClick={() => void prepared.fetchNextPage()}>
                Load older prepared periods
              </Button>
            )}
            {queue === "overview" && (
              <section aria-labelledby="payout-overview" className="space-y-3">
                <div>
                  <h2 id="payout-overview" className="text-lg font-semibold">Where incentives stand</h2>
                  <p className="text-sm text-muted-foreground">Totals across all periods. Choose a status to look up the people behind it.</p>
                </div>
                {summary.isError && <p role="alert" className="text-sm text-destructive">Could not load totals. <Button size="sm" variant="ghost" onClick={() => void summary.refetch()}>Try again</Button></p>}
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
                  {PAYOUT_STATUSES.map((status) => (
                    <button key={status} type="button" className="min-w-0 rounded-xl border bg-card p-3 text-left shadow-sm hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => { setLookup("people"); setLookupStatus(status); focusList(); }}>
                      <span className="block text-sm font-semibold">{statusLabel(status)}</span>
                      <span className="mt-2 block break-words text-base font-semibold tabular-nums">{byStatus ? money(byStatus[status].amount) : "—"}</span>
                      <span className="block text-xs text-muted-foreground">{byStatus ? `${byStatus[status].count} ${byStatus[status].count === 1 ? "incentive" : "incentives"}` : overviewHelp[status]}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            <Card className={cn(cardCls, "gap-0 py-0")}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
                <div>
                  <h2 ref={listTitle} tabIndex={-1} className="w-fit scroll-mt-4 rounded-sm text-base font-semibold focus-visible:ring-2 focus-visible:ring-ring">
                    {isPeople ? (queue === "prepare" ? "People with incentives to request" : "By person") : queue === "review" ? "Requests awaiting approval" : "Payment requests"}
                  </h2>
                  {isPeople && run && <p className="mt-1 text-sm text-muted-foreground">Prepared period: {formatPayoutPeriod(run.periodFrom, run.periodTo)}</p>}
                </div>
                {queue === "review" && <Pill tone={STATUS_TONE.requested}>{statusLabel("requested")}</Pill>}
                {queue === "overview" && (
                  <div aria-label="Overview view" role="group" className="flex flex-wrap items-center gap-2">
                    {(["people", "requests"] as const).map((type) => (
                      <Button key={type} size="sm" variant={lookup === type ? "secondary" : "ghost"} aria-pressed={lookup === type} onClick={() => { setLookup(type); setLookupStatus(""); }}>
                        {type === "people" ? "People" : "Payment requests"}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              {isPeople ? (
                <PayoutPeople key={`${queue}:${run?.id ?? ""}:${lookupStatus}`} prepare={queue === "prepare"}
                  initialStatus={queue === "prepare" ? "to_be_paid" : lookupStatus} run={queue === "prepare" ? run : undefined} refresh={refresh} focusList={focusList} />
              ) : (
                <PayoutRequests key={queue} queue={queue}
                  caps={caps} myId={myId} selfApprove={selfApprove} download={download.mutate} downloading={download.isPending} refresh={refresh} focusList={focusList} />
              )}
            </Card>
          </TabsContent>
        )}
      </Tabs>
      {uploadOpen && caps.settle && <PayoutPaymentDialog onClose={() => setUploadOpen(false)} onConfirmed={refresh} restoreFocus={() => uploadTrigger.current ? uploadTrigger.current.focus() : focusList()} />}
    </IncentivePage>
  );
}
