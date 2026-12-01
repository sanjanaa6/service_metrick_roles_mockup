import { Fragment, useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronDown, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { getIncentiveUsers, type IncentiveFilter, type PreparedRun } from "@/services/incentive-client";
import { PayoutItems } from "./payout-details";
import { PayoutReviewDialog, type ReviewSelection } from "./payout-review-dialog";
import { isRequestable, PAYOUT_STATUSES, payoutMonth, statusLabel, submitStatus } from "./status";
import { EmptyRow, Field, FilterSelect, money, Pill, SkeletonRows, STATUS_TONE, tdCls, thCls } from "./ui";

type Period = "any" | "this" | "last" | "custom";
const maxPeople = 500; // Submit API limit.
const maxItems = 5000;

export function PayoutPeople({ prepare, initialStatus = "", run, refresh, focusList }: {
  prepare: boolean;
  initialStatus?: string;
  run?: PreparedRun;
  refresh: () => void;
  focusList: () => void;
}) {
  const [status, setStatus] = useState(run ? "to_be_paid" : initialStatus);
  const [period, setPeriod] = useState<Period>(run ? "custom" : "any");
  const [from, setFrom] = useState(run?.periodFrom ?? "");
  const [to, setTo] = useState(run?.periodTo ?? "");
  const [dateType, setDateType] = useState<"lead" | "qualified">(run ? "qualified" : "lead");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const [people, setPeople] = useState(new Map<number, string>());
  const [items, setItems] = useState(new Map<number, number>());
  const [allOutstanding, setAllOutstanding] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [review, setReview] = useState<ReviewSelection | null>(null);
  const [selectingAll, setSelectingAll] = useState(false);
  const generation = useRef(0);
  const reviewButton = useRef<HTMLButtonElement>(null);
  function clearSelection() {
    generation.current++;
    setSelectingAll(false);
    setPeople(new Map());
    setItems(new Map());
    setAllOutstanding(false);
  }
  function changeFilter(update: () => void) {
    clearSelection();
    setExpanded(null);
    update();
  }
  const validRange = Boolean(from && to && from <= to);
  const invalidRange = period !== "any" && !validRange;
  const waitingForSearch = search !== searchInput.trim();
  const filter: IncentiveFilter = {
    ...(period !== "any" && validRange ? { from, to, date_type: dateType } : {}),
    ...(status ? { status } : prepare ? { status: "to_be_paid,rejected" } : {}),
    ...(search ? { search } : {}),
  };
  const usersQ = useInfiniteQuery({
    queryKey: ["incentive", "users", filter],
    queryFn: ({ pageParam }) => getIncentiveUsers({ ...filter, after_user_id: pageParam }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.nextAfterUserId ?? undefined,
    enabled: !invalidRange && !waitingForSearch,
  });
  const rows = invalidRange || waitingForSearch ? [] : (usersQ.data?.pages.flatMap((page) => page.users) ?? []);
  const visible = rows.filter((row) => row.status === "mixed" || isRequestable(row.status));
  const allVisiblePicked = visible.length > 0 && visible.every((row) => people.has(row.userId));
  const canReview = items.size > 0 || (people.size > 0 && (validRange || allOutstanding));
  const source = submitStatus(status);
  const cols = prepare ? 4 : 3;

  function setPerson(id: number, name: string, on: boolean) {
    setPeople((prev) => {
      const next = new Map(prev);
      if (on) next.set(id, name);
      else next.delete(id);
      return next;
    });
    if (!on && people.size === 1) setAllOutstanding(false);
  }

  async function selectMatching() {
    const token = ++generation.current;
    setSelectingAll(true);
    try {
      const matching = new Map<number, string>();
      let after: number | undefined;
      do {
        const page = await getIncentiveUsers({ ...filter, after_user_id: after });
        if (token !== generation.current) return;
        for (const row of page.users) matching.set(row.userId, row.name);
        after = page.nextAfterUserId ?? undefined;
        if (matching.size >= maxPeople && (matching.size > maxPeople || after !== undefined)) {
          toast.error("More than 500 people match. Narrow the filters or select people individually.");
          return;
        }
      } while (after !== undefined);
      setPeople(matching);
    } catch {
      if (token === generation.current) toast.error("Could not select everyone. Try again or select people individually.");
    } finally {
      if (token === generation.current) setSelectingAll(false);
    }
  }

  function openReview() {
    if (!canReview || selectingAll || invalidRange || waitingForSearch) return;
    const itemUsers = new Set(items.values());
    const names = items.size ? new Map(rows.filter((row) => itemUsers.has(row.userId)).map((row) => [row.userId, row.name])) : people;
    const userIds = items.size ? [...itemUsers] : [...people.keys()];
    if (userIds.length > maxPeople || items.size > maxItems) {
      toast.error("Review up to 500 people or 5,000 incentives at a time. Clear some selections and try again.");
      return;
    }
    setReview({
      names,
      input: {
        user_ids: userIds,
        date_type: dateType,
        status: source,
        ...(validRange ? { from, to } : {}),
        ...(items.size ? { ledger_ids: [...items.keys()] } : {}),
        ...(allOutstanding && !items.size ? { all_outstanding: true } : {}),
        ...(!items.size && run && source === "to_be_paid" && dateType === "qualified" &&
          from === run.periodFrom && to === run.periodTo ? { run_id: run.id } : {}),
      },
    });
  }

  const statuses = prepare ? (["to_be_paid", "rejected"] as const) : PAYOUT_STATUSES;
  return (
    <>
      <div className="space-y-3 border-b px-4 py-4 sm:px-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Find a person">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input className="pl-9" placeholder="Name or employee ID" maxLength={100} value={searchInput} onChange={(e) => changeFilter(() => setSearchInput(e.target.value))} />
            </div>
          </Field>
          <Field label="Period">
            <FilterSelect ariaLabel="Period" value={period} onChange={(v) => changeFilter(() => {
              setPeriod(v as Period);
              if (v === "this" || v === "last") {
                const range = payoutMonth(v);
                setFrom(range.from);
                setTo(range.to);
              } else if (v === "any") {
                setFrom("");
                setTo("");
              }
            })} options={[{ value: "any", label: "Any date" }, { value: "this", label: "This month" }, { value: "last", label: "Last month" }, { value: "custom", label: "Custom dates" }]} />
          </Field>
          <Field label="Status">
            <FilterSelect ariaLabel="Incentive status" value={status} onChange={(v) => changeFilter(() => setStatus(v))} allLabel={prepare ? "Ready to request and rejected" : "All statuses"} options={statuses.map((s) => ({ value: s, label: statusLabel(s) }))} />
          </Field>
        </div>
        {period !== "any" && (
          <div className="grid gap-3 sm:grid-cols-3">
            {period === "custom" && (
              <>
                <Field label="From"><Input type="date" value={from} max={to || undefined} onChange={(e) => changeFilter(() => setFrom(e.target.value))} /></Field>
                <Field label="To"><Input type="date" value={to} min={from || undefined} onChange={(e) => changeFilter(() => setTo(e.target.value))} /></Field>
              </>
            )}
            <Field label="Dates refer to">
              <FilterSelect ariaLabel="Dates refer to" value={dateType} onChange={(v) => changeFilter(() => setDateType(v as typeof dateType))} options={[{ value: "lead", label: "Date lead was created" }, { value: "qualified", label: "Date lead qualified" }]} />
            </Field>
          </div>
        )}
        {invalidRange && <p role="status" className="text-sm text-muted-foreground">Choose both dates, with the start on or before the end.</p>}
      </div>
      {prepare && (
        <div className={cn("space-y-3 border-b px-4 py-3 sm:px-5", (people.size > 0 || items.size > 0) && "bg-primary/5")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" aria-live="polite">
              {people.size ? `${people.size} ${people.size === 1 ? "person" : "people"} selected`
                : items.size ? `${items.size} ${items.size === 1 ? "incentive" : "incentives"} selected`
                  : status === "rejected" ? "Open a person’s details to read the rejection reason before requesting again."
                    : "Select people, or open their details to pick individual incentives."}
            </p>
            {(people.size > 0 || items.size > 0) && (
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="ghost" onClick={clearSelection}>Clear selection</Button>
                <Button ref={reviewButton} size="sm" disabled={!canReview || selectingAll || waitingForSearch || invalidRange} onClick={openReview}>Review payout requests</Button>
              </div>
            )}
          </div>
          {people.size > 0 && period === "any" && (
            <label className="flex flex-wrap items-center gap-2 text-sm">
              <Checkbox checked={allOutstanding} onCheckedChange={(v) => setAllOutstanding(v === true)} />
              <span>Include all outstanding incentives for these people, across dates.</span>
              <span className="text-muted-foreground">Or choose a period above.</span>
            </label>
          )}
          {allVisiblePicked && usersQ.hasNextPage && (
            <Button size="sm" variant="outline" loading={selectingAll} onClick={() => void selectMatching()}>Select everyone who matches</Button>
          )}
        </div>
      )}
      <Table>
        <TableHeader><TableRow>
          {prepare && (
            <TableHead className={`${thCls} w-10`}>
              <Checkbox aria-label="Select eligible people shown" disabled={!visible.length || items.size > 0 || selectingAll}
                checked={allVisiblePicked ? true : people.size ? "indeterminate" : false}
                onCheckedChange={(v) => {
                  setPeople(v === true ? new Map(visible.map((row) => [row.userId, row.name])) : new Map());
                  if (v !== true) setAllOutstanding(false);
                }} />
            </TableHead>
          )}
          <TableHead className={thCls}>Person</TableHead>
          <TableHead className={`${thCls} text-right`}>Incentives shown (before tax)</TableHead>
          <TableHead className={thCls}>Status</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {invalidRange ? <EmptyRow cols={cols} text="Select a valid period to see incentives." />
            : waitingForSearch || usersQ.isLoading ? <SkeletonRows cols={cols} />
              : usersQ.isError && !rows.length ? (
                <TableRow><TableCell colSpan={cols} className="space-y-2 p-5 text-center">
                  <p role="alert" className="text-destructive">Could not load people.</p>
                  <Button size="sm" variant="outline" onClick={() => void usersQ.refetch()}>Try again</Button>
                </TableCell></TableRow>
              ) : !rows.length ? <EmptyRow cols={cols} text="No incentives match these filters." />
                : rows.map((row) => {
                  const open = expanded === row.userId;
                  return (
                    <Fragment key={row.userId}>
                      <TableRow data-state={people.has(row.userId) ? "selected" : undefined}>
                        {prepare && <TableCell className={tdCls}>
                          <Checkbox aria-label={`Select ${row.name}`} disabled={items.size > 0 || selectingAll}
                            checked={people.has(row.userId)} onCheckedChange={(v) => setPerson(row.userId, row.name, v === true)} />
                        </TableCell>}
                        <TableCell className={`${tdCls} min-w-36 whitespace-normal`}>
                          <Button className="h-auto max-w-full justify-start whitespace-normal px-1 text-left font-semibold" size="sm" variant="ghost"
                            aria-expanded={open} aria-controls={open ? `payout-person-${row.userId}` : undefined}
                            onClick={() => setExpanded(open ? null : row.userId)}>
                            <ChevronDown className={cn(open && "rotate-180")} aria-hidden="true" /> {row.name}
                          </Button>
                          <p className="pl-1 text-xs text-muted-foreground">{[row.empId, ...row.branches.map((branch) => branch.name)].filter(Boolean).join(" · ")}</p>
                        </TableCell>
                        <TableCell className={`${tdCls} text-right font-medium tabular-nums`}>{money(row.total)}</TableCell>
                        <TableCell className={tdCls}><Pill tone={STATUS_TONE[row.status]}>{statusLabel(row.status)}</Pill></TableCell>
                      </TableRow>
                      {open && (
                        <TableRow className="bg-muted/20 hover:bg-muted/20">
                          <TableCell colSpan={cols} className="px-4 py-3">
                            <div id={`payout-person-${row.userId}`} className="w-0 min-w-full whitespace-normal">
                              <PayoutItems userId={row.userId} filter={filter} selection={prepare ? {
                                ids: items,
                                disabled: people.size > 0 || selectingAll,
                                toggle: (ids, on) => setItems((prev) => {
                                  const next = new Map(prev);
                                  for (const id of ids) if (on) next.set(id, row.userId); else next.delete(id);
                                  return next;
                                }),
                              } : undefined} />
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
        </TableBody>
      </Table>
      {!invalidRange && !waitingForSearch && (usersQ.hasNextPage || usersQ.isFetchNextPageError) && (
        <div className="border-t p-3 text-center">
          {usersQ.isFetchNextPageError && <p role="alert" className="text-sm text-destructive">Could not load more people.</p>}
          <Button size="sm" variant="outline" loading={usersQ.isFetchingNextPage} onClick={() => void usersQ.fetchNextPage()}>Show more people</Button>
        </div>
      )}
      {review && (
        <PayoutReviewDialog selection={review} onClose={() => setReview(null)} onSent={() => { setReview(null); clearSelection(); refresh(); }}
          restoreFocus={() => reviewButton.current ? reviewButton.current.focus() : focusList()} />
      )}
    </>
  );
}
