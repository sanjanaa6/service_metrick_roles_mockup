import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createBranch } from "@/services/mutations/createBranch";
import type { OnboardingSubmodule } from "@/types/onboarding-types";

const branchFormSchema = z.object({
  branchName: z.string().min(1, "Branch name is required"),
});

type BranchFormValues = z.infer<typeof branchFormSchema>;

interface BranchFormProps {
  submodules: OnboardingSubmodule[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

const BranchForm = ({ submodules, onSuccess, onCancel }: BranchFormProps) => {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const form = useForm<BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: { branchName: "" },
  });

  const mutation = useMutation({
    mutationFn: createBranch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboardingBranches"] });
      toast.success("Branch created successfully");
      form.reset();
      setSelectedIds(new Set());
      onSuccess?.();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create branch");
    },
  });

  const toggleSubmodule = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSubmit = (values: BranchFormValues) => {
    mutation.mutate({
      name: values.branchName,
      submodules: Array.from(selectedIds).map((id) => ({ submodule_id: id })),
    });
  };

  return (
    <div className="rounded-xl border border-dashed border-primary/30 bg-primary/5 p-5">
      {/* Form header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold text-primary">Add New Branch</p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
          {/* Organization + Branch inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormItem>
              <FormLabel>Organization</FormLabel>
              <FormControl>
                <Input value="Toyota" disabled className="bg-muted/60" />
              </FormControl>
            </FormItem>

            <FormField
              control={form.control}
              name="branchName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Whitefield Branch" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Submodule toggle chips */}
          <div className="space-y-2">
            <p className="text-sm font-medium leading-none">Select Modules</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {submodules.map((sub) => {
                const selected = selectedIds.has(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSubmodule(sub.id)}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                      selected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border hover:border-primary hover:text-primary"
                    )}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <Button type="submit" loading={mutation.isPending}>
            Create Branch
          </Button>
        </form>
      </Form>
    </div>
  );
};

export default BranchForm;
