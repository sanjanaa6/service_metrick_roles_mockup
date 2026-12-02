import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import ChartCardSkeleton from "@/components/skeleton/chart-card-skeleton";

export interface ChartCardProps {
  /** Card heading */
  title: string;
  /** Optional subtitle below the heading */
  subtitle?: string;
  /** Chart or any content to render inside the card */
  children: React.ReactNode;
  /** Minimum height for the chart area */
  chartMinHeight?: number;
  /** Extra className on the outer Card */
  className?: string;
  /** Optional header-right slot (e.g. legend, controls) */
  headerSlot?: React.ReactNode;
  /** Loading state */
  isPending?: boolean;
}

/**
 * Reusable card wrapper for any chart.
 * Provides a consistent heading + subtitle + flexible chart area.
 */
export function ChartCard({
  title,
  subtitle,
  children,
  chartMinHeight = 280,
  className,
  headerSlot,
  isPending,
}: ChartCardProps) {
  if (isPending) {
    return (
      <ChartCardSkeleton
        title={title}
        subtitle={subtitle}
        chartMinHeight={chartMinHeight}
        className={className}
      />
    );
  }

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm h-full",
        className
      )}
    >
      <CardContent className="flex flex-col gap-2 px-5 h-full">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground/90">{title}</h3>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          {headerSlot}
        </div>

        <div className="flex-1" style={{ minHeight: chartMinHeight }}>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}
 