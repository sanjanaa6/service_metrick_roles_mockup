import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import DashboardStatCardSkeleton from "@/components/skeleton/dashboard-stat-card-skeleton";

// ────────────────────────────────────────────────────────────────
// Shared dashboard stat card — used across all dashboard sections
// ────────────────────────────────────────────────────────────────

export interface DashboardStatCardProps {
  /** Card title label */
  label: string;
  /** Main numeric value or display string */
  value: string | number;
  /** Optional icon shown top-right */
  icon?: LucideIcon;
  /** Trend percentage value (positive = up/green, negative = down/red, null = no data) */
  trendValue?: number | null;
  /** Subtitle text below the value, e.g. "27.6% of total" */
  subtitle?: string;
  /** Show a progress bar at the bottom */
  progressPercent?: number;
  /** Tailwind class for progress bar fill */
  progressBarClass?: string;
  /** Loading state */
  isPending?: boolean;
  /**
   * Visual variant:
   * - "default": white card with border
   * - "gradient": full-color gradient card (e.g. Total Revenue, Total Leads)
   */
  variant?: "default" | "gradient";
  /** Gradient class for the card background (only used with variant="gradient") */
  gradientClass?: string;
  /** Label color class override (for gradient cards with light text, or colored labels) */
  labelClass?: string;
  /** Value text class override */
  valueClass?: string;
  /** Trend text class override */
  trendClass?: string;
  /** Icon container classes */
  iconBgClass?: string;
  /** Icon color class */
  iconColorClass?: string;
  /** Extra card className */
  className?: string;
}

export function DashboardStatCard({
  label,
  value,
  icon: Icon,
  trendValue,
  subtitle,
  progressPercent,
  progressBarClass = "bg-gradient-to-r from-blue-500 to-blue-400",
  isPending,
  variant = "default",
  gradientClass,
  labelClass,
  valueClass,
  trendClass,
  iconBgClass,
  iconColorClass,
  className,
}: DashboardStatCardProps) {
  const isGradient = variant === "gradient";

  const hasTrendData = trendValue !== null && trendValue !== undefined;
  const isTrendUp = hasTrendData && trendValue >= 0;
  const TrendIcon = isTrendUp ? TrendingUp : TrendingDown;

  const displayValue =
    typeof value === "number" ? value.toLocaleString() : value;

  if (isPending) {
    return (
      <DashboardStatCardSkeleton
        variant={variant}
        gradientClass={gradientClass}
        className={className}
      />
    );
  }

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-200 h-full",
        isGradient
          ? cn("border-0 text-white", gradientClass)
          : "border border-border/60 bg-card",
        className,
      )}
    >
      <CardContent className="flex flex-col justify-between gap-2.5  px-5 h-full">
        {/* Header: label + icon */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "text-xs font-semibold uppercase tracking-wider",
              isGradient
                ? (labelClass ?? "text-white/80")
                : (labelClass ?? "text-muted-foreground"),
            )}
          >
            {label}
          </span>
          {Icon && (
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                isGradient
                  ? (iconBgClass ?? "bg-white/20 backdrop-blur-sm")
                  : (iconBgClass ?? "bg-muted"),
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  isGradient
                    ? (iconColorClass ?? "text-white")
                    : (iconColorClass ?? "text-muted-foreground"),
                )}
              />
            </div>
          )}
        </div>

        {/* Value */}
        <p
          className={cn(
            "font-bold tracking-tight tabular-nums",
            isGradient
              ? (valueClass ?? "text-2xl text-white")
              : (valueClass ?? "text-xl text-foreground"),
          )}
        >
          {isPending ? "—" : displayValue}
        </p>

        {/* Subtitle (e.g. "27.6% of total") */}
        {subtitle && (
          <p
            className={cn(
              "text-xs",
              isGradient ? "text-white/75" : "text-muted-foreground",
            )}
          >
            {isPending ? "—" : subtitle}
          </p>
        )}

        {/* Progress bar */}
        {progressPercent !== undefined && (
          <div
            className={cn(
              "h-1.5 w-full rounded-full bg-muted",
              isGradient ? "bg-white/30" : "bg-slate-200 dark:bg-slate-600",
            )}
          >
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                progressBarClass,
              )}
              style={{
                width: isPending
                  ? "0%"
                  : `${Math.max(3, Math.min(progressPercent, 100))}%`,
              }}
            />
          </div>
        )}

        {/* Trend */}
        {trendValue !== undefined && (
          <div
            className={cn(
              "flex items-center gap-1.5 text-sm font-medium",
              isGradient
                ? (trendClass ?? "text-white/70")
                : hasTrendData
                  ? isTrendUp
                    ? (trendClass ?? "text-emerald-600")
                    : (trendClass ?? "text-red-500")
                  : (trendClass ?? "text-muted-foreground"),
            )}
          >
            {hasTrendData && <TrendIcon className="h-3.5 w-3.5" />}
            <span>
              {hasTrendData
                ? `${trendValue >= 0 ? "+" : ""}${trendValue.toFixed(1)}% vs last month`
                : "No comparison data available"}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
