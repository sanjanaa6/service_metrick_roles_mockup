import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Loader2, Trash2 } from "lucide-react";
import { useViews } from "@/hooks/views/useViews";

export const ViewsTabs = () => {
  const { views, activeViewId, setActiveView, applyViewFilters, deleteView, isDeleting, deleteError } =
    useViews();

  const [isDeleteOpen, setIsDeleteOpen] = useState<{ id: number; name: string } | null>(null);

  const handleTabClick = (viewId: string) => {
    setActiveView(viewId);
    applyViewFilters(viewId);
  };

  const handleDelete = async () => {
    if (!isDeleteOpen) return;
    await deleteView(isDeleteOpen.id, isDeleteOpen.name);
    setIsDeleteOpen(null);
  };

  return (
    <>
      <div className="flex min-w-0 items-start gap-2">
        {views.length > 0 && (
          <Tabs
            value={activeViewId}
            onValueChange={(val) => handleTabClick(val)}
            className="min-w-0 max-w-full"
          >
            <TabsList className="h-auto w-full flex-wrap items-start justify-start gap-1.5 bg-transparent p-0">
              {views.map((view) => {
                const isActive = activeViewId === String(view.id);
                return (
                  <ContextMenu key={view.id}>
                    <ContextMenuTrigger asChild>
                      <TabsTrigger
                        value={String(view.id)}
                        className={cn(
                          "h-[34px] flex-none rounded-full border px-3 text-[15px] font-semibold transition-all cursor-pointer",
                          isActive
                            ? "bg-white text-slate-900 border-slate-200 shadow-sm"
                            : "bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200/60"
                        )}
                      >
                        {view.view_name}
                      </TabsTrigger>
                    </ContextMenuTrigger>
                  <ContextMenuContent className="rounded-xl">
                    <ContextMenuItem
                      onClick={() => setIsDeleteOpen({ id: view.id, name: view.view_name })}
                      className="text-destructive focus:text-destructive cursor-pointer rounded-lg mx-1 my-0.5"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </ContextMenuItem>
                  </ContextMenuContent>
                    </ContextMenu>
                  );
                })}
              </TabsList>
          </Tabs>
        )}
      </div>

      <Dialog open={!!isDeleteOpen} onOpenChange={(open) => !open && setIsDeleteOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete View</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the view "{isDeleteOpen?.name}"?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError && <p className="text-sm text-red-500">{deleteError}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
