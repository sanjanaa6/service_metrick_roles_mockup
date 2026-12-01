import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Coins,
  GitBranch,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

import { useCapabilityAccess } from "@/authorization/capability-context";
import type { ProductScreenKey } from "@/authorization/capability-contract";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import IncentiveConfigPage from "./incentive-config";
import LeadRulesPage from "./lead-rules";
import RoleManagementPage from "./role-management";

export type ConfigurationSectionKey = "roles" | "incentives" | "lead-rules";

type ConfigurationSection = {
  key: ConfigurationSectionKey;
  screen: ProductScreenKey;
  title: string;
  shortDescription: string;
  description: string;
  scopes: ("Organization" | "Branch")[];
  icon: LucideIcon;
  content: React.ReactNode;
};

const sections: ConfigurationSection[] = [
  {
    key: "roles",
    screen: "role-management",
    title: "Roles & access",
    shortDescription: "Permissions and onboarding policies",
    description:
      "Create organization roles, control page and platform access, and define each role's onboarding policy.",
    scopes: ["Organization"],
    icon: ShieldCheck,
    content: <RoleManagementPage embedded />,
  },
  {
    key: "incentives",
    screen: "incentive-config",
    title: "Incentive plans",
    shortDescription: "Rates, schedules and branch availability",
    description:
      "Manage organization-wide incentive rates and payout schedules, then control availability for individual branches.",
    scopes: ["Organization", "Branch"],
    icon: Coins,
    content: <IncentiveConfigPage embedded />,
  },
  {
    key: "lead-rules",
    screen: "lead-rules",
    title: "Lead rules",
    shortDescription: "Defaults, branch exceptions and history",
    description:
      "Set organization defaults for duplicate, hot and live lead windows, with explicit branch-level exceptions.",
    scopes: ["Organization", "Branch"],
    icon: SlidersHorizontal,
    content: <LeadRulesPage embedded />,
  },
];

const ScopeBadge = ({ scope }: { scope: "Organization" | "Branch" }) => {
  const Icon = scope === "Organization" ? Building2 : GitBranch;

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      <Icon className="size-3" aria-hidden="true" />
      {scope}
    </span>
  );
};

const AccessState = ({
  state,
  onRetry,
}: {
  state: "loading" | "denied" | "error";
  onRetry: () => void;
}) => (
  <div className="min-h-[24rem] bg-gradient-to-br from-slate-50 via-background to-indigo-50/30 p-4 sm:p-6">
    <div className="mx-auto flex min-h-[20rem] max-w-7xl items-center justify-center">
      {state === "loading" ? (
        <Card className="w-full max-w-md border-border/70 shadow-sm" role="status">
          <CardHeader>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-full" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      ) : (
        <Card className="w-full max-w-md border-border/70 text-center shadow-sm" role="alert">
          <CardHeader>
            <CardTitle>{state === "denied" ? "Configuration access denied" : "Access could not be verified"}</CardTitle>
            <CardDescription>
              {state === "denied"
                ? "You do not have permission to view any configuration area."
                : "Your permissions could not be loaded. Please try again."}
            </CardDescription>
          </CardHeader>
          {state === "error" ? (
            <CardContent>
              <Button type="button" onClick={onRetry}>Retry</Button>
            </CardContent>
          ) : null}
        </Card>
      )}
    </div>
  </div>
);

export default function ConfigurationPanelPage() {
  const { getAccess, refresh } = useCapabilityAccess();
  const [searchParams, setSearchParams] = useSearchParams();
  const accessibleSections = sections.filter(
    (section) => getAccess(section.screen, { forceEnforcement: true }).status === "allowed",
  );
  const statuses = sections.map(
    (section) => getAccess(section.screen, { forceEnforcement: true }).status,
  );
  const requestedSection = searchParams.get("section");
  const activeSection =
    accessibleSections.find((section) => section.key === requestedSection) ?? accessibleSections[0];

  useEffect(() => {
    if (!activeSection || requestedSection === activeSection.key) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("section", activeSection.key);
    setSearchParams(nextParams, { replace: true });
  }, [activeSection, requestedSection, searchParams, setSearchParams]);

  if (!activeSection) {
    if (statuses.includes("loading")) {
      return <AccessState state="loading" onRetry={() => void refresh()} />;
    }

    if (statuses.includes("error")) {
      return <AccessState state="error" onRetry={() => void refresh()} />;
    }

    return <AccessState state="denied" onRetry={() => void refresh()} />;
  }

  const selectSection = (key: ConfigurationSectionKey) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("section", key);
    setSearchParams(nextParams);
  };

  return (
    <div className="min-h-screen min-w-0 bg-background p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-[96rem] space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-card text-indigo-700 shadow-sm dark:text-indigo-300">
              <Settings2 className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Administration / Settings</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Configuration</h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                Manage roles, incentive plans and lead rules for your organization.
              </p>
            </div>
          </div>
          <span className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            {accessibleSections.length} of {sections.length} areas available
          </span>
        </header>

        <div className="min-w-0 space-y-6">
          <nav aria-label="Configuration sections" className="min-w-0">
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {accessibleSections.map((section) => {
                const Icon = section.icon;
                const active = section.key === activeSection.key;

                return (
                  <button
                    key={section.key}
                    type="button"
                    onClick={() => selectSection(section.key)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex min-w-0 items-start gap-3 rounded-xl border p-4 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      active
                        ? "border-indigo-300 bg-indigo-50/70 text-foreground dark:border-indigo-700 dark:bg-indigo-950/30"
                        : "border-border/70 bg-card hover:border-indigo-300 hover:bg-muted/30 dark:hover:border-indigo-700",
                    )}
                  >
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background", active ? "text-indigo-700 dark:text-indigo-300" : "text-muted-foreground")}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{section.title}</span>
                      <span className="mt-1 block text-xs leading-5 text-muted-foreground">{section.shortDescription}</span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        {section.scopes.map((scope) => <ScopeBadge key={scope} scope={scope} />)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          <section aria-labelledby="configuration-section-title" className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
              <div className="min-w-0">
                <h2 id="configuration-section-title" className="text-xl font-semibold tracking-tight">{activeSection.title}</h2>
                <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">{activeSection.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeSection.scopes.map((scope) => <ScopeBadge key={scope} scope={scope} />)}
              </div>
            </div>
            {activeSection.key === "lead-rules" ? (
              <div className="grid gap-3 rounded-xl border bg-card p-4 text-sm sm:grid-cols-2">
                <p><strong className="block font-semibold">Organization default</strong><span className="text-muted-foreground">Inherited by branches without an override.</span></p>
                <p><strong className="block font-semibold">Branch override</strong><span className="text-muted-foreground">Takes precedence only at the selected branch.</span></p>
              </div>
            ) : activeSection.key === "incentives" ? (
              <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
                <strong className="font-semibold text-foreground">Scope:</strong> Plans and payout schedule are organization-wide. Branch switches control future incentive availability per branch and category.
              </p>
            ) : null}

            {activeSection.content}
          </section>
        </div>
      </div>
    </div>
  );
}
