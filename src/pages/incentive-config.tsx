import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Coins, Plus, Power, Save, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  cardCls,
  EmptyRow,
  Field,
  FilterSelect,
  IncentivePage,
  money,
  Pill,
  SkeletonRows,
  tdCls,
  thCls,
  type Tone,
} from "@/features/incentives/ui";
import { useCapabilityAccess } from "@/authorization/capability-context";
import { CAPABILITY_KEYS } from "@/authorization/capability-contract";
import { buildBulkScope, type BulkKind } from "@/features/incentives/switch-scope";
import { CursorPager, useCursorPager } from "@/features/incentives/cursor-pager";
import { NewIncentivePlanContent } from "@/features/incentives/new-incentive-plan-content";
import { getOnboardingRoles } from "@/services/queries/getOnboardingRoles";
import { getOnboardingSubmodules } from "@/services/queries/getOnboardingSubmodules";
import {
  createIncentivePlan,
  deactivateIncentivePlan,
  deleteIncentivePlan,
  getActiveIncentivePlan,
  getIncentivePlans,
  getIncentiveSchedule,
  getIncentiveSwitches,
  getSwitchChoices,
  setIncentiveSchedule,
  setIncentiveSwitches,
  type IncentivePlan,
  type IncentivePlanHistory,
} from "@/services/incentive-client";
import { getCurrentDate, istDate } from "@/utils/get-current-date";

const tomorrow = () => {
  return istDate(new Date(Date.now() + 24 * 60 * 60 * 1000));
};

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const planRateKey = (roleId: number, categoryId: number) => `${roleId}:${categoryId}`;

export default function IncentiveConfigPage({ embedded = false }: { embedded?: boolean } = {}) {
  const qc = useQueryClient();
  const { contract } = useCapabilityAccess();
  const caps = new Set(contract?.capabilities ?? []);
  const canManage = caps.has(CAPABILITY_KEYS.INCENTIVES_CONFIG_MANAGE);
  const canSchedule = caps.has(CAPABILITY_KEYS.INCENTIVES_SCHEDULE_MANAGE);

  const [switchSearch, setSwitchSearch] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(switchSearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [switchSearch]);
  const searching = search !== switchSearch.trim();
  const planPager = useCursorPager<string>();
  const switchPager = useCursorPager<string>(search);
  const plansQ = useQuery({ queryKey: ["incentive", "plans", "history", planPager.cursor], queryFn: () => getIncentivePlans(planPager.cursor) });
  const activeQ = useQuery({ queryKey: ["incentive", "plans", "active"], queryFn: getActiveIncentivePlan });
  const rolesQ = useQuery({ queryKey: ["incentive", "roles"], queryFn: getOnboardingRoles });
  const catsQ = useQuery({ queryKey: ["incentive", "categories"], queryFn: getOnboardingSubmodules });
  const switchesQ = useQuery({
    queryKey: ["incentive", "switches", "grid", search, switchPager.cursor],
    queryFn: ({ signal }) => getIncentiveSwitches(switchPager.cursor, search || undefined, signal),
    enabled: !searching,
  });
  const choicesQ = useQuery({ queryKey: ["incentive", "switches", "choices"], queryFn: getSwitchChoices });
  const scheduleQ = useQuery({ queryKey: ["incentive", "schedule"], queryFn: getIncentiveSchedule });

  const plans = plansQ.data?.rows ?? [];
  const active = activeQ.data;
  const roles = rolesQ.data ?? [];
  const cats = catsQ.data ?? [];

  const CONFIG_KEYS = ["plans", "switches", "schedule"];
  const refresh = () =>
    qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === "incentive" && CONFIG_KEYS.includes(String(q.queryKey[1])) });
  const onError = (e: unknown) => toast.error(errorMessage(e));

  // ---- new plan form, pre-filled from the active plan
  const newPlanButton = useRef<HTMLButtonElement>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [effectiveFrom, setEffectiveFrom] = useState(tomorrow());
  const [note, setNote] = useState("");
  const [sourceVersion, setSourceVersion] = useState<string>();
  const [cells, setCells] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: () => {
      const rates = Object.entries(cells)
        .filter(([, v]) => v.trim() !== "")
        .map(([k, v]) => {
          const [role_id, submodule_id] = k.split(":").map(Number);
          return { role_id, submodule_id, amount: Number(v) };
        });
      const invalidRate = rates.find((r) => !Number.isFinite(r.amount) || r.amount < 0);
      if (invalidRate) {
        const role = roles.find((r) => r.id === invalidRate.role_id);
        const category = cats.find((c) => c.id === invalidRate.submodule_id);
        throw new Error(role && category
          ? `${role.name} · ${category.name}: Enter an amount of ₹0 or more.`
          : "Amounts must be ₹0 or more.");
      }
      // The first plan may start today or earlier; every later one must be a future date (the server enforces it).
      return createIncentivePlan({ effective_from: effectiveFrom, note: note || undefined, rates });
    },
    onSuccess: (r) => {
      toast.success(`Plan ${r.versionCode} created`);
      setFormOpen(false);
      refresh();
    },
  });

  const openForm = () => {
    const seed: Record<string, string> = {};
    for (const r of active?.rates ?? []) seed[planRateKey(r.roleId, r.submoduleId)] = String(r.amount);
    create.reset();
    setCells(seed);
    setEffectiveFrom(tomorrow());
    setNote("");
    setSourceVersion(active?.versionCode);
    setFormOpen(true);
  };

  const catalogStatus = rolesQ.isPending || catsQ.isPending ? "loading"
    : (rolesQ.isError && !rolesQ.data) || (catsQ.isError && !catsQ.data) ? "error"
      : "ready";

  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const deactivate = useMutation({
    mutationFn: (id: number) => deactivateIncentivePlan(id),
    onSuccess: () => {
      toast.success("Plan deactivated");
      setConfirmDeactivate(false);
      refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteIncentivePlan(id),
    onSuccess: () => {
      toast.success("Plan deleted");
      refresh();
    },
    onError,
  });

  const toggleSwitch = useMutation({
    mutationFn: (v: { branchId: number; submoduleId: number; enabled: boolean }) =>
      setIncentiveSwitches({
        enabled: v.enabled,
        scope: { branch_ids: [v.branchId], submodule_ids: [v.submoduleId] },
      }),
    onSuccess: refresh,
    onError,
  });

  const toggleBranch = useMutation({
    mutationFn: (v: { branchId: number; enabled: boolean }) =>
      setIncentiveSwitches({ enabled: v.enabled, scope: { branch_ids: [v.branchId] } }),
    onSuccess: refresh,
    onError,
  });

  const [bulkKind, setBulkKind] = useState<BulkKind>("zone");
  const [bulkId, setBulkId] = useState("");
  const [bulkCat, setBulkCat] = useState("");
  const bulkChoices = choicesQ.data?.filter((row) => row.kind === bulkKind) ?? [];
  const bulk = useMutation({
    mutationFn: (enabled: boolean) =>
      setIncentiveSwitches({ enabled, scope: buildBulkScope(bulkKind, Number(bulkId), bulkCat ? Number(bulkCat) : undefined) }),
    onSuccess: (r) => {
      toast.success(`${r.changed} branch and category setting(s) changed`);
      refresh();
    },
    onError,
  });

  const schedule = scheduleQ.data;
  // null = untouched (show the saved day); "" is allowed so the box can be cleared while typing.
  const [dayOfMonth, setDayOfMonth] = useState<string | null>(null);
  const dayShown = dayOfMonth ?? String(schedule?.dayOfMonth ?? 1);
  const dayValid = Number.isInteger(Number(dayShown)) && Number(dayShown) >= 1 && Number(dayShown) <= 28 && dayShown !== "";
  const saveSchedule = useMutation({
    mutationFn: (enabled: boolean) =>
      setIncentiveSchedule({ enabled, day_of_month: Number(dayShown) }),
    onSuccess: () => {
      toast.success("Schedule saved");
      refresh();
    },
    onError,
  });

  const rateOf = (plan: IncentivePlan, roleId: number, submoduleId: number) =>
    plan.rates.find((r) => r.roleId === roleId && r.submoduleId === submoduleId)?.amount;

  const today = getCurrentDate();
  // Branch x category grid: one row per branch, one column per category.
  const matrix = useMemo(() => {
    const all = searching ? [] : switchesQ.data?.rows ?? [];
    const catList = new Map((choicesQ.data ?? []).filter((r) => r.kind === "category").map((r) => [r.id, r.name]));
    const byBranch = new Map<number, { id: number; name: string; cells: Map<number, (typeof all)[number]> }>();
    for (const r of all) {
      catList.set(r.submoduleId, r.submoduleName);
      const b = byBranch.get(r.branchId) ?? { id: r.branchId, name: r.branchName, cells: new Map() };
      b.cells.set(r.submoduleId, r);
      byBranch.set(r.branchId, b);
    }
    return {
      cats: [...catList].sort((x, y) => x[1].localeCompare(y[1]) || x[0] - y[0]),
      branches: [...byBranch.values()],
    };
  }, [switchesQ.data, searching, choicesQ.data]);
  const planStatus = (p: IncentivePlanHistory): { label: string; tone: Tone; scheduled: boolean } => {
    if (p.id === active?.id) return { label: "Active", tone: "emerald", scheduled: false };
    if (p.deactivatedAt) return { label: "Deactivated", tone: "red", scheduled: false };
    if (p.effectiveFrom > today) return { label: "Scheduled", tone: "blue", scheduled: true };
    return { label: "Inactive", tone: "slate", scheduled: false };
  };

  return (
    <IncentivePage
      icon={Coins}
      title="Incentive configuration"
      description="Rates apply to leads that qualify on or after the plan start date. A rate change is always a new plan."
      embedded={embedded}
      actions={canManage && (
        <Button ref={newPlanButton} disabled={activeQ.isPending || activeQ.isError} onClick={openForm}>
          <Plus /> New plan
        </Button>
      )}
    >
      <Card className={cardCls}>
        <CardHeader className="border-b bg-muted/20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
                Active plan
                {active && <Pill tone="emerald">{active.versionCode}</Pill>}
              </CardTitle>
              <CardDescription className="mt-1">
                {active
                  ? `In effect since ${active.effectiveFrom}. Amount per role and category, locked once a lead qualifies.`
                  : activeQ.isPending ? "Loading active plan…" : activeQ.isError ? "Could not load the active plan."
                    : "No active plan. Leads qualifying now earn ₹0 until a plan starts."}
              </CardDescription>
            </div>
            {canManage && active && (
              <Button variant="destructiveOutline" size="sm" onClick={() => setConfirmDeactivate(true)}>
                <Power /> Deactivate plan
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {activeQ.isLoading ? (
            <div className="p-5"><Skeleton className="h-24 w-full" /></div>
          ) : active ? (
            <RatesTable plan={active} roles={roles} cats={cats} rateOf={rateOf} only={active.rates.map((r) => r.roleId)} />
          ) : activeQ.isError ? (
            <Button className="m-3" size="sm" variant="outline" onClick={() => void activeQ.refetch()}>Try again</Button>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">
              {canManage ? "Create a plan to start paying incentives." : "Ask an administrator to create a plan."}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className={cardCls}>
        <CardHeader className="border-b bg-muted/20">
          <CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="size-4" /> Payout schedule</CardTitle>
          <CardDescription>Monthly. A scheduled run only prepares eligible incentives; it never creates payment requests.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4 p-5">
          <Field label="Day of month (1 to 28)" className="w-40">
            <Input
              type="number"
              min={1}
              max={28}
              disabled={!canSchedule}
              value={dayShown}
              onChange={(e) => setDayOfMonth(e.target.value)}
            />
          </Field>
          <label className="flex h-9 items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={schedule?.enabled ?? false}
              disabled={!canSchedule || saveSchedule.isPending}
              onCheckedChange={(v) => dayValid && saveSchedule.mutate(v === true)}
            />
            Schedule enabled
          </label>
          {canSchedule && (
            <Button variant="outline" disabled={!dayValid} loading={saveSchedule.isPending} onClick={() => saveSchedule.mutate(schedule?.enabled ?? false)}>
              <Save /> Save day
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className={cardCls}>
        <CardHeader className="border-b bg-muted/20">
          <CardTitle className="text-base">Branch switches</CardTitle>
          <CardDescription>Turn incentives off for a category at a branch. Affects future qualifications only.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          {canManage && (
            <div className="grid min-w-0 grid-cols-1 items-end gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]">
              <Field label="Apply to">
                <FilterSelect
                  value={bulkKind}
                  onChange={(v) => { setBulkKind(v as BulkKind); setBulkId(""); }}
                  options={[
                    { value: "zone", label: "Zone" },
                    { value: "dealership", label: "Dealership" },
                    { value: "module", label: "Module" },
                    { value: "branch", label: "Branch" },
                  ]}
                />
              </Field>
              <Field label="Which">
                <FilterSelect
                  value={bulkId}
                  onChange={setBulkId}
                  placeholder="Select"
                  options={bulkChoices.map((c) => ({ value: String(c.id), label: c.name }))}
                />
              </Field>
              <Field label="Category">
                <FilterSelect
                  value={bulkCat}
                  onChange={setBulkCat}
                  allLabel="All categories"
                  options={cats.map((c) => ({ value: String(c.id), label: c.name }))}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button disabled={!bulkId} loading={bulk.isPending} onClick={() => bulk.mutate(true)}>Turn on</Button>
                <Button variant="outline" disabled={!bulkId || bulk.isPending} onClick={() => bulk.mutate(false)}>Turn off</Button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input className="pl-9" placeholder="Search branch" aria-label="Search branches" maxLength={100} value={switchSearch} onChange={(e) => {
                switchPager.reset();
                setSwitchSearch(e.target.value);
              }} />
            </div>
            <p className="text-xs text-muted-foreground">Checked = incentives on.</p>
          </div>
          {choicesQ.isError && (
            <div role="alert" className="flex items-center gap-2 text-sm text-destructive">
              Could not load all switch options. <Button size="sm" variant="ghost" onClick={() => void choicesQ.refetch()}>Try again</Button>
            </div>
          )}
          <div className="max-h-[32rem] overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${thCls} sticky left-0 z-20 min-w-48`}>Branch</TableHead>
                  {canManage && <TableHead className={`${thCls} w-20 text-center`}>All</TableHead>}
                  {matrix.cats.map(([id, name]) => (
                    <TableHead key={id} className={`${thCls} text-center`}>{name}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {switchesQ.isLoading || searching ? (
                  <SkeletonRows cols={matrix.cats.length + 1 + Number(canManage)} />
                ) : switchesQ.isError && !switchesQ.data ? (
                  <TableRow><TableCell colSpan={matrix.cats.length + 1 + Number(canManage)} className="text-center">
                    <span role="alert">Could not load the branches.</span>{" "}
                    <Button size="sm" variant="ghost" onClick={() => void switchesQ.refetch()}>Try again</Button>
                  </TableCell></TableRow>
                ) : matrix.branches.length === 0 ? (
                  <EmptyRow cols={matrix.cats.length + 1 + Number(canManage)} text={switchPager.page > 1
                    ? "No branches on this page." : search ? "No branch matches your search." : "No branches yet."} />
                ) : (
                  matrix.branches.map((b) => {
                    const cells = [...b.cells.values()];
                    const on = cells.filter((c) => c.incentiveEnabled).length;
                    const all: boolean | "indeterminate" = on === 0 ? false : on === cells.length ? true : "indeterminate";
                    return (
                      <TableRow key={b.id}>
                        <TableCell className={`${tdCls} sticky left-0 z-[1] bg-background font-medium`}>
                          {b.name}
                          <span className="ml-2 text-xs font-normal text-muted-foreground">{on}/{cells.length} on</span>
                        </TableCell>
                        {canManage && (
                          <TableCell className={`${tdCls} text-center`}>
                            <Checkbox
                              aria-label={`Turn all categories ${all === true ? "off" : "on"} for ${b.name}`}
                              checked={all}
                              className="data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary/50 data-[state=indeterminate]:text-primary-foreground"
                              disabled={toggleBranch.isPending || toggleSwitch.isPending}
                              onCheckedChange={() => toggleBranch.mutate({ branchId: b.id, enabled: all !== true })}
                            />
                          </TableCell>
                        )}
                        {matrix.cats.map(([id, name]) => {
                          const cell = b.cells.get(id);
                          return (
                            <TableCell key={id} className={`${tdCls} text-center`}>
                              {cell ? (
                                <Checkbox
                                  aria-label={`${b.name}, ${name}: incentives ${cell.incentiveEnabled ? "on" : "off"}`}
                                  checked={cell.incentiveEnabled}
                                  disabled={!canManage || toggleSwitch.isPending || toggleBranch.isPending}
                                  onCheckedChange={(v) => toggleSwitch.mutate({ branchId: b.id, submoduleId: id, enabled: v === true })}
                                />
                              ) : (
                                <span className="text-muted-foreground/50" title="Branch does not offer this category">–</span>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          <CursorPager label="Branch pages" page={switchPager.page} hasNext={!searching && switchesQ.data?.cursor != null}
            busy={switchesQ.isLoading || searching} previous={switchPager.previous}
            next={() => { const cursor = switchesQ.data?.cursor; if (cursor) switchPager.next(cursor); }} />
        </CardContent>
      </Card>

      <Card className={cardCls}>
        <CardHeader className="border-b bg-muted/20">
          <CardTitle className="text-base">All plans</CardTitle>
          <CardDescription>Only scheduled plans can be deleted.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={thCls}>Version</TableHead>
                <TableHead className={thCls}>Effective from</TableHead>
                <TableHead className={thCls}>Status</TableHead>
                <TableHead className={thCls} />
              </TableRow>
            </TableHeader>
            <TableBody>
              {plansQ.isLoading ? (
                <SkeletonRows cols={4} rows={2} />
              ) : plansQ.isError && !plansQ.data ? (
                <TableRow><TableCell colSpan={4} className="text-center">
                  <span role="alert">Could not load plan history.</span>{" "}
                  <Button size="sm" variant="ghost" onClick={() => void plansQ.refetch()}>Try again</Button>
                </TableCell></TableRow>
              ) : plans.length === 0 ? (
                <EmptyRow cols={4} text={planPager.page === 1 ? "No plans yet." : "No plans on this page."} />
              ) : (
                plans.map((p) => {
                  const st = planStatus(p);
                  return (
                    <TableRow key={p.id}>
                      <TableCell className={`${tdCls} font-medium`}>{p.versionCode}</TableCell>
                      <TableCell className={tdCls}>{p.effectiveFrom}</TableCell>
                      <TableCell className={tdCls}><Pill tone={st.tone}>{st.label}</Pill></TableCell>
                      <TableCell className={`${tdCls} text-right`}>
                        {canManage && st.scheduled && (
                          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" disabled={remove.isPending} onClick={() => remove.mutate(p.id)}>
                            <Trash2 /> Delete
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          <CursorPager label="Plan history pages" page={planPager.page} hasNext={plansQ.data?.cursor != null}
            busy={plansQ.isLoading} previous={planPager.previous}
            next={() => { const cursor = plansQ.data?.cursor; if (cursor) planPager.next(cursor); }} />
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={(open) => { if (!create.isPending) setFormOpen(open); }}>
        <NewIncentivePlanContent
          roles={roles}
          categories={cats}
          catalogStatus={catalogStatus}
          onRetryCatalog={() => {
            if (rolesQ.isError) void rolesQ.refetch();
            if (catsQ.isError) void catsQ.refetch();
          }}
          sourceVersion={sourceVersion}
          effectiveFrom={effectiveFrom}
          minDate={plans.length ? tomorrow() : undefined}
          onEffectiveFromChange={setEffectiveFrom}
          note={note}
          onNoteChange={setNote}
          getAmount={(roleId, categoryId) => cells[planRateKey(roleId, categoryId)] ?? ""}
          onRateChange={(roleId, categoryId, value) =>
            setCells((prev) => ({ ...prev, [planRateKey(roleId, categoryId)]: value }))}
          saving={create.isPending}
          error={create.error ? errorMessage(create.error) : undefined}
          onCancel={() => setFormOpen(false)}
          onCreate={() => create.mutate()}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            newPlanButton.current?.focus();
          }}
        />
      </Dialog>

      <Dialog open={confirmDeactivate} onOpenChange={setConfirmDeactivate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate {active?.versionCode}?</DialogTitle>
            <DialogDescription>
              Takes effect at once and cannot be undone. Leads qualifying afterwards earn ₹0 until a new plan starts; an older plan does not take over. Incentives already earned are untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeactivate(false)}>Cancel</Button>
            <Button variant="destructive" loading={deactivate.isPending} disabled={!active} onClick={() => active && deactivate.mutate(active.id)}>
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </IncentivePage>
  );
}

function RatesTable({
  plan,
  roles,
  cats,
  rateOf,
  only,
}: {
  plan: IncentivePlan;
  roles: { id: number; name: string }[];
  cats: { id: number; name: string }[];
  rateOf: (p: IncentivePlan, roleId: number, submoduleId: number) => number | undefined;
  only: number[];
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={thCls}>Role</TableHead>
          {cats.map((c) => (
            <TableHead key={c.id} className={`${thCls} text-right`}>{c.name}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {roles
          .filter((r) => only.includes(r.id))
          .map((r) => (
            <TableRow key={r.id}>
              <TableCell className={`${tdCls} font-medium`}>{r.name}</TableCell>
              {cats.map((c) => {
                const amount = rateOf(plan, r.id, c.id) ?? 0;
                return (
                  <TableCell key={c.id} className={`${tdCls} text-right tabular-nums ${amount === 0 ? "text-muted-foreground" : "font-medium"}`}>
                    {money(amount)}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
      </TableBody>
    </Table>
  );
}
