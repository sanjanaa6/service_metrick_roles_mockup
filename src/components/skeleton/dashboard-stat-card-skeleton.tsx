import { Skeleton } from "../ui/skeleton";
import { Card, CardContent } from "../ui/card";
import { cn } from "@/lib/utils";

interface DashboardStatCardSkeletonProps {
  variant?: "default" | "gradient";
  gradientClass?: string;
  className?: string;
}

export function DashboardStatCardSkeleton({
  variant = "default",
  gradientClass,
  className,
}: DashboardStatCardSkeletonProps) {
  const isGradient = variant === "gradient";

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-2xl shadow-sm h-full",
        isGradient
          ? cn("border-0 text-white", gradientClass)
          : "border border-border/60 bg-card",
        className
      )}
    >
      <CardContent className="flex flex-col justify-between gap-2.5 p-5 h-full">
        <div className="flex items-center justify-between">
          <Skeleton
            className={cn(
              "h-4 w-24",
              isGradient ? "bg-white/20" : "bg-muted"
            )}
          />
          {isGradient && (
            <Skeleton className="h-8 w-8 rounded-lg bg-white/20" />
          )}
        </div>

        <Skeleton
          className={cn(
            "h-9 w-32",
            isGradient ? "bg-white/20" : "bg-muted"
          )}
        />

        <Skeleton
          className={cn(
            "h-4 w-40",
            isGradient ? "bg-white/20" : "bg-muted"
          )}
        />

        <Skeleton
          className={cn(
            "h-1.5 w-full rounded-full",
            isGradient ? "bg-white/30" : "bg-muted"
          )}
        />

        <Skeleton
          className={cn(
            "h-4 w-28",
            isGradient ? "bg-white/20" : "bg-muted"
          )}
        />
      </CardContent>
    </Card>
  );
}

export default DashboardStatCardSkeleton;