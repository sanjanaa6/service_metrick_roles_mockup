import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus } from "lucide-react";
import { useViews } from "@/hooks/views/useViews";
import type { ChangeEvent, KeyboardEvent } from "react";

export default function CreateView({
  className,
  filters,
  onApply,
}: {
  className?: string;
  /** The filter values the dialog is currently editing, saved with the view. */
  filters?: Record<string, string>;
  onApply?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const { createView, isCreating, createError } = useViews();

  const handleSubmit = async () => {
    if (!name.trim()) return;
    try {
      await createView(name, filters);
      setIsOpen(false);
      setName("");
      onApply?.();
    } catch {
      // Error handled by hook
    }
  };

  return (
    <>
      <div className={className}>
        {/* type="button" is required: Button sets no type, so the native
            default is submit, and this trigger renders inside the filter
            dialog's <form>. Clicking it used to submit that form as a side
            effect, which is what made the saved view pick up the pending
            filters. Those filters now reach the payload through the `filters`
            prop instead. */}
        <Button
          type="button"
          size="sm"
          onClick={() => setIsOpen(true)}
          variant="positiveOutline"
        >
          <Plus className=" h-4 w-4 text-green" /> Create View
        </Button>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New View</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <Label htmlFor="view-name">View Name</Label>
            <Input
              id="view-name"
              value={name}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
              placeholder="Enter view name"
              className="mt-2"
              onKeyDown={async (e: KeyboardEvent<HTMLInputElement>) => {
                if (e.key === "Enter") {
                  handleSubmit();
                }
              }}
            />
            <p className="text-sm text-muted-foreground mt-2">
              Your current filter configuration will be saved with this view.
            </p>
            {createError && (
              <p className="text-sm text-red-500 mt-2">{createError}</p>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              onClick={handleSubmit}
              disabled={isCreating || !name.trim()}
              className="bg-black text-white hover:bg-gray-800"
            >
              {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create View
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
