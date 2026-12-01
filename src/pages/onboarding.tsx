import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  Users,
  GitBranch,
  Check,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getOnboardingSubmodules } from "@/services/queries/getOnboardingSubmodules";
import { getOnboardingBranches } from "@/services/queries/getOnboardingBranches";
import BranchForm from "@/components/page-wise-components/onboarding/branch-form";
import BranchList from "@/components/page-wise-components/onboarding/branch-list";
import UsersTable from "@/components/page-wise-components/onboarding/users-table";

// ─── Compact step pill ────────────────────────────────────────────────────────

type StepStatus = "done" | "active" | "upcoming";

interface CompactStepProps {
  number: number;
  label: string;
  sub: string;
  status: StepStatus;
  doneCls: string;
  activeCls: string;
}

const CompactStep = ({
  number,
  label,
  sub,
  status,
  doneCls,
  activeCls,
}: CompactStepProps) => {
  const isDone = status === "done";
  const isActive = status === "active";
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-sm",
          isDone
            ? doneCls
            : isActive
            ? activeCls
            : "bg-muted text-muted-foreground"
        )}
      >
        {isDone ? <Check className="h-3.5 w-3.5" /> : number}
      </div>
      <div>
        <p
          className={cn(
            "text-xs font-semibold leading-tight",
            isDone || isActive ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {label}
        </p>
        <p className="text-[10px] text-muted-foreground leading-tight">{sub}</p>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const OnboardingPage = () => {
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [hasUsers, setHasUsers] = useState(false);

  const { data: submodules = [], isPending: submodulesPending } = useQuery({
    queryKey: ["onboardingSubmodules"],
    queryFn: getOnboardingSubmodules,
    staleTime: 1000 * 60 * 10,
  });

  const { data: branches = [], isPending: branchesPending } = useQuery({
    queryKey: ["onboardingBranches"],
    queryFn: getOnboardingBranches,
    staleTime: 1000 * 60 * 5,
  });

  const isLoading = submodulesPending || branchesPending;
  const hasBranches = branches.length > 0;

  // Branches is "done" as soon as any branch exists; users "done" when users exist
  const orgStatus: StepStatus = "done";
  const branchStatus: StepStatus = hasBranches ? "done" : "active";
  const userStatus: StepStatus = hasUsers
    ? "done"
    : hasBranches
    ? "active"
    : "upcoming";

  const allDone = branchStatus === "done" && userStatus === "done";
  const showBranchSection = showBranchForm || !hasBranches;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-background to-indigo-50/30 p-6">
      <div className="w-full space-y-6">

        {/* ─ Page header ─ */}
        <div className="space-y-3">
          {/* Title row */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Onboarding</h1>
              <p className="text-muted-foreground text-sm mt-1">
                Complete the setup to get your organization running.
              </p>
            </div>
            <span
              className={cn(
                "hidden md:inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold shrink-0",
                allDone
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-indigo-100 text-indigo-700"
              )}
            >
              {allDone ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Setup complete
                </>
              ) : (
                "In progress"
              )}
            </span>
          </div>

          {/* Compact org info + step progress strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border/60 bg-card px-5 py-3.5 shadow-sm">
            {/* Org mini-info */}
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">Toyota</p>
                <p className="text-xs text-muted-foreground">
                  Automotive
                  {!isLoading && (
                    <>
                      {" "}
                      ·{" "}
                      <span className="text-indigo-600 font-medium">
                        {branches.length} branch{branches.length !== 1 ? "es" : ""}
                      </span>{" "}
                      ·{" "}
                      <span className="text-violet-600 font-medium">
                        {submodules.length} modules
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Step pills */}
            <div className="flex items-center gap-1 flex-wrap">
              <CompactStep
                number={1}
                label="Organisation"
                sub="Profile configured"
                status={orgStatus}
                doneCls="bg-emerald-500 text-white"
                activeCls="bg-emerald-400 text-white ring-2 ring-emerald-200"
              />
              <div
                className={cn(
                  "h-px w-7 mx-1",
                  orgStatus === "done"
                    ? "bg-emerald-400"
                    : "bg-muted-foreground/20"
                )}
              />
              <CompactStep
                number={2}
                label="Branches"
                sub={
                  hasBranches
                    ? `${branches.length} added`
                    : "Not set up yet"
                }
                status={branchStatus}
                doneCls="bg-indigo-500 text-white"
                activeCls="bg-indigo-400 text-white ring-2 ring-indigo-200"
              />
              <div
                className={cn(
                  "h-px w-7 mx-1",
                  branchStatus === "done"
                    ? "bg-indigo-400"
                    : "bg-muted-foreground/20"
                )}
              />
              <CompactStep
                number={3}
                label="Users"
                sub={hasUsers ? "Team enrolled" : "Not enrolled yet"}
                status={userStatus}
                doneCls="bg-violet-500 text-white"
                activeCls="bg-violet-400 text-white ring-2 ring-violet-200"
              />
            </div>
          </div>
        </div>

        {/* ─ Branches card ─ */}
        <Card className="border-0 shadow-md overflow-hidden">
          <div className="h-1 bg-indigo-500" />
          <CardHeader className="pb-3 pt-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
                    hasBranches ? "bg-indigo-100" : "bg-muted"
                  )}
                >
                  {hasBranches ? (
                    <CheckCircle2 className="h-5 w-5 text-indigo-600" />
                  ) : (
                    <GitBranch className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <CardTitle
                    className={cn(
                      "text-base",
                      hasBranches ? "text-indigo-900" : ""
                    )}
                  >
                    Branches
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    {hasBranches
                      ? `${branches.length} branch${
                          branches.length > 1 ? "es" : ""
                        } configured`
                      : "Add your first branch to continue"}
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hasBranches && (
                  <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-100 text-indigo-700 px-3 py-1 text-xs font-semibold gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {branches.length} added
                  </span>
                )}
                {hasBranches && !showBranchForm && (
                  <Button
                    size="sm"
                    className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
                    onClick={() => setShowBranchForm(true)}
                  >
                    + Add Branch
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5 space-y-5">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            ) : (
              <>
                {showBranchSection && (
                  <BranchForm
                    submodules={submodules}
                    onSuccess={() => setShowBranchForm(false)}
                    onCancel={
                      hasBranches ? () => setShowBranchForm(false) : undefined
                    }
                  />
                )}
                {hasBranches && <BranchList branches={branches} />}
              </>
            )}
          </CardContent>
        </Card>

        {/* ─ Users card ─ */}
        {hasBranches && (
          <Card className="border-0 shadow-md overflow-hidden">
            <div className="h-1 bg-violet-500" />
            <CardHeader className="pb-3 pt-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
                    hasUsers ? "bg-violet-100" : "bg-muted"
                  )}
                >
                  {hasUsers ? (
                    <CheckCircle2 className="h-5 w-5 text-violet-600" />
                  ) : (
                    <Users className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <CardTitle
                    className={cn(
                      "text-base",
                      hasUsers ? "text-violet-900" : ""
                    )}
                  >
                    Users
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Enroll team members for each branch
                  </CardDescription>
                </div>
                {hasUsers && (
                  <span className="hidden sm:inline-flex items-center rounded-full bg-violet-100 text-violet-700 px-3 py-1 text-xs font-semibold gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </span>
                )}
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="pt-5">
              <UsersTable
                branches={branches}
                submodules={submodules}
                onUserAdded={() => setHasUsers(true)}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default OnboardingPage;
