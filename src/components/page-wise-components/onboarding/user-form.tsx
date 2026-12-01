import { useEffect, useId, useMemo, useRef, useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { OnboardingSelectContent, OnboardingSelectTrigger } from "./onboarding-select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { createOnboardingUser } from "@/services/mutations/createOnboardingUser";
import { getRoleOnboardingOptions } from "@/services/queries/getRoleOnboardingOptions";
import type {
  OnboardingBranch,
  OnboardingPolicy,
  OnboardingRole,
  OnboardingSubmodule,
  RoleOnboardingOptions,
} from "@/types/onboarding-types";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const userFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  email: z.string().trim().min(1, "Enter an email address").email("Enter a valid email address"),
  phone_number: z.string().optional().refine(
    (val) => !val || /^\d{10}$/.test(val),
    { message: "Enter a 10-digit contact number" },
  ),
  role_id: z.string().min(1, "Select a role"),
  branch_id: z.string().optional(),
  submodule_id: z.string().optional(),
  branch_ids: z.array(z.string()),
  submodule_ids: z.array(z.string()),
  reporting_to: z.string().optional(),
});

type UserFormValues = z.infer<typeof userFormSchema>;

const reportingLabelFor = (policy: OnboardingPolicy | null | undefined) => {
  if (policy?.reporting_policy === "team_lead") return "Team Lead";
  if (policy?.reporting_policy === "module_manager") return "Module Manager";
};

const RequiredMark = () => <span aria-hidden="true" className="text-destructive">*</span>;

interface UserFormProps {
  submodules: OnboardingSubmodule[];
  branches: OnboardingBranch[];
  roles: OnboardingRole[];
  onSuccess?: () => void;
}

type Choice = { id: number; name: string };

const MultiChoice = ({
  choices,
  selected,
  onChange,
  placeholder,
  ...triggerProps
}: Omit<ComponentProps<typeof Button>, "onChange"> & {
  choices: Choice[];
  selected: string[];
  onChange: (ids: string[]) => void;
  placeholder: string;
}) => {
  const selectedSet = new Set(selected);
  const selectedNames = choices.filter((choice) => selectedSet.has(String(choice.id))).map((choice) => choice.name);
  const selectedLabel = selectedNames.length > 2
    ? `${selectedNames.slice(0, 2).join(", ")} +${selectedNames.length - 2}`
    : selectedNames.join(", ");
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-full min-w-0 justify-between bg-transparent px-3 text-left font-normal"
          aria-expanded={open}
          aria-haspopup="listbox"
          {...triggerProps}
        >
          <span
            className={cn("truncate", selectedNames.length === 0 && "text-muted-foreground")}
            title={selectedNames.length > 0 ? selectedNames.join(", ") : placeholder}
          >
            {selectedNames.length > 0 ? selectedLabel : placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={8}
        className="w-(--radix-popover-trigger-width) max-w-(--radix-popover-content-available-width) p-1 motion-reduce:data-[state=open]:animate-none motion-reduce:data-[state=closed]:animate-none"
      >
        <div
          className="max-h-[min(16rem,calc(var(--radix-popover-content-available-height)-0.5rem-2px))] overflow-y-auto"
          role="listbox"
          aria-label={placeholder}
        >
          {choices.map((choice) => {
            const value = String(choice.id);
            const checked = selectedSet.has(value);
            return (
              <button
                key={choice.id}
                type="button"
                className={cn(
                  "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm",
                  checked ? "bg-primary/10 text-primary" : "hover:bg-muted",
                )}
                role="option"
                aria-selected={checked}
                onClick={() => {
                  const next = new Set(selectedSet);
                  if (checked) next.delete(value);
                  else next.add(value);
                  onChange(Array.from(next));
                }}
              >
                <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded border", checked && "border-primary bg-primary")}>
                  {checked ? <Check className="h-3 w-3 text-primary-foreground" /> : null}
                </span>
                <span className="min-w-0 wrap-anywhere">{choice.name}</span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};

const PolicyFields = ({
  form,
  options,
  reportingLoading,
}: {
  form: ReturnType<typeof useForm<UserFormValues>>;
  options: RoleOnboardingOptions;
  reportingLoading: boolean;
}) => {
  const fixedModuleId = useId();
  const policy = options.policy;
  if (!policy) return null;

  const branchIds = form.watch("branch_ids");
  const branchChoices = options.branches.map((branch) => ({ id: branch.id, name: branch.name }));
  const submoduleChoices = options.submodules.map((submodule) => ({ id: submodule.id, name: submodule.name }));
  const fixedSubmodule = options.submodules.find((submodule) => submodule.id === policy.fixed_submodule_id);
  const branchRequired = policy.branch_selection === "single";
  const reportingLabel = reportingLabelFor(policy);

  return (
    <div className="space-y-4 rounded-lg border bg-muted/20 p-4 md:col-span-2">
      {policy.branch_selection === "organization" ? (
        <p className="text-sm text-muted-foreground">Organization-wide access: all branches are included automatically.</p>
      ) : (
        <FormField control={form.control} name="branch_ids" render={({ field }) => (
          <FormItem>
            <FormLabel>{branchRequired ? "Branch" : "Branches (leave empty for all)"}{branchRequired && <RequiredMark />}</FormLabel>
            <FormControl>
              <MultiChoice
                choices={branchChoices}
                selected={field.value}
                onChange={(ids) => {
                  field.onChange(branchRequired ? ids.slice(0, 1) : ids);
                  form.setValue("reporting_to", "");
                }}
                placeholder={branchRequired ? "Select one branch" : "All branches"}
              />
            </FormControl>
            {branchRequired && <FormDescription className="sr-only">Required</FormDescription>}
            <FormMessage />
          </FormItem>
        )} />
      )}

      {policy.submodule_selection === "none" ? null : policy.submodule_selection === "fixed" ? (
        <FormItem>
          <Label htmlFor={fixedModuleId}>Module<RequiredMark /></Label>
          <Input id={fixedModuleId} value={fixedSubmodule?.name ?? policy.fixed_submodule?.name ?? "Configured submodule"} readOnly />
        </FormItem>
      ) : policy.submodule_selection === "all" ? (
        <p className="text-sm text-muted-foreground">All existing submodules are included automatically.</p>
      ) : (
        <FormField control={form.control} name="submodule_ids" render={({ field }) => (
          <FormItem>
            <FormLabel>Modules (leave empty for all)</FormLabel>
            <FormControl>
              <MultiChoice choices={submoduleChoices} selected={field.value} onChange={field.onChange} placeholder="All modules" />
            </FormControl>
          </FormItem>
        )} />
      )}

      {reportingLabel ? (
        <FormField
          control={form.control}
          name="reporting_to"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{reportingLabel}<RequiredMark /></FormLabel>
              <Select required onValueChange={field.onChange} value={field.value} disabled={branchIds.length !== 1 || reportingLoading}>
                <FormControl>
                  <OnboardingSelectTrigger>
                    <SelectValue placeholder={
                      branchIds.length !== 1 ? "Select a branch first"
                        : reportingLoading ? "Loading options…" : "Select reporting manager"
                    } />
                  </OnboardingSelectTrigger>
                </FormControl>
                <OnboardingSelectContent>
                  {!reportingLoading && options.reporting_candidates.map((candidate) => (
                    <SelectItem key={candidate.user_id} value={String(candidate.user_id)}>
                      {candidate.name}
                    </SelectItem>
                  ))}
                </OnboardingSelectContent>
              </Select>
              <FormMessage />
              {branchIds.length === 1 && !reportingLoading && options.reporting_candidates.length === 0 ? (
                <p className="text-sm text-destructive">No matching reporting manager is available.</p>
              ) : null}
            </FormItem>
          )}
        />
      ) : null}
    </div>
  );
};

const UserForm = ({ submodules, branches, roles, onSuccess }: UserFormProps) => {
  const formElement = useRef<HTMLFormElement>(null);
  const form = useForm<UserFormValues>({
    resolver: (values, context, options) => zodResolver(userFormSchema.superRefine((data, ctx) => {
      if (policy?.branch_selection === "single" && data.branch_ids.length !== 1) {
        ctx.addIssue({ code: "custom", path: ["branch_ids"], message: "Select a branch" });
      }
      const reportingLabel = reportingLabelFor(policy);
      if (reportingLabel && !data.reporting_to) {
        ctx.addIssue({ code: "custom", path: ["reporting_to"], message: `Select a ${reportingLabel.toLowerCase()}` });
      }
    }))(values, context, options),
    shouldFocusError: false,
    defaultValues: {
      name: "",
      email: "",
      phone_number: "",
      role_id: "",
      branch_id: "",
      submodule_id: "",
      branch_ids: [],
      submodule_ids: [],
      reporting_to: "",
    },
  });

  const selectedRoleId = form.watch("role_id");
  const selectedPolicyBranchIds = form.watch("branch_ids")
    .map(Number)
    .filter(Boolean)
    .sort((a, b) => a - b);
  const selectedBranchId = form.watch("branch_id");
  const policyQuery = useQuery({
    queryKey: ["roleOnboardingOptions", selectedRoleId, selectedPolicyBranchIds.join(",")],
    queryFn: () => getRoleOnboardingOptions(Number(selectedRoleId), selectedPolicyBranchIds),
    enabled: Boolean(selectedRoleId),
    staleTime: 1000 * 60 * 2,
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === selectedRoleId ? previousData : undefined,
  });
  const policyOptions = policyQuery.data;
  const policy: OnboardingPolicy | null | undefined = policyOptions?.policy;
  const reportingLoading = Boolean(reportingLabelFor(policy)) && policyQuery.isPlaceholderData;

  useEffect(() => {
    if (reportingLoading || !reportingLabelFor(policy) || policyOptions?.reporting_candidates.length !== 1) return;
    if (form.getValues("reporting_to")) return;
    form.setValue("reporting_to", String(policyOptions.reporting_candidates[0].user_id), { shouldValidate: true });
  }, [form, policy, policyOptions, reportingLoading]);

  const filteredSubmodules = useMemo(() => {
    if (!selectedBranchId) return submodules;
    const branch = branches.find((b) => String(b.id) === selectedBranchId);
    if (!branch) return submodules;
    const branchSubmoduleIds = new Set(branch.submodules.map((s) => s.id));
    return submodules.filter((s) => branchSubmoduleIds.has(s.id));
  }, [selectedBranchId, branches, submodules]);

  const mutation = useMutation({
    mutationFn: createOnboardingUser,
    onSuccess: () => {
      toast.success("User onboarded successfully");
      form.reset();
      onSuccess?.();
    },
    onError: (err: Error) => toast.error(err.message || "Failed to onboard user"),
  });

  const handleSubmit = (values: UserFormValues) => {
    if (!policyOptions || reportingLoading) {
      if (policyQuery.isError) void policyQuery.refetch();
      return;
    }
    if (policy) {
      const branchIds = values.branch_ids.map(Number).filter(Boolean);
      mutation.mutate({
        name: values.name,
        email: values.email,
        phone_number: values.phone_number || undefined,
        role_id: Number(values.role_id),
        branch_ids: policy.branch_selection === "organization" ? undefined : branchIds,
        submodule_ids: policy.submodule_selection === "multiple"
          ? values.submodule_ids.map(Number).filter(Boolean)
          : undefined,
        reporting_to: values.reporting_to ? Number(values.reporting_to) : undefined,
      });
      return;
    }

    mutation.mutate({
      name: values.name,
      email: values.email,
      phone_number: values.phone_number || undefined,
      role_id: Number(values.role_id),
      branch_id: values.branch_id ? Number(values.branch_id) : undefined,
      submodules: values.submodule_id ? [{ submodule_id: Number(values.submodule_id) }] : undefined,
    });
  };

  const focusFirstError = () => {
    requestAnimationFrame(() => {
      const field = formElement.current?.querySelector<HTMLElement>('[data-slot="form-control"][aria-invalid="true"]');
      field?.focus({ preventScroll: true });
      field?.closest('[data-slot="form-item"]')?.scrollIntoView({ block: "nearest" });
    });
  };

  return (
    <Form {...form}>
      <form ref={formElement} noValidate onSubmit={form.handleSubmit(handleSubmit, focusFirstError)} className="space-y-6">
        <p className="text-sm text-muted-foreground"><span className="text-destructive">*</span> Required field</p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel>Name<RequiredMark /></FormLabel><FormControl><Input required placeholder="Full name" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel>Email<RequiredMark /></FormLabel><FormControl><Input required type="email" placeholder="user@example.com" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="phone_number" render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Number</FormLabel>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 select-none text-sm text-muted-foreground">+91</span>
                <FormControl><Input type="tel" inputMode="numeric" placeholder="10-digit number" className="pl-10" {...field} /></FormControl>
              </div>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="role_id" render={({ field }) => (
            <FormItem>
              <FormLabel>Role<RequiredMark /></FormLabel>
              <Select required value={field.value} onValueChange={(value) => {
                field.onChange(value);
                form.setValue("branch_ids", []);
                form.setValue("submodule_ids", []);
                form.setValue("reporting_to", "");
                form.clearErrors(["branch_ids", "reporting_to"]);
              }}>
                 <FormControl><OnboardingSelectTrigger><SelectValue placeholder="Select role" /></OnboardingSelectTrigger></FormControl>
                 <OnboardingSelectContent>
                   {roles.map((role) => <SelectItem key={role.id} value={String(role.id)}>{role.name}</SelectItem>)}
                 </OnboardingSelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />

          {selectedRoleId && !policyOptions ? (
            <p role="status" className="text-sm text-muted-foreground md:col-span-2">
              {policyQuery.isFetching ? "Loading role options…" : "Could not load role options. Select Save to retry."}
            </p>
          ) : policyOptions?.policy ? (
            <PolicyFields form={form} options={policyOptions} reportingLoading={reportingLoading} />
          ) : (
            <>
              <FormField control={form.control} name="branch_id" render={({ field }) => (
                 <FormItem>
                   <FormLabel>Branch</FormLabel>
                   <Select onValueChange={(value) => { field.onChange(value); form.setValue("submodule_id", ""); }} value={field.value}>
                     <FormControl><OnboardingSelectTrigger><SelectValue placeholder="Select branch" /></OnboardingSelectTrigger></FormControl>
                     <OnboardingSelectContent>
                       {branches.map((branch) => <SelectItem key={branch.id} value={String(branch.id)}>{branch.name}</SelectItem>)}
                     </OnboardingSelectContent>
                   </Select>
                   <FormMessage />
                 </FormItem>
              )} />
              <FormField control={form.control} name="submodule_id" render={({ field }) => (
                 <FormItem>
                   <FormLabel>Module</FormLabel>
                   <Select onValueChange={field.onChange} value={field.value}>
                     <FormControl><OnboardingSelectTrigger><SelectValue placeholder="All modules" /></OnboardingSelectTrigger></FormControl>
                     <OnboardingSelectContent>
                       {filteredSubmodules.map((submodule) => <SelectItem key={submodule.id} value={String(submodule.id)}>{submodule.name}</SelectItem>)}
                     </OnboardingSelectContent>
                   </Select>
                   <FormMessage />
                 </FormItem>
              )} />
            </>
          )}
        </div>
        <Button type="submit" loading={mutation.isPending}>Save</Button>
      </form>
    </Form>
  );
};

export default UserForm;
