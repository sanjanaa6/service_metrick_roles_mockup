import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export type MetricCardProps = {
  label: string;
  value: number;
  accentColor: string;
  icon?: LucideIcon;
  isPending?: boolean;
  className?: string;
  /** Emphasize this card (e.g. Hot Lead) */
  variant?: "default" | "highlight";
};

export function MetricCard({
  label,
  value,
  accentColor,
  icon: Icon,
  isPending,
  className,
  variant = "default",
}: MetricCardProps) {
  const isHighlight = variant === "highlight";

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-xl border-2 bg-card shadow-md transition-all duration-200 hover:shadow-lg",
        isHighlight
          ? "border-orange-400/80 bg-gradient-to-br from-orange-50/80 to-card dark:from-orange-950/20 dark:to-card shadow-lg hover:shadow-xl hover:border-orange-500/90"
          : "border-border bg-gradient-to-br from-muted/30 to-card hover:border-border/80 hover:shadow-lg",
        className
      )}
    >
      <CardContent className="flex flex-row items-start justify-between gap-4 p-5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p
            className={cn(
              "tabular-nums tracking-tight text-foreground",
              isHighlight ? "text-3xl font-bold" : "text-2xl font-semibold"
            )}
          >
            {isPending ? "—" : value.toLocaleString()}
          </p>
          <p
            className={cn(
              "truncate font-medium",
              isHighlight
                ? "text-sm text-orange-700 dark:text-orange-300"
                : "text-sm text-muted-foreground"
            )}
          >
            {label}
          </p>
        </div>
        {Icon && (
          <div
            className={cn(
              "shrink-0 rounded-xl p-2.5",
              isHighlight
                ? "bg-orange-100 dark:bg-orange-900/40 ring-1 ring-orange-300/50"
                : "bg-muted/90 ring-1 ring-border/50"
            )}
            style={{ color: isHighlight ? "#ea580c" : accentColor }}
          >
            <Icon className={cn("size-5", isHighlight && "size-6")} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
