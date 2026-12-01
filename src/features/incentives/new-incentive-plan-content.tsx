import { useId, useState, useSyncExternalStore, type ComponentProps } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "./ui";

// Keep the rate grid to two rows on phones and one row on short, wide screens.
const compactRateGrid = "(width < 40rem), (height < 32rem)";
const getCompactRateGrid = () => window.matchMedia(compactRateGrid).matches;
function subscribeToCompactRateGrid(onChange: () => void) {
  const query = window.matchMedia(compactRateGrid);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

type RateOption = { id: number; name: string };
type RateEditorProps = {
  roles: RateOption[];
  categories: RateOption[];
  getAmount: (roleId: number, categoryId: number) => string;
  onRateChange: (roleId: number, categoryId: number, value: string) => void;
};

export function NewIncentivePlanContent({
  roles,
  categories,
  catalogStatus,
  onRetryCatalog,
  sourceVersion,
  effectiveFrom,
  minDate,
  onEffectiveFromChange,
  note,
  onNoteChange,
  getAmount,
  onRateChange,
  saving,
  error,
  onCancel,
  onCreate,
  onCloseAutoFocus,
}: RateEditorProps & {
  catalogStatus: "loading" | "error" | "ready";
  onRetryCatalog: () => void;
  sourceVersion?: string;
  effectiveFrom: string;
  minDate?: string;
  onEffectiveFromChange: (value: string) => void;
  note: string;
  onNoteChange: (value: string) => void;
  saving: boolean;
  error?: string;
  onCancel: () => void;
  onCreate: () => void;
  onCloseAutoFocus: ComponentProps<typeof DialogContent>["onCloseAutoFocus"];
}) {
  return (
    <DialogContent
      className="flex max-h-[calc(100dvh-1rem)] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 motion-reduce:data-[state=open]:animate-none motion-reduce:data-[state=closed]:animate-none sm:max-h-[calc(100dvh-2rem)] sm:max-w-[min(52rem,calc(100%-2rem))]"
      onCloseAutoFocus={onCloseAutoFocus}
      showCloseButton={!saving}
    >
      <DialogHeader className="shrink-0 gap-1 border-b px-4 py-3 pr-11 text-left sm:px-6 sm:pr-12 sm:[@media(height<32rem)]:py-2 sm:[@media(height>=32rem)]:py-4">
        <DialogTitle>New incentive plan</DialogTitle>
        <DialogDescription>After the first plan, the start date must be in the future.</DialogDescription>
      </DialogHeader>

      <div className="grid min-h-0 min-w-0 content-start gap-3 overflow-y-auto overscroll-contain px-4 py-3 max-[350px]:gap-2 max-[350px]:py-2 sm:gap-4 sm:px-6 sm:[@media(height<32rem)]:grid-cols-[9rem_minmax(0,1fr)] sm:[@media(height<32rem)]:py-2 sm:[@media(height>=32rem)]:py-4">
        <div className="grid content-start gap-2 min-[320px]:grid-cols-[8.5rem_minmax(0,1fr)] min-[350px]:grid-cols-[9rem_minmax(0,1fr)] sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-3 sm:[@media(height<32rem)]:grid-cols-1">
          <Field label="Effective from">
            <Input type="date" min={minDate} value={effectiveFrom} onChange={(e) => onEffectiveFromChange(e.target.value)} />
          </Field>
          <Field label="Note (optional)">
            <Input placeholder="Reason for change" maxLength={500} value={note} onChange={(e) => onNoteChange(e.target.value)} />
          </Field>
        </div>

        <section aria-label="Incentive rates" className="min-w-0 space-y-2 border-t pt-3 max-[350px]:pt-2 sm:[@media(height<32rem)]:border-t-0 sm:[@media(height<32rem)]:border-l sm:[@media(height<32rem)]:pt-0 sm:[@media(height<32rem)]:pl-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="text-sm font-semibold">Rates by role</h3>
            <p className="text-xs text-muted-foreground">Blank = ₹0 · Tax excluded</p>
          </div>

          {catalogStatus === "loading" ? (
            <p role="status" className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">Loading roles and categories…</p>
          ) : catalogStatus === "error" ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
              <p role="alert" className="text-sm text-destructive">Could not load roles or categories.</p>
              <Button size="sm" variant="outline" onClick={onRetryCatalog}>Try again</Button>
            </div>
          ) : roles.length === 0 || categories.length === 0 ? (
            <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">No roles and categories are available to set rates for.</p>
          ) : (
            <RateEditor roles={roles} categories={categories} getAmount={getAmount} onRateChange={onRateChange} />
          )}
        </section>
      </div>

      <DialogFooter className="shrink-0 flex-row flex-wrap items-center justify-end border-t px-4 py-3 sm:px-6 sm:[@media(height<32rem)]:py-2">
        {error && <p role="alert" className="basis-full text-sm text-destructive [overflow-wrap:anywhere]">{error}</p>}
        {sourceVersion && (
          <p className="mr-auto text-xs text-muted-foreground [overflow-wrap:anywhere]">Prefilled from {sourceVersion}</p>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button>
          <Button loading={saving} disabled={catalogStatus !== "ready"} onClick={onCreate}>Create plan</Button>
        </div>
      </DialogFooter>
    </DialogContent>
  );
}

function RateEditor({ roles, categories, getAmount, onRateChange }: RateEditorProps) {
  const roleFieldId = useId();
  const [roleId, setRoleId] = useState<number>();
  const [categoryIndex, setCategoryIndex] = useState(0);
  const isCompact = useSyncExternalStore(subscribeToCompactRateGrid, getCompactRateGrid);
  const perPage = isCompact ? 4 : 8;
  const role = roles.find((item) => item.id === roleId) ?? roles[0];
  const currentIndex = Math.min(categoryIndex, categories.length - 1);
  const start = Math.floor(currentIndex / perPage) * perPage;
  const end = Math.min(start + perPage, categories.length);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2 rounded-lg border bg-muted/30 p-2">
        <div className="min-w-0 flex-[1_1_6rem] sm:max-w-xs sm:[@media(height<32rem)]:flex sm:[@media(height<32rem)]:items-center sm:[@media(height<32rem)]:gap-2">
          <label htmlFor={roleFieldId} className="mb-1 block text-xs font-medium text-muted-foreground sm:[@media(height<32rem)]:mb-0">Role</label>
          <Select
            value={String(role.id)}
            onValueChange={(value) => {
              setRoleId(Number(value));
              setCategoryIndex(0);
            }}
          >
            <SelectTrigger
              id={roleFieldId}
              title={role.name}
              className="w-full min-w-0 overflow-hidden bg-background *:data-[slot=select-value]:min-w-0"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" className="max-w-[calc(100vw-2rem)] whitespace-normal [overflow-wrap:anywhere]">
              {roles.map((item) => <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {categories.length > perPage && (
          <nav aria-label="Category pages" className="ml-auto flex shrink-0 items-center gap-1">
            <span aria-live="polite" className="mr-1 text-xs tabular-nums text-muted-foreground">
              {start + 1 === end ? end : `${start + 1}–${end}`} of {categories.length}
            </span>
            <Button aria-label="Previous categories" variant="outline" size="icon" disabled={start === 0} onClick={() => setCategoryIndex(start - perPage)}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button aria-label="Next categories" variant="outline" size="icon" disabled={end === categories.length} onClick={() => setCategoryIndex(end)}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        )}
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {categories.slice(start, end).map((category) => {
          const amount = getAmount(role.id, category.id);
          return (
            <label key={`${role.id}:${category.id}`} className="flex min-w-0 flex-col gap-1 rounded-lg border bg-card p-2">
              <span className="flex-1 text-xs font-medium [overflow-wrap:anywhere]">{category.name}</span>
              <span className="relative block">
                <span aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                <Input
                  aria-label={`${role.name}, ${category.name} amount`}
                  aria-invalid={Number(amount) < 0 || undefined}
                  className="bg-background pl-6 tabular-nums"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => onRateChange(role.id, category.id, e.target.value)}
                />
              </span>
            </label>
          );
        })}
      </div>
    </>
  );
}
