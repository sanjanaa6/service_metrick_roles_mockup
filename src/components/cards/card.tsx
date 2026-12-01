import CardSkeleton from "../skeleton/card-skeleton";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";

type CardProps = {
  title: string;
  value: string | number;
  trend?: string | number;
  isPending?: boolean;
  bgColor?: string;
  isActive?: boolean;
  glowColor?: string;
};

const CustomCard = ({
  title,
  value,
  trend,
  isPending,
  bgColor = "bg-white",
  isActive = false,
  glowColor,
}: CardProps) => {
  if (isPending) {
    return <CardSkeleton />;
  }

  const trendValue = typeof trend === "string" ? parseFloat(trend) : trend;

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between p-5 rounded-2xl border min-w-[200px] flex-1 min-h-[110px] shadow-sm transition-all duration-300",
        isActive ? "" : "border-transparent",
        bgColor
      )}
      style={
        isActive && glowColor
          ? {
              borderColor: `${glowColor}80`,
              boxShadow: `0 8px 16px -4px ${glowColor}50`,
            }
          : undefined
      }
    >
      {isActive && (
        <div className="absolute top-3 right-3 text-slate-700">
          <Eye className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-[15px] font-bold text-slate-500/80 uppercase tracking-tight leading-none">
        {title}
      </h3>

      <div className="flex items-end gap-3 leading-none mt-2">
        <span className="text-[32px] font-bold text-slate-900 tracking-tight">{value}</span>

        {trend !== undefined && (
          <div className="flex items-center gap-1 text-[13px] font-bold mb-1 text-slate-500">
            <span>{trendValue}% of total</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomCard;
