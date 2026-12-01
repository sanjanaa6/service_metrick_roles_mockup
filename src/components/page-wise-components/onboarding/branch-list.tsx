import { GitBranch } from "lucide-react";
import type { OnboardingBranch } from "@/types/onboarding-types";
import { DASHBOARD_CATEGORY_OPTIONS } from "@/config/dashboard-categories";

// Canonical module order; branches may lack some, unknown names go last A-Z.
const ORDER = DASHBOARD_CATEGORY_OPTIONS.map((o) => o.label.toLowerCase());
const rank = (name: string) => {
  const i = ORDER.indexOf(name.toLowerCase());
  return i === -1 ? ORDER.length : i;
};
const bySubmodule = (a: { name: string }, b: { name: string }) =>
  rank(a.name) - rank(b.name) || a.name.localeCompare(b.name);

interface BranchListProps {
  branches: OnboardingBranch[];
}

const BranchList = ({ branches }: BranchListProps) => {
  return (
    <div className="space-y-4">

      {/* Table */}
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Branch Name
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Submodules
              </th>
            </tr>
          </thead>
          <tbody>
            {branches.map((branch) => (
              <tr
                key={branch.id}
                className="border-b last:border-0 hover:bg-muted/20 transition-colors"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <GitBranch className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="font-medium">{branch.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {branch.submodules.length > 0 ? (
                      [...branch.submodules].sort(bySubmodule).map((sub) => (
                        <span
                          key={sub.id}
                          className="inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-foreground"
                        >
                          {sub.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted-foreground text-xs">
                        No submodules
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BranchList;
