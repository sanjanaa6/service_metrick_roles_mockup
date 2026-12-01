import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { getPurposeOfVisits } from "@/services/queries/getPurposeOfVisits";
import { createPurposeOfVisit } from "@/services/mutations/createPurposeOfVisit";
import { updatePurposeOfVisit } from "@/services/mutations/updatePurposeOfVisit";
import type { PurposeOfVisit } from "@/types/settings-types";

const QUERY_KEY = ["purposeOfVisits"];

// One reason per line (commas also split, so a pasted list works). Mirrors the server's
// normalization (collapse spaces, ignore case) so the button count matches what is saved.
const parseReasons = (text: string) => {
  const seen = new Set<string>();
  return text
    .split(/[\n,]/)
    .map((s) => s.normalize("NFC").replace(/\s+/g, " ").trim())
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
};

export default function PurposeOfVisitSection() {
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // null means the dialog is creating; a row means it is renaming that row.
  const [editing, setEditing] = useState<PurposeOfVisit | null>(null);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  // Which row's toggle is mid-flight, so only that switch shows as busy.
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const { data: reasons = [], isPending } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: getPurposeOfVisits,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

  const createMutation = useMutation({
    mutationFn: (reasons: string[]) => createPurposeOfVisit({ reasons }),
    onSuccess: ({ created, skipped }) => {
      invalidate();
      toast.success(
        `${created.length} ${created.length === 1 ? "reason" : "reasons"} added` +
          (skipped.length ? `, ${skipped.length} already existed` : "")
      );
      closeDialog();
    },
    // Shown inline in the dialog as well as a toast, because the most likely
    // failure is a duplicate name and the user needs it next to the field.
    onError: (err: Error) => setFormError(err.message),
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      updatePurposeOfVisit(id, { reason }),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["allLeads"] });
      queryClient.invalidateQueries({ queryKey: ["leadDetails"] });
      toast.success("Reason updated");
      closeDialog();
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      updatePurposeOfVisit(id, { is_active }),
    onSuccess: (updated) => {
      invalidate();
      toast.success(
        updated.is_active
          ? `"${updated.reason}" is now active`
          : `"${updated.reason}" is now inactive`
      );
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => setTogglingId(null),
  });

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditing(null);
    setReason("");
    setFormError(null);
  };

  const openCreate = () => {
    setEditing(null);
    setReason("");
    setFormError(null);
    setIsDialogOpen(true);
  };

  const openEdit = (row: PurposeOfVisit) => {
    setEditing(row);
    setReason(row.reason);
    setFormError(null);
    setIsDialogOpen(true);
  };

  const isSaving = createMutation.isPending || renameMutation.isPending;

  const handleSubmit = () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setFormError("Reason is required");
      return;
    }
    setFormError(null);

    if (!editing) {
      createMutation.mutate(parseReasons(reason));
      return;
    }

    if (trimmed === editing.reason) {
      closeDialog();
      return;
    }
    renameMutation.mutate({ id: editing.id, reason: trimmed });
  };

  const columns = useMemo<ColumnDef<PurposeOfVisit>[]>(
    () => [
      {
        accessorKey: "reason",
        header: () => <div className="font-medium">Reason</div>,
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.reason}</span>
        ),
      },
      {
        id: "status",
        header: () => <div className="font-medium">Status</div>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-2">
              <Switch
                checked={item.is_active}
                disabled={togglingId === item.id}
                onCheckedChange={(checked) => {
                  setTogglingId(item.id);
                  toggleMutation.mutate({ id: item.id, is_active: checked });
                }}
                aria-label={`Toggle ${item.reason}`}
              />
              <span
                className={
                  item.is_active
                    ? "text-sm text-green-600"
                    : "text-sm text-muted-foreground"
                }
              >
                {item.is_active ? "Active" : "Inactive"}
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        header: () => <div className="text-center font-medium">Action</div>,
        cell: ({ row }) => (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              aria-label={`Edit ${row.original.reason}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [togglingId, toggleMutation]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Reasons a customer's vehicle arrives at the branch. Service Advisors pick one
          per visit, and it is tagged to every lead created in that visit. Renaming a
          reason also changes it on past leads. If the meaning changes, deactivate it and
          add a new one instead. Reasons are never deleted, so past leads always keep one.
        </p>
        <Button type="button" size="sm" variant="positiveOutline" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Reason
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={reasons}
        totalCount={reasons.length}
        isPending={isPending}
        paginationTrue={false}
      />

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => (open ? setIsDialogOpen(true) : closeDialog())}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Reason" : "Add Reasons"}</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <Label htmlFor="purpose-reason">{editing ? "Reason" : "Reasons"}</Label>
            {editing ? (
              <Input
                id="purpose-reason"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setFormError(null);
                }}
                placeholder="e.g. Accident repair"
                className="mt-2"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
              />
            ) : (
              <>
                <Textarea
                  id="purpose-reason"
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={"Accident repair\nPeriodic service\nBrake inspection"}
                  rows={6}
                  className="mt-2"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  One reason per line, or paste a comma-separated list. Reasons that
                  already exist are skipped.
                </p>
              </>
            )}
            {formError && <p className="mt-2 text-sm text-red-500">{formError}</p>}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              onClick={handleSubmit}
              disabled={isSaving || !reason.trim()}
              className="bg-black text-white hover:bg-gray-800"
            >
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing
                ? "Save"
                : (() => {
                    const n = parseReasons(reason).length;
                    return n > 1 ? `Add ${n} Reasons` : "Add Reason";
                  })()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
