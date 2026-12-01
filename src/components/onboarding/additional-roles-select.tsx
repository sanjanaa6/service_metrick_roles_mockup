import { useEffect, useState } from "react";
import { Check, ChevronDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { isSingleRoleOnly } from "@/lib/single-role";

type Role = { id: number; name: string };

interface Props {
  primaryRole: Role | null;
  current: Role[];
  /** roles the caller is allowed to hand out */
  options: Role[];
  onSave: (ids: number[]) => void;
  isSaving?: boolean;
}

/** Extra roles on top of the primary role. Capabilities are the union. Service Advisors keep one role. */
export default function AdditionalRolesSelect({ primaryRole, current, options, onSave, isSaving }: Props) {
  const [open, setOpen] = useState(false);
  const currentIds = current.map((r) => r.id);
  const [selected, setSelected] = useState<Set<number>>(new Set(currentIds));
  useEffect(() => setSelected(new Set(currentIds)), [currentIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!primaryRole) return <span className="text-xs text-muted-foreground italic">Assign a role first</span>;
  if (isSingleRoleOnly(primaryRole.name)) {
    return <span className="text-xs text-muted-foreground italic">Single role</span>;
  }

  // The primary role and single-role-only roles are never offered.
  const choices = options.filter((r) => r.id !== primaryRole.id && !isSingleRoleOnly(r.name));
  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="group flex flex-wrap items-center gap-1 text-left focus:outline-none" aria-label="Edit additional roles">
          {current.length > 0 ? (
            <>
              {current.slice(0, 2).map((r) => (
                <span key={r.id} className="inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 whitespace-nowrap">
                  {r.name}
                </span>
              ))}
              {current.length > 2 && (
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">+{current.length - 2}</span>
              )}
              <Pencil className="ml-0.5 h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-50" />
            </>
          ) : (
            <span className="flex items-center gap-1 text-xs italic text-muted-foreground">
              None <ChevronDown className="h-3 w-3 opacity-50" />
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Additional roles</p>
        <p className="mb-2 text-xs text-muted-foreground">Primary: {primaryRole.name}. Access is the combination of all roles.</p>
        <div className="max-h-52 space-y-1 overflow-y-auto">
          {choices.length === 0 && <p className="text-xs text-muted-foreground">No other roles available to assign.</p>}
          {choices.map((r) => {
            const checked = selected.has(r.id);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => toggle(r.id)}
                aria-pressed={checked}
                className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors", checked ? "bg-indigo-50 text-indigo-700" : "text-foreground hover:bg-muted")}
              >
                <div className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded border", checked ? "border-indigo-600 bg-indigo-600" : "border-muted-foreground/40")}>
                  {checked && <Check className="h-2.5 w-2.5 text-white" />}
                </div>
                <span className="flex-1 text-left leading-tight">{r.name}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2 border-t pt-3">
          <Button size="sm" className="h-7 flex-1 text-xs" disabled={isSaving} onClick={() => { onSave([...selected]); setOpen(false); }}>
            Apply
          </Button>
          <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => { setSelected(new Set(currentIds)); setOpen(false); }}>
            Cancel
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
