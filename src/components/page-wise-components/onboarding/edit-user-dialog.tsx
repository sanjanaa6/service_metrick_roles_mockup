import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UpdateOnboardingUserPayload } from "@/services/mutations/updateOnboardingUser";
import { getRoleOnboardingOptions } from "@/services/queries/getRoleOnboardingOptions";
import type { BranchUser, OnboardingBranch, OnboardingRole } from "@/types/onboarding-types";

const detailsSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().toLowerCase().min(1, "Email is required.").email("Enter a valid email address."),
  phone: z.string().trim(),
});
type Details = z.infer<typeof detailsSchema>;
type FieldErrors = Partial<Record<keyof Details | "role" | "branches" | "reporting", string>>;

interface Props {
  user: BranchUser;
  roles: OnboardingRole[];
  branches: OnboardingBranch[];
  onSave: (payload: UpdateOnboardingUserPayload) => Promise<unknown>;
  onClose: () => void;
  returnFocus: () => void;
}

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-ring";
const fields = [
  { key: "name", label: "Name", autoComplete: "name", type: "text" },
  { key: "email", label: "Email", autoComplete: "email", type: "email" },
  { key: "phone", label: "Mobile number", autoComplete: "tel-national", type: "tel" },
] as const;

export function EditUserDialog({ user, roles, branches, onSave, onClose, returnFocus }: Props) {
  const originalRole = String(user.role?.id ?? "");
  const originalBranches = user.branch_ids ?? [];
  const originalPhone = (user.phone_number ?? "").trim().replace(/^\+91(?=\d{10}$)/, "");
  const originalActive = user.is_active !== false;
  const [details, setDetails] = useState({
    name: user.name, email: user.email, phone: originalPhone,
  });
  const [role, setRole] = useState(originalRole);
  const [branchIds, setBranchIds] = useState(originalBranches);
  const [reporting, setReporting] = useState(String(user.reporting_to?.id ?? ""));
  const [active, setActive] = useState(originalActive);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const roleChanged = role !== originalRole;
  const options = useQuery({
    queryKey: ["roleOnboardingOptions", role, [...branchIds].sort((a, b) => a - b).join(",")],
    queryFn: () => getRoleOnboardingOptions(Number(role), branchIds),
    enabled: Boolean(role),
    staleTime: 120_000,
  });
  const policy = options.data?.policy;
  const organizationWide = policy?.branch_selection === "organization";
  const singleBranch = policy?.branch_selection === "single";
  const availableBranches = options.data?.branches ?? branches;
  const branchChoices = [
    ...availableBranches,
    ...originalBranches.filter((id) => !availableBranches.some((branch) => branch.id === id))
      .map((id) => branches.find((branch) => branch.id === id) ?? { id, name: `Branch #${id}`, submodules: [] }),
  ];
  const originalReporting = String(user.reporting_to?.id ?? "");
  const branchChanged = branchIds.length !== originalBranches.length ||
    branchIds.some((id) => !originalBranches.includes(id));
  const changingScope = roleChanged || branchChanged;
  const hasReportingPolicy =
    policy?.reporting_policy === "team_lead" || policy?.reporting_policy === "module_manager";
  const needsReporting = hasReportingPolicy;
  const reportingCandidates = (options.data?.reporting_candidates ?? [])
    .filter((candidate) => String(candidate.user_id) !== String(user.user_id));
  const reportingId =
    reporting ||
    (reportingCandidates.length === 1 ? String(reportingCandidates[0].user_id) : "");
  const reportingChanged = reportingId !== originalReporting;
  const roleChoices = user.role && !roles.some(({ id }) => id === user.role?.id)
    ? [user.role, ...roles] : roles;
  const deactivationOnly = !originalRole && !role && originalActive && !active &&
    !branchChanged && details.name.trim() === user.name.trim() &&
    details.email.trim().toLowerCase() === user.email.trim().toLowerCase() &&
    details.phone.trim() === originalPhone;

  const save = async (payload: UpdateOnboardingUserPayload) => {
    setSaving(true);
    try {
      await onSave(payload);
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not update user.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaveError("");
    if (deactivationOnly) {
      setFieldErrors({});
      await save({ is_active: false });
      return;
    }
    const errors: FieldErrors = {};
    // An existing legacy number should not block an unrelated edit, such as deactivation.
    const parsed = detailsSchema.refine(
      ({ phone }) => phone === originalPhone || !phone || /^\d{10}$/.test(phone),
      { path: ["phone"], message: "Enter a 10-digit mobile number." },
    ).safeParse(details);
    if (!parsed.success) {
      for (const key of ["name", "email", "phone"] as const) {
        errors[key] = parsed.error.flatten().fieldErrors[key]?.[0];
      }
    }
    if (!role) errors.role = "Select a role";
    if (singleBranch && changingScope && branchIds.length !== 1) {
      errors.branches = "Select one branch for this role.";
    }
    if (needsReporting && !reportingCandidates.some(({ user_id }) => String(user_id) === reportingId)) {
      errors.reporting = reportingCandidates.length
        ? "Select a reporting manager."
        : "No reporting manager is available for this branch.";
    }
    setFieldErrors(errors);
    if (!parsed.success || errors.role || errors.branches || errors.reporting) {
      const first = Object.entries(errors).find(([, value]) => value)?.[0];
      if (first) document.getElementById(`edit-user-${first}`)?.focus();
      return;
    }
    if (role && changingScope && !options.data) {
      setSaveError("Branch and reporting options are unavailable. Try again or undo your assignment changes.");
      return;
    }

    const { name, email, phone } = parsed.data;
    const payload: UpdateOnboardingUserPayload = {
      ...(name !== user.name && { name }),
      ...(email !== user.email.trim().toLowerCase() && { email }),
      ...(phone !== originalPhone && { phone_number: phone || null }),
      ...(active !== originalActive && { is_active: active }),
      ...(roleChanged && { role_id: Number(role) }),
      ...(branchChanged && !organizationWide && { branch_ids: branchIds }),
      ...(needsReporting && (changingScope || reportingChanged) && { reporting_to_id: Number(reportingId) }),
    };
    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }
    await save(payload);
  };

  const updateBranches = (ids: number[]) => {
    setBranchIds(ids);
    setReporting("");
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        showCloseButton={!saving}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit user</DialogTitle>
          <DialogDescription>Update this team member’s profile, access, and sign-in status.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ key, label, autoComplete, type }) => (
              <div className="space-y-1.5" key={key}>
                <Label htmlFor={`edit-user-${key}`}>{label}</Label>
                <Input
                  id={`edit-user-${key}`}
                  type={type}
                  required={key !== "phone"}
                  inputMode={key === "phone" ? "numeric" : undefined}
                  autoComplete={autoComplete}
                  value={details[key]}
                  onChange={(event) => setDetails({ ...details, [key]: event.target.value })}
                  aria-invalid={Boolean(fieldErrors[key])}
                  aria-describedby={fieldErrors[key] ? `edit-user-${key}-error` : undefined}
                />
                {fieldErrors[key] && <p className="text-sm text-destructive" id={`edit-user-${key}-error`}>{fieldErrors[key]}</p>}
              </div>
            ))}
            <div className="space-y-1.5">
              <Label htmlFor="edit-user-role">Role</Label>
              <select
                id="edit-user-role"
                className={selectClass}
                required={!deactivationOnly}
                value={role}
                aria-invalid={Boolean(fieldErrors.role)}
                aria-describedby={fieldErrors.role ? "edit-user-role-error" : undefined}
                onChange={(event) => {
                  setRole(event.target.value);
                  setReporting(String(user.reporting_to?.id ?? ""));
                }}
              >
                <option value="" disabled>Choose a role</option>
                {roleChoices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
              </select>
              {fieldErrors.role && <p className="text-sm text-destructive" id="edit-user-role-error">{fieldErrors.role}</p>}
              {!originalRole && !role && originalActive && (
                <p className="text-xs text-muted-foreground">
                  You can deactivate this user without assigning a role if you leave the other fields unchanged.
                </p>
              )}
            </div>
            <fieldset className="space-y-2 sm:col-span-2" id="edit-user-branches" tabIndex={-1}
              aria-describedby={fieldErrors.branches ? "edit-user-branches-error" : undefined}>
              <legend className="text-sm font-medium">Branches</legend>
              {organizationWide ? <p className="text-sm text-muted-foreground">All branches (organization-wide)</p>
                : singleBranch ? (
                  <select aria-label="Select branch" className={selectClass} value={branchIds.length === 1 ? branchIds[0] : ""}
                    onChange={(event) => updateBranches(event.target.value ? [Number(event.target.value)] : [])}>
                    <option value="">Select a branch</option>
                    {branchChoices.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                  </select>
                ) : (
                  <div className="max-h-32 space-y-1 overflow-y-auto rounded-md border px-3 py-2">
                    {!branchChoices.length && <p className="text-sm text-muted-foreground">No branches available.</p>}
                    {branchChoices.map((branch) => (
                      <label key={branch.id} className="flex min-h-8 items-center gap-2 text-sm">
                        <input type="checkbox" checked={branchIds.includes(branch.id)} onChange={(event) => {
                          updateBranches(event.target.checked
                            ? [...branchIds, branch.id] : branchIds.filter((id) => id !== branch.id));
                        }} />
                        {branch.name}
                      </label>
                    ))}
                  </div>
                )}
              {!organizationWide && !singleBranch && <p className="text-xs text-muted-foreground">
                {policy?.branch_selection === "multiple"
                  ? "Leave empty to use all branches available for this role."
                  : "Leave empty for organization-wide access if permitted."}
              </p>}
              {fieldErrors.branches && <p className="text-sm text-destructive" id="edit-user-branches-error">{fieldErrors.branches}</p>}
            </fieldset>
            {needsReporting && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-user-reporting">Reporting manager</Label>
                <select id="edit-user-reporting" className={selectClass} value={reportingId}
                  aria-invalid={Boolean(fieldErrors.reporting)}
                  aria-describedby={fieldErrors.reporting ? "edit-user-reporting-error" : undefined}
                  onChange={(event) => setReporting(event.target.value)}>
                  <option value="">Select a reporting manager</option>
                  {reportingCandidates.map((candidate) => (
                    <option key={candidate.user_id} value={candidate.user_id}>{candidate.name}</option>
                  ))}
                </select>
                {fieldErrors.reporting && <p className="text-sm text-destructive" id="edit-user-reporting-error">{fieldErrors.reporting}</p>}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="edit-user-status">Status</Label>
              <select id="edit-user-status" className={selectClass} value={active ? "active" : "inactive"}
                onChange={(event) => setActive(event.target.value === "active")}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            {!active && <p className="self-end text-sm text-muted-foreground">Inactive users can’t sign in.</p>}
          </fieldset>
          {options.isError && (
            <p className="text-sm text-muted-foreground">
              Could not load role options.{" "}
              <button type="button" className="underline" onClick={() => void options.refetch()}>Retry</button>
            </p>
          )}
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving || (Boolean(role) && changingScope && options.isPending)}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
