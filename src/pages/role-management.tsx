import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, LockKeyhole, Pencil, Plus, Power, Save, Search, ShieldCheck, UsersRound } from "lucide-react";
import { toast } from "sonner";
import api from "@/config/axios-instance";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useCapabilityAccess } from "@/authorization/capability-context";
import { CAPABILITY_KEYS } from "@/authorization/capability-contract";
import { getOnboardingRoles } from "@/services/queries/getOnboardingRoles";
import { getOnboardingSubmodules } from "@/services/queries/getOnboardingSubmodules";
import type {
  OnboardingBranchSelection,
  OnboardingPolicyInput,
  OnboardingPolicyKind,
  OnboardingReportingPolicy,
  OnboardingScope,
  OnboardingSubmoduleSelection,
} from "@/types/onboarding-types";
import {
  createRoleConfiguration,
  getRoleConfiguration,
  updateRoleConfiguration,
  type CreateRoleConfigurationInput,
  type ActiveRoleOnboardingPolicy,
  type RoleCapabilityDefinition,
  type RoleConfiguration,
  type RoleConfigurationPlatform,
  type UpdateRoleConfigurationInput,
  getActiveRoleOnboardingPolicies,
  getRoleOnboardingPolicy,
  updateRoleOnboardingPolicy,
  deactivateRoleOnboardingPolicy,
} from "@/services/role-configuration-client";

const platformLabels: Record<RoleConfigurationPlatform, string> = {
  web: "Web console",
  mobile: "Mobile app",
};

const CAPABILITY_COPY: Record<string, { label: string; help: string }> = {
  [CAPABILITY_KEYS.INCENTIVES_PAYOUTS_SELF_APPROVE]: {
    label: "Approve own payout requests",
    help: "Lets this role approve or reject payment requests it submitted itself. Needs the Decide permission too. Every use is recorded in the payout log.",
  },
};
const capabilityLabel = (capability: RoleCapabilityDefinition) =>
  CAPABILITY_COPY[capability.key]?.label ??
  capability.key
    .replace(/^screen\./, "")
    .replace(/\.view$/, "")
    .replace(/[._-]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const defaultOnboardingPolicy: OnboardingPolicyInput = {
  policy_kind: "generic",
  branch_selection: "multiple",
  submodule_selection: "multiple",
  fixed_submodule_id: null,
  reporting_policy: "none",
  onboard_scope: "none",
  contact_edit_scope: "none",
  onboardable_role_ids: [],
};

const contactEditScopeLabels: Record<OnboardingScope, string> = {
  none: "Not allowed",
  own: "Users in own branches only",
  organization: "Any user in the organization",
};

const onboardScopeLabels: Record<OnboardingScope, string> = {
  none: "No policy grant (legacy fallback)",
  own: "Own branches & modules only",
  organization: "Any branch & module",
};

const policyKindLabels: Record<OnboardingPolicyKind, string> = {
  generic: "Generic legacy fallback",
  superadmin: "Organization administrator",
  branch_admin: "Branch administrator",
  module_manager: "Module manager",
  pic: "PIC",
  service_advisor: "Service advisor",
};

const branchSelectionLabels: Record<OnboardingBranchSelection, string> = {
  organization: "Entire organization",
  multiple: "One or more branches",
  single: "Exactly one branch",
};

const submoduleSelectionLabels: Record<OnboardingSubmoduleSelection, string> = {
  all: "All existing submodules",
  multiple: "One or more submodules",
  fixed: "Fixed submodule",
  none: "No submodule",
};

const reportingPolicyLabels: Record<OnboardingReportingPolicy, string> = {
  none: "No automatic reporting manager",
  caller: "Onboarding user (caller)",
  module_manager: "Matching module manager",
  team_lead: "Manager / team lead",
};

const scrollEditorIntoView = (element: HTMLElement) => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(() => {
    element.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  });
};

type RoleEditorProps = {
  configuration: RoleConfiguration;
  isSaving: boolean;
  onSave: (input: UpdateRoleConfigurationInput) => void;
};

const RoleEditor = ({ configuration, isSaving, onSave }: RoleEditorProps) => {
  const [capabilityKeys, setCapabilityKeys] = useState<string[]>(configuration.capability_keys);
  const [platforms, setPlatforms] = useState<RoleConfigurationPlatform[]>(
    configuration.role.allowed_platforms,
  );

  useEffect(() => {
    setCapabilityKeys(configuration.capability_keys);
    setPlatforms(configuration.role.allowed_platforms);
  }, [configuration]);

  const selected = useMemo(() => new Set(capabilityKeys), [capabilityKeys]);
  const screenCapabilities = configuration.available_capabilities.filter(
    (capability) =>
      capability.kind === "screen" &&
      capability.key !== CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN,
  );
  const webScreenCapabilities = screenCapabilities.filter((capability) =>
    capability.supportedPlatforms.includes("web"),
  );
  const mobileScreenCapabilities = screenCapabilities.filter((capability) =>
    capability.supportedPlatforms.includes("mobile"),
  );
  const permissionCapabilities = configuration.available_capabilities.filter(
    (capability) =>
      capability.kind !== "screen" &&
      capability.key !== "platform.web.access" &&
      capability.key !== "platform.mobile.access" &&
      capability.key !== CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN,
  );

  const togglePlatform = (platform: RoleConfigurationPlatform, checked: boolean) => {
    const nextPlatforms = (checked
      ? [...new Set([...platforms, platform])]
      : platforms.filter((value) => value !== platform));
    setPlatforms(nextPlatforms);

    if (!checked) {
      setCapabilityKeys((current) =>
        current.filter((key) => {
          const capability = configuration.available_capabilities.find((entry) => entry.key === key);
          return !capability || capability.supportedPlatforms.length === 0 ||
            capability.supportedPlatforms.some((supportedPlatform) => nextPlatforms.includes(supportedPlatform));
        }),
      );
    }
  };

  const toggleCapability = (key: string, checked: boolean) => {
    setCapabilityKeys((current) =>
      checked ? [...new Set([...current, key])] : current.filter((value) => value !== key),
    );
  };

  const CapabilityCheckbox = ({ capability }: { capability: RoleCapabilityDefinition }) => {
    const platformMissing = capability.supportedPlatforms.length > 0 &&
      !capability.supportedPlatforms.some((platform) => platforms.includes(platform));
    const blocked = configuration.locked || capability.isProtected || !capability.isDelegable || platformMissing;
    const description = platformMissing
      ? `Enable ${capability.supportedPlatforms.map((platform) => platformLabels[platform]).join(" or ")} access`
      : capability.isProtected
      ? "Protected capability"
      : !capability.isDelegable
        ? "Not delegable"
        : CAPABILITY_COPY[capability.key]
          ? CAPABILITY_COPY[capability.key].help
          : capability.action
          ? `${capability.resource} · ${capability.action}`
          : capability.resource;

    return (
      <label
        className={cn(
          "flex min-w-0 items-start gap-3 rounded-lg border p-3 transition-colors",
          blocked ? "cursor-not-allowed bg-muted/40 opacity-70" : "cursor-pointer hover:bg-muted/50",
        )}
      >
        <Checkbox
          checked={selected.has(capability.key)}
          disabled={blocked || isSaving}
          onCheckedChange={(checked) => toggleCapability(capability.key, checked === true)}
          aria-label={`Allow ${capabilityLabel(capability)}`}
        />
        <span className="min-w-0">
          <span className="block text-sm font-medium leading-tight">{capabilityLabel(capability)}</span>
          <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
        </span>
      </label>
    );
  };

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="border-b bg-muted/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              {configuration.role.name}
              {configuration.locked ? <LockKeyhole className="size-4 text-amber-600" /> : null}
            </CardTitle>
            <CardDescription className="mt-1">
              {configuration.locked
                ? "This system Superadmin role retains all permissions to prevent administrator lockout."
                : "Page views and permissions are saved as explicit grants. Current API enforcement remains in compatibility rollout."}
            </CardDescription>
          </div>
          <span className="w-fit rounded-full border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {configuration.source === "legacy" ? "Legacy defaults" : configuration.source === "system" ? "System role" : "Explicit configuration"}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-5">
        {configuration.locked ? (
          <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>System Superadmin access is intentionally locked and cannot be reduced from this screen.</p>
          </div>
        ) : null}

        <section aria-labelledby="platform-access-title">
          <h2 id="platform-access-title" className="text-sm font-semibold">Platform access</h2>
          <p className="mt-1 text-xs text-muted-foreground">Choose where members with this role can sign in.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(Object.keys(platformLabels) as RoleConfigurationPlatform[]).map((platform) => (
              <label
                key={platform}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-3",
                  configuration.locked ? "cursor-not-allowed bg-muted/40" : "cursor-pointer hover:bg-muted/50",
                )}
              >
                <Checkbox
                  checked={platforms.includes(platform)}
                  disabled={configuration.locked || isSaving}
                  onCheckedChange={(checked) => togglePlatform(platform, checked === true)}
                  aria-label={`Allow ${platformLabels[platform]}`}
                />
                <span className="text-sm font-medium">{platformLabels[platform]}</span>
              </label>
            ))}
          </div>
        </section>

        <section aria-labelledby="web-page-title">
          <h2 id="web-page-title" className="text-sm font-semibold">Web pages</h2>
          <p className="mt-1 text-xs text-muted-foreground">Control which web console pages this role may enter.</p>
          <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
            {webScreenCapabilities.map((capability) => <CapabilityCheckbox key={capability.key} capability={capability} />)}
          </div>
        </section>

        <section aria-labelledby="mobile-screen-title">
          <h2 id="mobile-screen-title" className="text-sm font-semibold">Mobile screens</h2>
          <p className="mt-1 text-xs text-muted-foreground">Mobile app screens are managed separately from web page access.</p>
          {mobileScreenCapabilities.length > 0 ? (
            <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
              {mobileScreenCapabilities.map((capability) => <CapabilityCheckbox key={capability.key} capability={capability} />)}
            </div>
          ) : (
            <p className="mt-3 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
              Mobile screen capabilities are not available yet. Deploy the authorization catalog migration to manage them.
            </p>
          )}
        </section>

        <section aria-labelledby="permission-title">
          <h2 id="permission-title" className="text-sm font-semibold">Permissions</h2>
          <p className="mt-1 text-xs text-muted-foreground">Permissions affect configured grants; protected system permissions are never assignable here.</p>
          <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
            {permissionCapabilities.map((capability) => <CapabilityCheckbox key={capability.key} capability={capability} />)}
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{selected.size} grant{selected.size === 1 ? "" : "s"} selected</p>
          <Button
            type="button"
            disabled={configuration.locked || platforms.length === 0}
            loading={isSaving}
            onClick={() => onSave({ allowed_platforms: platforms, capability_keys: capabilityKeys })}
          >
            <Save /> Save role configuration
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const RoleOnboardingPolicyEditor = ({ roleId, roleName }: { roleId: number; roleName: string }) => {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<OnboardingPolicyInput>(defaultOnboardingPolicy);

  const policyQuery = useQuery({
    queryKey: ["role-management", "onboarding-policy", roleId],
    queryFn: () => getRoleOnboardingPolicy(api, roleId),
  });
  const submodulesQuery = useQuery({
    queryKey: ["onboardingSubmodules"],
    queryFn: getOnboardingSubmodules,
    staleTime: 1000 * 60 * 10,
  });

  const rolesQuery = useQuery({
    queryKey: ["role-management", "roles"],
    queryFn: getOnboardingRoles,
  });

  useEffect(() => {
    setDraft(policyQuery.data ? {
      policy_kind: policyQuery.data.policy_kind,
      branch_selection: policyQuery.data.branch_selection,
      submodule_selection: policyQuery.data.submodule_selection,
      fixed_submodule_id: policyQuery.data.fixed_submodule_id,
      reporting_policy: policyQuery.data.reporting_policy,
      onboard_scope: policyQuery.data.onboard_scope ?? "none",
      contact_edit_scope: policyQuery.data.contact_edit_scope ?? "none",
      onboardable_role_ids: policyQuery.data.onboardable_role_ids ?? [],
    } : defaultOnboardingPolicy);
  }, [policyQuery.data]);

  const saveMutation = useMutation({
    mutationFn: ({ roleId: targetRoleId, input }: { roleId: number; input: OnboardingPolicyInput }) =>
      updateRoleOnboardingPolicy(api, targetRoleId, input),
    onSuccess: async (_, variables) => {
      toast.success(`Onboarding policy saved for ${roleName}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["role-management", "onboarding-policy", variables.roleId] }),
        queryClient.invalidateQueries({ queryKey: ["role-management", "active-onboarding-policies"] }),
      ]);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save onboarding policy"),
  });

  const updateDraft = <K extends keyof OnboardingPolicyInput>(key: K, value: OnboardingPolicyInput[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const fixedSubmoduleRequired = draft.submodule_selection === "fixed";

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="border-b bg-muted/20">
        <CardTitle className="text-lg">Onboarding policy for {roleName}</CardTitle>
        <CardDescription>
          Configure onboarding scope and reporting rules for new users or users explicitly edited with this role.
          Roles without an active policy keep the legacy onboarding fallback.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 p-5">
        {policyQuery.isPending ? <Skeleton className="h-10 w-full" /> : null}
        {policyQuery.isError ? (
          <p className="text-sm text-destructive" role="alert">Onboarding policy could not be loaded.</p>
        ) : null}
        {!policyQuery.isPending && !policyQuery.isError ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium">
                Policy type
                <Select
                  value={draft.policy_kind}
                  onValueChange={(value) => updateDraft("policy_kind", value as OnboardingPolicyKind)}
                  disabled={saveMutation.isPending}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(policyKindLabels) as OnboardingPolicyKind[]).map((value) => (
                      <SelectItem key={value} value={value}>{policyKindLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Branch selection
                <Select
                  value={draft.branch_selection}
                  onValueChange={(value) => updateDraft("branch_selection", value as OnboardingBranchSelection)}
                  disabled={saveMutation.isPending}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(branchSelectionLabels) as OnboardingBranchSelection[]).map((value) => (
                      <SelectItem key={value} value={value}>{branchSelectionLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Submodule selection
                <Select
                  value={draft.submodule_selection}
                  onValueChange={(value) => {
                    const selection = value as OnboardingSubmoduleSelection;
                    updateDraft("submodule_selection", selection);
                    if (selection !== "fixed") updateDraft("fixed_submodule_id", null);
                  }}
                  disabled={saveMutation.isPending}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(submoduleSelectionLabels) as OnboardingSubmoduleSelection[]).map((value) => (
                      <SelectItem key={value} value={value}>{submoduleSelectionLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Reporting rule
                <Select
                  value={draft.reporting_policy}
                  onValueChange={(value) => updateDraft("reporting_policy", value as OnboardingReportingPolicy)}
                  disabled={saveMutation.isPending}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(reportingPolicyLabels) as OnboardingReportingPolicy[]).map((value) => (
                      <SelectItem key={value} value={value}>{reportingPolicyLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            </div>

            <div className="grid gap-4 border-t pt-4">
              <label className="grid max-w-md gap-2 text-sm font-medium">
                Who this role can onboard
                <Select
                  value={draft.onboard_scope}
                  onValueChange={(value) => {
                    const scope = value as OnboardingScope;
                    updateDraft("onboard_scope", scope);
                    if (scope === "none") updateDraft("onboardable_role_ids", []);
                  }}
                  disabled={saveMutation.isPending}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(onboardScopeLabels) as OnboardingScope[]).map((value) => (
                      <SelectItem key={value} value={value}>{onboardScopeLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid max-w-md gap-2 text-sm font-medium">
                Can edit user email / phone
                <Select
                  value={draft.contact_edit_scope}
                  onValueChange={(value) => updateDraft("contact_edit_scope", value as OnboardingScope)}
                  disabled={saveMutation.isPending}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(contactEditScopeLabels) as OnboardingScope[]).map((value) => (
                      <SelectItem key={value} value={value}>{contactEditScopeLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              {draft.onboard_scope !== "none" ? (
                <div className="grid gap-2">
                  <p className="text-sm font-medium">Roles it may onboard</p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {(rolesQuery.data ?? []).map((role) => (
                      <label key={role.id} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50">
                        <Checkbox
                          checked={draft.onboardable_role_ids.includes(role.id)}
                          disabled={saveMutation.isPending}
                          onCheckedChange={(checked) =>
                            updateDraft(
                              "onboardable_role_ids",
                              checked === true
                                ? [...draft.onboardable_role_ids, role.id]
                                : draft.onboardable_role_ids.filter((id) => id !== role.id),
                            )}
                          aria-label={`Allow onboarding ${role.name}`}
                        />
                        <span className="text-sm">{role.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {fixedSubmoduleRequired ? (
              <label className="grid max-w-md gap-2 text-sm font-medium">
                Fixed submodule
                <Select
                  value={draft.fixed_submodule_id ? String(draft.fixed_submodule_id) : undefined}
                  onValueChange={(value) => updateDraft("fixed_submodule_id", Number(value))}
                  disabled={saveMutation.isPending || submodulesQuery.isPending}
                >
                  <SelectTrigger><SelectValue placeholder="Select a fixed submodule" /></SelectTrigger>
                  <SelectContent>
                    {(submodulesQuery.data ?? []).map((submodule) => (
                      <SelectItem key={submodule.id} value={String(submodule.id)}>
                        {submodule.name}{submodule.module ? ` · ${submodule.module.name}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            ) : null}

            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {policyQuery.data ? "Active policy metadata is configured for this role." : "No active policy yet; onboarding uses the generic fallback."}
              </p>
              <Button
                type="button"
                loading={saveMutation.isPending}
                disabled={
                  policyQuery.isPending ||
                  policyQuery.isError ||
                  (fixedSubmoduleRequired && draft.fixed_submodule_id === null)
                }
                onClick={() => saveMutation.mutate({ roleId, input: draft })}
              >
                <Save /> {policyQuery.data ? "Save onboarding policy" : "Activate onboarding policy"}
              </Button>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
};

const ActiveOnboardingPolicies = ({
  selectedRoleId,
  onSelectRole,
}: {
  selectedRoleId: number | null;
  onSelectRole: (roleId: number) => void;
}) => {
  const queryClient = useQueryClient();
  const [policyToDeactivate, setPolicyToDeactivate] = useState<ActiveRoleOnboardingPolicy | null>(null);
  const policiesQuery = useQuery({
    queryKey: ["role-management", "active-onboarding-policies"],
    queryFn: () => getActiveRoleOnboardingPolicies(api),
  });
  const deactivateMutation = useMutation({
    mutationFn: (roleId: number) => deactivateRoleOnboardingPolicy(api, roleId),
    onSuccess: async (_, roleId) => {
      setPolicyToDeactivate(null);
      toast.success("Onboarding policy deactivated");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["role-management", "active-onboarding-policies"] }),
        queryClient.invalidateQueries({ queryKey: ["role-management", "onboarding-policy", roleId] }),
      ]);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not deactivate onboarding policy"),
  });

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="border-b bg-muted/20">
        <CardTitle className="text-lg">Active onboarding policies</CardTitle>
        <CardDescription>
          Every active role-specific policy in this organization. Edit one to load it into the policy editor, or deactivate it to use the legacy fallback.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5">
        {policiesQuery.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : null}
        {policiesQuery.isError ? (
          <p className="text-sm text-destructive" role="alert">Active onboarding policies could not be loaded.</p>
        ) : null}
        {!policiesQuery.isPending && !policiesQuery.isError && policiesQuery.data.length === 0 ? (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            No active onboarding policies are configured for this organization.
          </p>
        ) : null}
        {!policiesQuery.isPending && !policiesQuery.isError && policiesQuery.data.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,29rem),1fr))] gap-3">
             {policiesQuery.data.map((policy) => (
              <div
                key={policy.role_id}
                className={cn(
                  "min-w-0 rounded-lg border p-4 text-left transition-colors",
                  selectedRoleId === policy.role_id ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                )}
              >
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <span className="block break-words font-medium">{policy.role.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{policyKindLabels[policy.policy_kind]}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="min-h-11"
                      onClick={() => onSelectRole(policy.role_id)}
                      aria-label={`Edit onboarding policy for ${policy.role.name}`}
                    >
                      <Pencil /> Edit
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="min-h-11 min-w-11"
                      onClick={() => setPolicyToDeactivate(policy)}
                      aria-label={`Deactivate onboarding policy for ${policy.role.name}`}
                      title="Deactivate policy"
                    >
                      <Power />
                    </Button>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-x-4 gap-y-3 text-xs text-muted-foreground">
                  <div className="min-w-0">
                    <dt className="font-medium text-foreground/70">Branches</dt>
                    <dd className="mt-0.5 break-words leading-4">{branchSelectionLabels[policy.branch_selection]}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium text-foreground/70">Submodules</dt>
                    <dd className="mt-0.5 break-words leading-4">
                      {policy.submodule_selection === "fixed" && policy.fixed_submodule
                        ? policy.fixed_submodule.name
                        : submoduleSelectionLabels[policy.submodule_selection]}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium text-foreground/70">Reporting</dt>
                    <dd className="mt-0.5 break-words leading-4">{reportingPolicyLabels[policy.reporting_policy]}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium text-foreground/70">Can onboard</dt>
                    <dd className="mt-0.5 break-words leading-4">
                      {policy.onboard_scope === "none"
                        ? "Nobody (legacy)"
                        : `${policy.onboardable_role_ids.length} role(s) · ${onboardScopeLabels[policy.onboard_scope]}`}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium text-foreground/70">Edit contact</dt>
                    <dd className="mt-0.5 break-words leading-4">{contactEditScopeLabels[policy.contact_edit_scope ?? "none"]}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
      <Dialog
        open={policyToDeactivate !== null}
        onOpenChange={(open) => {
          if (!open && !deactivateMutation.isPending) setPolicyToDeactivate(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate onboarding policy?</DialogTitle>
            <DialogDescription>
              New users assigned to {policyToDeactivate?.role.name} will use the legacy onboarding fallback until a policy is saved again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPolicyToDeactivate(null)}
              disabled={deactivateMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={deactivateMutation.isPending}
              onClick={() => {
                if (policyToDeactivate) deactivateMutation.mutate(policyToDeactivate.role_id);
              }}
            >
              Deactivate policy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

const CreateRoleDialog = ({
  open,
  onOpenChange,
  isCreating,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isCreating: boolean;
  onCreate: (input: CreateRoleConfigurationInput) => void;
}) => {
  const [name, setName] = useState("");

  const submit = () => {
    if (!name.trim()) {
      toast.error("Enter a role name");
      return;
    }
    onCreate({
      name: name.trim(),
      hierarchy_level: 0, // API requires it; not user-facing
      allowed_platforms: ["web"],
      capability_keys: [],
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create role</DialogTitle>
          <DialogDescription>Create a custom role, then configure its pages and permissions.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <label className="grid gap-2 text-sm font-medium" htmlFor="new-role-name">
            Role name
            <Input id="new-role-name" value={name} onChange={(event) => setName(event.target.value)} autoFocus />
          </label>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isCreating}>Cancel</Button>
          <Button type="button" onClick={submit} loading={isCreating}>Create role</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const RoleManagementPage = ({ embedded = false }: { embedded?: boolean } = {}) => {
  const queryClient = useQueryClient();
  const { refresh: refreshCapabilities } = useCapabilityAccess();
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [roleSearch, setRoleSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const editorSectionRef = useRef<HTMLDivElement>(null);
  const shouldScrollToEditorRef = useRef(false);
  const rolesQuery = useQuery({
    queryKey: ["role-management", "roles"],
    queryFn: getOnboardingRoles,
  });

  useEffect(() => {
    if (selectedRoleId === null && rolesQuery.data?.[0]) {
      setSelectedRoleId(rolesQuery.data[0].id);
    }
  }, [rolesQuery.data, selectedRoleId]);

  const configurationQuery = useQuery({
    queryKey: ["role-management", "configuration", selectedRoleId],
    queryFn: () => {
      if (selectedRoleId === null) throw new Error("Select a role before loading its configuration");
      return getRoleConfiguration(api, selectedRoleId);
    },
    enabled: selectedRoleId !== null,
  });

  const invalidateRoleData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["role-management", "roles"] }),
      queryClient.invalidateQueries({ queryKey: ["role-management", "configuration"] }),
      refreshCapabilities(),
    ]);
  };

  const updateMutation = useMutation({
    mutationFn: (input: UpdateRoleConfigurationInput) => {
      if (selectedRoleId === null) throw new Error("Select a role before saving its configuration");
      return updateRoleConfiguration(api, selectedRoleId, input);
    },
    onSuccess: async () => {
      toast.success("Role configuration saved");
      await invalidateRoleData();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save role configuration"),
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateRoleConfigurationInput) => createRoleConfiguration(api, input),
    onSuccess: async (configuration) => {
      setSelectedRoleId(configuration.role.id);
      setCreateOpen(false);
      toast.success("Role created. Configure its access before assigning it.");
      await invalidateRoleData();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not create role"),
  });

  const selectedRole = rolesQuery.data?.find((role) => role.id === selectedRoleId);
  const visibleRoles = rolesQuery.data?.filter((role) => role.name.toLowerCase().includes(roleSearch.trim().toLowerCase())) ?? [];
  const PageContainer = embedded ? "div" : "main";

  const selectRole = (roleId: number) => {
    shouldScrollToEditorRef.current = true;
    setSelectedRoleId(roleId);
    if (selectedRoleId === roleId && editorSectionRef.current) {
      shouldScrollToEditorRef.current = false;
      scrollEditorIntoView(editorSectionRef.current);
    }
  };

  useEffect(() => {
    if (!shouldScrollToEditorRef.current || !selectedRole || !configurationQuery.data) return;

    const editorSection = editorSectionRef.current;
    if (!editorSection) return;

    shouldScrollToEditorRef.current = false;
    scrollEditorIntoView(editorSection);
  }, [configurationQuery.data, selectedRole, selectedRoleId]);

  return (
    <PageContainer className={embedded ? "min-w-0 space-y-6" : "min-h-screen bg-gradient-to-br from-slate-50 via-background to-indigo-50/30 p-4 sm:p-6"}>
      <div className={embedded ? "min-w-0 space-y-6" : "mx-auto w-full max-w-7xl space-y-6"}>
        {!embedded && <header className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Role management</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Create organization roles and configure their page access and permissions.</p>
            </div>
          </div>
          <Button type="button" onClick={() => setCreateOpen(true)}><Plus /> Create role</Button>
        </header>}

        {embedded ? (
          <div className="flex justify-end">
            <Button type="button" onClick={() => setCreateOpen(true)}><Plus /> Create role</Button>
          </div>
        ) : null}

        <div className="grid min-w-0 gap-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
          <Card className="h-fit min-w-0 border-border/70 shadow-sm xl:sticky xl:top-4">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base"><UsersRound className="size-4" /> Organization roles</CardTitle>
              <CardDescription>{rolesQuery.data?.length ?? 0} roles · select one to configure access.</CardDescription>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input className="pl-9" value={roleSearch} onChange={(event) => setRoleSearch(event.target.value)} placeholder="Find a role" aria-label="Find a role" />
              </div>
            </CardHeader>
            <CardContent className="max-h-64 space-y-2 overflow-y-auto xl:max-h-[calc(100vh-14rem)]">
              {rolesQuery.isPending ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />) : null}
              {rolesQuery.isError ? <p className="text-sm text-destructive">Roles could not be loaded.</p> : null}
              {!rolesQuery.isPending && !rolesQuery.isError && visibleRoles.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No matching roles.</p>
              ) : null}
              {visibleRoles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => selectRole(role.id)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selectedRoleId === role.id ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted/60",
                  )}
                  aria-pressed={selectedRoleId === role.id}
                >
                  <span className="truncate">{role.name}</span>
                  {selectedRoleId === role.id ? <Check className="size-4 shrink-0" aria-hidden="true" /> : null}
                </button>
              ))}
            </CardContent>
          </Card>

          <section aria-live="polite" className="min-w-0">
            <div className="min-w-0 space-y-6">
              {selectedRole ? (
                <div className="sticky top-2 z-10 flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-background/95 px-4 py-3 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Editing role
                    </p>
                    <p className="truncate text-sm font-semibold text-foreground">{selectedRole.name}</p>
                  </div>
                  <span className="hidden shrink-0 rounded-full border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground sm:inline-flex">
                    Role-specific onboarding policy
                  </span>
                </div>
              ) : null}
              {configurationQuery.isPending ? <Card className="p-6"><Skeleton className="h-6 w-48" /><Skeleton className="mt-6 h-48 w-full" /></Card> : null}
              {configurationQuery.isError ? (
                <Card className="border-destructive/40 p-6" role="alert">
                  <CardTitle className="text-base">Role configuration is unavailable</CardTitle>
                  <CardDescription className="mt-2">The protected role-configuration service could not be reached. Ensure the additive authorization foundation has been deployed before editing permissions.</CardDescription>
                </Card>
              ) : null}
              {configurationQuery.data ? (
                <div ref={editorSectionRef} className="scroll-mt-24 space-y-6">
                  <RoleEditor
                    configuration={configurationQuery.data}
                    isSaving={updateMutation.isPending}
                    onSave={(input) => updateMutation.mutate(input)}
                  />
                  {selectedRole ? (
                    <RoleOnboardingPolicyEditor
                      key={selectedRole.id}
                      roleId={selectedRole.id}
                      roleName={selectedRole.name}
                    />
                  ) : null}
                </div>
              ) : null}
              <ActiveOnboardingPolicies
                selectedRoleId={selectedRoleId}
                onSelectRole={selectRole}
              />
            </div>
          </section>
        </div>
      </div>
      <CreateRoleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        isCreating={createMutation.isPending}
        onCreate={(input) => createMutation.mutate(input)}
      />
    </PageContainer>
  );
};

export default RoleManagementPage;
