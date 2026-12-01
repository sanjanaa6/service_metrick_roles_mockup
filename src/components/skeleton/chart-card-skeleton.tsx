import { Skeleton } from "../ui/skeleton";
import { Card, CardContent } from "../ui/card";
import { cn } from "@/lib/utils";

interface ChartCardSkeletonProps {
  title: string;
  subtitle?: string;
  chartMinHeight?: number;
  className?: string;
}

export function ChartCardSkeleton({
  title,
  subtitle,
  chartMinHeight = 280,
  className,
}: ChartCardSkeletonProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm h-full",
        className,
      )}
    >
      <CardContent className="flex flex-col gap-2 p-5 h-full">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Skeleton className="h-6 w-40 bg-muted" />
            {subtitle && <Skeleton className="h-4 w-56 mt-1 bg-muted" />}
            {!subtitle && title && (
              <Skeleton className="h-4 w-48 mt-1 bg-muted" />
            )}
          </div>
        </div>

        <div className="flex-1" style={{ minHeight: chartMinHeight }}>
          <div className="flex flex-col gap-4 h-full">
            <div className="flex items-center gap-3">
              <Skeleton className="h-3 w-3 rounded-full bg-muted" />
              <Skeleton className="h-4 w-24 bg-muted" />
              <Skeleton className="h-3 w-3 rounded-full bg-muted" />
              <Skeleton className="h-4 w-24 bg-muted" />
            </div>
            <div className="flex-1 flex items-center justify-center">
              <Skeleton
                className="h-[260px] w-full rounded-lg bg-muted mb-5"
                style={{ height: "260px" }}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ChartCardSkeleton;
