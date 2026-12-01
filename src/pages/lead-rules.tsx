import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cardCls, EmptyRow, Field, FilterSelect, IncentivePage, Pill, SkeletonRows, tdCls, thCls } from "@/features/incentives/ui";
import { editState, groupRules, needsConfirm } from "@/features/lead-rules/logic";
import { describeChange, describeTransition, describeValue, formatWhen, parseValue, unitHint } from "@/features/lead-rules/value";
import { getLeadRuleHistory, getLeadRules, setLeadRule, type SetLeadRuleInput } from "@/services/lead-rules-client";

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

type Pending = { input: Omit<SetLeadRuleInput, "rule_key">; done: string };

/** Platform admins only, and only ever for their own organization. */
export default function LeadRulesPage({ embedded = false }: { embedded?: boolean } = {}) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["lead-config", "rules"], queryFn: getLeadRules });
  const [ruleKey, setRuleKey] = useState("duplicate_window_days");
  const history = useQuery({ queryKey: ["lead-config", "history", ruleKey], queryFn: () => getLeadRuleHistory(ruleKey) });
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [modPick, setModPick] = useState("");
  const [modValue, setModValue] = useState("");
  const [ovSub, setOvSub] = useState("");
  const [ovBranch, setOvBranch] = useState("");
  const [ovValue, setOvValue] = useState("");
  const [confirm, setConfirm] = useState<Pending | null>(null);

  const save = useMutation({
    mutationFn: (p: Pending) => setLeadRule({ ...p.input, rule_key: ruleKey }),
    onSuccess: (_r, p) => {
      toast.success(p.done);
      setConfirm(null);
      qc.invalidateQueries({ queryKey: ["lead-config"] }); // rules and their history
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const meta = q.data?.rules.find((r) => r.key === ruleKey);
  const unit = meta?.unit ?? "days";
  const options = meta?.options?.map(({ value, label }) => ({ value: String(value), label }));
  const hint = meta ? unitHint(unit, meta.min, meta.max) : unit;
  const valueLabel = options ? meta?.label ?? "Value" : `Value (${hint})`;
  const parse = (v: string) => (meta ? parseValue(v, meta.min, meta.max, meta.options) : null);
  const rangeHint = meta ? `Enter a whole number from ${meta.min} to ${meta.max}.` : "";
  const showValue = (v: number) => describeValue(v, unit, meta?.options);
  const showChange = (v: number | null, fallback = 0) => describeChange(v, unit, fallback, meta?.options);

  // categories the chosen rule applies to, with their data for it
  const rows = useMemo(
    () =>
      (q.data?.submodules ?? []).flatMap((s) => {
        const rule = s.rules.find((x) => x.key === ruleKey);
        return rule ? [{ sub: s, rule }] : [];
      }),
    [q.data, ruleKey],
  );
  const overrides = rows.flatMap(({ sub, rule }) => rule.overrides.map((o) => ({ ...o, sub, rule })));
  const modules = [
    ...new Map(
      rows.filter((r) => r.sub.moduleId !== null).map((r) => [r.sub.moduleId as number, r.sub.moduleName ?? `Module ${r.sub.moduleId}`]),
    ).entries(),
  ];

  // rule navigation: grouped, each with how many values differ from the default
  const groups = useMemo(() => groupRules(q.data?.rules ?? [], q.data?.submodules ?? []), [q.data]);

  const resetForm = () => {
    setDrafts({});
    setModPick("");
    setModValue("");
    setOvSub("");
    setOvBranch("");
    setOvValue("");
  };

  /** Money-affecting changes ask first; everything else saves straight away. */
  const submit = (p: Pending) => (needsConfirm(ruleKey) ? setConfirm(p) : save.mutate(p));
  const label = meta?.label ?? "Rule";

  return (
    <IncentivePage
      icon={SlidersHorizontal}
      title="Lead rules"
      description={`The windows and limits that decide when a lead is a duplicate, hot or live. Changes apply to ${q.data?.organizationName ?? "your organization"} only. A lead keeps the rules it was created with, so changing a rule never alters leads that already exist.`}
      embedded={embedded}
    >
      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
        <Card className={`${cardCls} self-start`}>
          <CardHeader className="border-b bg-muted/20 pb-3">
            <CardTitle className="text-base">Rules</CardTitle>
          </CardHeader>
          <CardContent className="p-2">
            <nav aria-label="Lead rules" className="space-y-3">
              {q.isLoading && <div className="h-40 animate-pulse rounded bg-muted" />}
              {groups.map(([group, items]) => (
                <div key={group}>
                  <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group}</p>
                  {items.map((it) => (
                    <button
                      key={it.key}
                      type="button"
                      aria-current={it.key === ruleKey ? "true" : undefined}
                      onClick={() => {
                        setRuleKey(it.key);
                        resetForm();
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        it.key === ruleKey ? "bg-indigo-50 font-medium text-indigo-900" : ""
                      }`}
                    >
                      <span className="min-w-0 break-words">{it.label}</span>
                      {it.custom > 0 && <Pill tone="indigo">{it.custom} custom</Pill>}
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-6">
          <Card className={cardCls}>
            <CardContent className="space-y-3 p-5">
              <h2 className="text-lg font-semibold">{label}</h2>
              {meta && <p className="text-sm text-muted-foreground">{meta.help}</p>}
              {needsConfirm(ruleKey) && (
                <p role="note" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {ruleKey === "ew_manual_duplicate_policy"
                    ? "This setting can block new manual warranty leads or flag them as duplicates. Flagged leads earn no incentive."
                    : "A longer window blocks more new leads. A lead flagged as a duplicate earns no incentive, so this changes what gets paid."}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Each lead stores the rules in force when it was created. The nightly job and the Live and Backdated filters use those stored values, so existing leads are not re-qualified or reclassified.
              </p>
              {unit === "days" && (
                <p className="text-xs text-muted-foreground">Days count from the start of today in IST. 0 means today only.</p>
              )}
            </CardContent>
          </Card>

          <Card className={cardCls}>
            <CardHeader className="border-b bg-muted/20 pb-4">
              <CardTitle className="text-base">Defaults for {q.data?.organizationName ?? "your organization"}</CardTitle>
              <CardDescription>Used by every branch that has no override. Branches added later use these too.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className={thCls}>Category</TableHead>
                    <TableHead className={thCls}>Built-in</TableHead>
                    <TableHead className={thCls}>Your setting</TableHead>
                    <TableHead className={thCls}>Change to</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {q.isLoading && <SkeletonRows cols={4} />}
                  {!q.isLoading && rows.length === 0 && <EmptyRow cols={4} text="This rule does not apply to any category." />}
                  {rows.map(({ sub, rule }) => {
                    const draft = drafts[sub.id] ?? "";
                    const { parsed, invalid, canSave } = editState(draft, meta, rule.orgValue);
                    const run = () =>
                      parsed !== null &&
                      submit({
                        input: { value: parsed, scope: { submodule_ids: [sub.id] } },
                        done: `${sub.name}: ${label} set ${showChange(parsed)}.`,
                      });
                    return (
                      <TableRow key={sub.id}>
                        <TableCell className={tdCls}>
                          <div className="font-medium">{sub.name}</div>
                          {sub.moduleName && <div className="text-xs text-muted-foreground">{sub.moduleName}</div>}
                        </TableCell>
                        <TableCell className={`${tdCls} text-muted-foreground`}>{showValue(rule.defaultValue)}</TableCell>
                        <TableCell className={tdCls}>
                          {rule.orgValue === null ? (
                            <Pill>Built-in</Pill>
                          ) : (
                            <span className="inline-flex items-center gap-2">
                              <span className="font-medium">{showValue(rule.orgValue)}</span>
                              <Pill tone="indigo">Custom</Pill>
                            </span>
                          )}
                        </TableCell>
                        <TableCell className={tdCls}>
                          <div className="flex flex-wrap items-start gap-2">
                            {options ? (
                              <FilterSelect
                                className="w-full max-w-44"
                                ariaLabel={`${label} for ${sub.name}`}
                                placeholder="Choose an option"
                                options={options}
                                value={draft}
                                onChange={(v) => setDrafts({ ...drafts, [sub.id]: v })}
                              />
                            ) : (
                              <div className="w-32">
                                <div className="relative">
                                  <Input
                                    inputMode="numeric"
                                    className="pr-12"
                                    aria-label={`${label} for ${sub.name}`}
                                    aria-invalid={invalid}
                                    aria-describedby={invalid ? `err-${sub.id}` : undefined}
                                    placeholder={String(rule.orgValue ?? rule.defaultValue)}
                                    value={draft}
                                    onChange={(e) => setDrafts({ ...drafts, [sub.id]: e.target.value })}
                                    onKeyDown={(e) => e.key === "Enter" && run()}
                                  />
                                  {(unit === "days" || unit === "years") && (
                                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>
                                  )}
                                </div>
                                {!invalid && unit !== "days" && unit !== "years" && (
                                  <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                                )}
                                {invalid && (
                                  <p id={`err-${sub.id}`} role="alert" className="mt-1 text-xs text-destructive">
                                    {rangeHint}
                                  </p>
                                )}
                              </div>
                            )}
                            <Button
                              size="sm"
                              disabled={!canSave || save.isPending}
                              onClick={() => {
                                run();
                                setDrafts({ ...drafts, [sub.id]: "" });
                              }}
                            >
                              Save
                            </Button>
                            {rule.orgValue !== null && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={save.isPending}
                                onClick={() =>
                                  submit({
                                    input: { value: null, scope: { submodule_ids: [sub.id] } },
                                    done: `${sub.name}: ${label} set ${showChange(null, rule.defaultValue)}.`,
                                  })
                                }
                              >
                                Use built-in
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {modules.length > 0 && (
                <details className="group border-t">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-medium hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Set one value for a whole module
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="grid min-w-0 grid-cols-1 items-end gap-3 border-t bg-muted/10 p-5 sm:grid-cols-2 2xl:grid-cols-[minmax(0,1.5fr)_minmax(9rem,11rem)_auto_auto]">
                    <Field label="Module">
                      <FilterSelect value={modPick} onChange={setModPick} placeholder="Choose a module" options={modules.map(([id, name]) => ({ value: String(id), label: name }))} />
                    </Field>
                    <Field label={valueLabel}>
                      {options ? (
                        <FilterSelect ariaLabel={`${label} for the module`} placeholder="Choose an option" options={options} value={modValue} onChange={setModValue} />
                      ) : (
                        <Input inputMode="numeric" aria-label="Module value" value={modValue} onChange={(e) => setModValue(e.target.value)} />
                      )}
                    </Field>
                    <Button
                      disabled={!modPick || parse(modValue) === null || save.isPending}
                      onClick={() => {
                        const v = parse(modValue);
                        const name = modules.find(([id]) => String(id) === modPick)?.[1] ?? "Module";
                        if (v === null) return;
                        submit({
                          input: { value: v, scope: { module_id: Number(modPick) } },
                          done: `${name}: ${label} set ${showChange(v)} for every applicable category.`,
                        });
                        setModValue("");
                      }}
                    >
                      Apply to module
                    </Button>
                    <Button
                      variant="outline"
                      disabled={!modPick || save.isPending}
                      onClick={() =>
                        submit({
                          input: { value: null, scope: { module_id: Number(modPick) } },
                          done: `${modules.find(([id]) => String(id) === modPick)?.[1] ?? "Module"}: ${label} reset to the built-in values.`,
                        })
                      }
                    >
                      Use built-in for module
                    </Button>
                  </div>
                  {modValue.trim() !== "" && parse(modValue) === null && (
                    <p role="alert" className="px-5 pb-4 text-xs text-destructive">{rangeHint}</p>
                  )}
                </details>
              )}
            </CardContent>
          </Card>

          <Card className={cardCls}>
            <CardHeader className="border-b bg-muted/20 pb-4">
              <CardTitle className="text-base">Branch overrides</CardTitle>
              <CardDescription>A different value for one branch. It wins over the default above.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <div className="grid min-w-0 grid-cols-1 items-end gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(9rem,11rem)_auto]">
                <Field label="Category">
                  <FilterSelect value={ovSub} onChange={setOvSub} placeholder="Choose a category" options={rows.map(({ sub }) => ({ value: String(sub.id), label: sub.name }))} />
                </Field>
                <Field label="Branch">
                  <FilterSelect value={ovBranch} onChange={setOvBranch} placeholder="Choose a branch" options={(q.data?.branches ?? []).map((b) => ({ value: String(b.id), label: b.name }))} />
                </Field>
                <Field label={valueLabel}>
                  {options ? (
                    <FilterSelect ariaLabel={`${label} for branch override`} placeholder="Choose an option" options={options} value={ovValue} onChange={setOvValue} />
                  ) : (
                    <Input inputMode="numeric" aria-label="Override value" aria-invalid={ovValue.trim() !== "" && parse(ovValue) === null} value={ovValue} onChange={(e) => setOvValue(e.target.value)} />
                  )}
                </Field>
                <Button
                  disabled={!ovSub || !ovBranch || parse(ovValue) === null || save.isPending}
                  onClick={() => {
                    const v = parse(ovValue);
                    if (v === null) return;
                    const subName = rows.find(({ sub }) => String(sub.id) === ovSub)?.sub.name ?? "Category";
                    const branchName = q.data?.branches.find((b) => String(b.id) === ovBranch)?.name ?? "branch";
                    submit({
                      input: { value: v, scope: { submodule_ids: [Number(ovSub)], branch_ids: [Number(ovBranch)] } },
                      done: `${branchName}: ${subName} ${label} set ${showChange(v)}.`,
                    });
                    setOvValue("");
                  }}
                >
                  Add override
                </Button>
              </div>
              {ovValue.trim() !== "" && parse(ovValue) === null && <p role="alert" className="-mt-2 text-xs text-destructive">{rangeHint}</p>}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className={thCls}>Branch</TableHead>
                    <TableHead className={thCls}>Category</TableHead>
                    <TableHead className={thCls}>Value</TableHead>
                    <TableHead className={thCls}>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!q.isLoading && overrides.length === 0 && <EmptyRow cols={4} text="No branch overrides. Every branch uses the defaults above. Add one when a branch needs a different value." />}
                  {overrides.map((o) => (
                    <TableRow key={`${o.sub.id}-${o.branchId}`}>
                      <TableCell className={tdCls}>{o.branchName ?? `Branch ${o.branchId}`}</TableCell>
                      <TableCell className={tdCls}>{o.sub.name}</TableCell>
                      <TableCell className={tdCls}>{showValue(o.value)}</TableCell>
                      <TableCell className={`${tdCls} text-right`}>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={save.isPending}
                          onClick={() =>
                            submit({
                              input: { value: null, scope: { submodule_ids: [o.sub.id], branch_ids: [o.branchId] } },
                              done: `${o.branchName ?? "Branch"}: override removed, now ${showValue(o.rule.orgValue ?? o.rule.defaultValue)}.`,
                            })
                          }
                        >
                          Remove override
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className={cardCls}>
            <CardHeader className="border-b bg-muted/20 pb-4">
              <CardTitle className="text-base">Change history</CardTitle>
              <CardDescription>
                Every change to this rule, newest first. A change applies to leads created from that moment on; leads created before it keep the value they were created with.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className={thCls}>Changed on</TableHead>
                    <TableHead className={thCls}>Category</TableHead>
                    <TableHead className={thCls}>Applies to</TableHead>
                    <TableHead className={thCls}>Was</TableHead>
                    <TableHead className={thCls}>From then on</TableHead>
                    <TableHead className={thCls}>Changed by</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.isLoading && <SkeletonRows cols={6} />}
                  {history.isError && <EmptyRow cols={6} text="Could not load the change history. Reload the page to try again." />}
                  {!history.isLoading && !history.isError && (history.data ?? []).length === 0 && (
                    <EmptyRow cols={6} text="No changes yet. When this rule is changed, the date, the old and new value and who changed it appear here." />
                  )}
                  {(history.data ?? []).map((c) => {
                    const t = describeTransition(c, unit, rows.find((r) => r.sub.id === c.submoduleId)?.rule.defaultValue ?? 0, meta?.options);
                    return (
                      <TableRow key={`${c.id}-${c.submoduleId}-${c.branchId ?? "org"}`}>
                        <TableCell className={`${tdCls} whitespace-nowrap`}>{formatWhen(c.at)}</TableCell>
                        <TableCell className={tdCls}>{c.submoduleName}</TableCell>
                        <TableCell className={tdCls}>{c.branchName ?? "Whole organization"}</TableCell>
                        <TableCell className={`${tdCls} text-muted-foreground`}>{t.from}</TableCell>
                        <TableCell className={`${tdCls} font-medium`}>{t.to}</TableCell>
                        <TableCell className={tdCls}>{c.actorName ?? "Unknown"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={confirm !== null} onOpenChange={(open) => !open && !save.isPending && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change the duplicate window?</DialogTitle>
            <DialogDescription>
              This applies to new leads only and changes which ones are blocked or flagged as duplicates. Flagged leads earn no incentive. You can change it back at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={save.isPending} onClick={() => setConfirm(null)}>
              Keep current window
            </Button>
            <Button loading={save.isPending} onClick={() => confirm && save.mutate(confirm)}>
              Change window
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </IncentivePage>
  );
}
