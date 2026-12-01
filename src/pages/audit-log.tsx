import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cardCls, EmptyRow, Field, FilterSelect, IncentivePage, money, Pill, SkeletonRows, tdCls, thCls, type Tone } from "@/features/incentives/ui";
import { describeAudit } from "@/features/incentives/audit";
import { getAuditLog } from "@/services/incentive-client";

const CATEGORIES = [
  { value: "payout", label: "Payout steps" },
  { value: "file", label: "Sheet downloads and uploads" },
  { value: "config", label: "Incentive settings" },
  { value: "access", label: "Permission changes" },
];
const TONE: Record<string, Tone> = { payout: "blue", file: "violet", config: "amber", access: "indigo" };
const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));
const when = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

/** Platform admins only. A read-only record of everything that touched money or access. */
export default function AuditLogPage() {
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const incomplete = Boolean(from) !== Boolean(to);

  const q = useInfiniteQuery({
    queryKey: ["incentive", "audit", category, from, to],
    queryFn: ({ pageParam }) =>
      getAuditLog({ category: category || undefined, ...(from && to ? { from, to } : {}), cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !incomplete,
  });
  const entries = useMemo(() => q.data?.pages.flatMap((p) => p.entries) ?? [], [q.data]);

  return (
    <IncentivePage
      icon={ScrollText}
      title="Audit log"
      description="A permanent, read-only record of who did what: payout steps, sheets downloaded or uploaded, incentive settings and permission changes. Newest first. Times are in IST."
    >
      <Card className={cardCls}>
        <CardHeader className="border-b bg-muted/20 pb-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Show">
              <FilterSelect value={category} onChange={setCategory} allLabel="Everything" options={CATEGORIES} />
            </Field>
            <Field label="From">
              <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="To">
              <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
          {incomplete && <p role="alert" className="text-sm text-destructive">Pick both From and To dates, or clear both.</p>}
        </CardHeader>
        <CardContent className="p-0">
          {!incomplete && q.isError && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
              <p role="alert" className="text-sm text-destructive">
                {q.isFetchNextPageError
                  ? "Could not load older audit records."
                  : entries.length > 0 ? "Could not refresh the audit log. Showing previously loaded records."
                    : "Could not load the audit log."}
              </p>
              {!q.isFetchNextPageError && (
                <Button variant="outline" size="sm" loading={q.isFetching} onClick={() => { void q.refetch(); }}>Retry</Button>
              )}
            </div>
          )}
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={thCls}>When</TableHead>
                <TableHead className={thCls}>Who</TableHead>
                <TableHead className={thCls}>Type</TableHead>
                <TableHead className={thCls}>What happened</TableHead>
                <TableHead className={thCls}>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {q.isLoading ? (
                <SkeletonRows cols={5} />
              ) : q.isSuccess && entries.length === 0 ? (
                <EmptyRow cols={5} text="Nothing recorded for these filters." />
              ) : (
                entries.map((e) => {
                  const l = describeAudit(e, money);
                  return (
                    <TableRow key={e.key}>
                      <TableCell className={`${tdCls} whitespace-nowrap text-muted-foreground`}>{when(e.at)}</TableCell>
                      <TableCell className={`${tdCls} font-medium`}>{e.actorName ?? (e.actorId ? `User ${e.actorId}` : "System")}</TableCell>
                      <TableCell className={tdCls}><Pill tone={TONE[e.category]}>{LABEL[e.category]}</Pill></TableCell>
                      <TableCell className={`${tdCls} whitespace-normal`}>
                        {l.what}
                        {l.flag && <span className="ml-2 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">{l.flag}</span>}
                      </TableCell>
                      <TableCell className={`${tdCls} whitespace-normal text-muted-foreground`}>{l.detail}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          {q.hasNextPage && (
            <div className="border-t p-3 text-center">
              <Button variant="outline" size="sm" loading={q.isFetchingNextPage} onClick={() => { void q.fetchNextPage(); }}>
                {q.isFetchNextPageError ? "Retry loading older records" : "Load older records"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </IncentivePage>
  );
}
