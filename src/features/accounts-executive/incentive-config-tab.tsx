import { useState, useEffect } from "react";
import { Coins, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  formatCurrencyINR,
  type ModuleIncentiveConfig,
} from "@/data/accounts-executive-store";

interface IncentiveConfigTabProps {
  configs: ModuleIncentiveConfig[];
  onSave: (next: ModuleIncentiveConfig[]) => void;
}

export function IncentiveConfigTab({ configs, onSave }: IncentiveConfigTabProps) {
  const [draft, setDraft] = useState<ModuleIncentiveConfig[]>(configs);

  useEffect(() => {
    setDraft(configs);
  }, [configs]);

  const updateRate = (submoduleId: number, raw: string) => {
    const num = Number(raw);
    const amount = raw.trim() === "" || !Number.isFinite(num) || num < 0 ? 0 : Math.round(num);
    setDraft((prev) =>
      prev.map((m) =>
        m.submoduleId === submoduleId ? { ...m, amountPerQualifiedLead: amount } : m,
      ),
    );
  };

  const toggleEnabled = (submoduleId: number, enabled: boolean) => {
    setDraft((prev) =>
      prev.map((m) => (m.submoduleId === submoduleId ? { ...m, enabled } : m)),
    );
  };

  const handleSave = () => {
    onSave(draft);
    toast.success("Module incentive configuration saved", {
      description: "To be Paid incentives have been recalculated across SA/BSA users.",
    });
  };

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(configs);

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="border-b bg-muted/20 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Coins className="size-4" />
            </div>
            <div>
              <CardTitle className="text-base">Module-wise Incentive Configuration</CardTitle>
              <CardDescription className="mt-1">
                Configure the per-lead incentive paid to SA / BSA users whenever a lead is marked{" "}
                <strong>Qualified</strong> in each module (whether converted or not).
              </CardDescription>
            </div>
          </div>
          <Button onClick={handleSave} disabled={!hasChanges}>
            <Save className="size-4" /> Save module incentives
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Module
              </TableHead>
              <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Submodule
              </TableHead>
              <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Incentive per Qualified Lead (INR)
              </TableHead>
              <TableHead className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Preview (10 qualified leads)
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {draft.map((mod) => (
              <TableRow key={mod.submoduleId}>
                <TableCell className="px-4 py-3 font-medium text-muted-foreground">
                  {mod.moduleName}
                </TableCell>
                <TableCell className="px-4 py-3 font-semibold text-foreground">
                  {mod.submoduleName}
                </TableCell>
                <TableCell className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={mod.enabled}
                      onCheckedChange={(checked) => toggleEnabled(mod.submoduleId, checked)}
                      aria-label={`Enable ${mod.submoduleName} incentive`}
                    />
                    <span className="text-xs font-medium text-muted-foreground">
                      {mod.enabled ? "Active" : "Paused"}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-3">
                  <div className="flex max-w-44 items-center gap-1.5">
                    <span className="text-sm font-medium text-muted-foreground">₹</span>
                    <Input
                      type="number"
                      min={0}
                      step={50}
                      disabled={!mod.enabled}
                      value={mod.amountPerQualifiedLead}
                      onChange={(e) => updateRate(mod.submoduleId, e.target.value)}
                      className="h-9 tabular-nums"
                      aria-label={`${mod.submoduleName} incentive amount`}
                    />
                  </div>
                </TableCell>
                <TableCell className="px-4 py-3 text-right font-semibold tabular-nums">
                  {mod.enabled ? formatCurrencyINR(mod.amountPerQualifiedLead * 10) : "₹0"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
