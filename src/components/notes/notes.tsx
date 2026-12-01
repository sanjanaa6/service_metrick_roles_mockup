import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Pencil } from "lucide-react";
import { isAxiosError } from "axios";
import { useRef, useState, type FormEvent } from "react";

type NotesProps = {
  savedValue: string;
  onSave: (value: string) => Promise<unknown>;
};

const Notes = ({ savedValue, onSave }: NotesProps) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  function setDialogOpen(next: boolean) {
    if (inFlight.current) return;
    setOpen(next);
    if (!next) {
      setDraft(null);
      setError("");
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    if (draft === null || draft === savedValue) {
      setDialogOpen(false);
      return;
    }
    inFlight.current = true;
    setIsSaving(true);
    setError("");
    try {
      await onSave(draft);
      setDraft(null);
      setOpen(false);
    } catch (failure) {
      const message = isAxiosError<{ message?: string }>(failure)
        ? failure.response?.data?.message ?? failure.message
        : failure instanceof Error ? failure.message : null;
      setError(message || "Could not save the note. Please try again.");
    } finally {
      inFlight.current = false;
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="bg-white text-slate-700 border-slate-200 shadow-sm hover:bg-slate-50 gap-2 font-semibold h-9 rounded-md px-4"
        >
          Notes <Pencil size={15} className="text-slate-500" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Notes</DialogTitle>
            <DialogDescription>
              Add or edit notes for this entry
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Label htmlFor="notes-input">Your Notes</Label>
            <Textarea
              id="notes-input"
              value={draft ?? savedValue}
              onChange={(e) => setDraft(e.target.value)}
              disabled={isSaving}
              placeholder="Enter your notes here..."
              className="mt-2 min-h-[150px]"
            />
          </div>
          {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={isSaving}>Cancel</Button>
            </DialogClose>

            <Button type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default Notes;
