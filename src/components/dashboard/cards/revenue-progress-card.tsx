import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "./chart-card";
import { formatINR } from "@/utils/format-utils";

export interface RevenueProgressCardProps {
  /** Qualified revenue amount */
  qualifiedRevenue: number;
  /** Generated revenue amount */
  generatedRevenue: number;
  /** Loading state */
  isPending?: boolean;
}

export function RevenueProgressCard({
  qualifiedRevenue,
  generatedRevenue,
  isPending,
}: RevenueProgressCardProps) {
  const maxVal = Math.max(qualifiedRevenue, generatedRevenue, 1);

  const option: EChartsOption = {
    tooltip: { 
      trigger: "item", 
      formatter: (params: any) => {
        return `${params.name}: ${formatINR(params.value)}`;
      }
    },
    series: [
      {
        type: "gauge",
        name: "Qualified",
        radius: "85%",
        startAngle: 90,
        endAngle: -270,
        min: 0,
        max: maxVal,
        splitNumber: 1,
        pointer: { show: false },
        axisLine: {
          lineStyle: {
            width: 25,
            color: [
              [1, "#f3f4f6"]
            ]
          }
        },
        progress: {
          show: true,
          width: 25,
          overlap: false,
          roundCap: true,
          itemStyle: {
            color: "#6366f1"
          }
        },
        splitLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        data: [{ value: qualifiedRevenue, name: "Qualified revenue" }],
        title: { show: false },
        detail: { show: false }
      },
      {
        type: "gauge",
        name: "Generated",
        radius: "60%",
        startAngle: 90,
        endAngle: -270,
        min: 0,
        max: maxVal,
        splitNumber: 1,
        pointer: { show: false },
        axisLine: {
          lineStyle: {
            width: 25,
            color: [
              [1, "#f3f4f6"]
            ]
          }
        },
        progress: {
          show: true,
          width: 25,
          overlap: false,
          roundCap: true,
          itemStyle: {
            color: "#22c55e"
          }
        },
        splitLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        data: [{ value: generatedRevenue, name: "Generated revenue" }],
        title: { show: false },
        detail: { show: false }
      }
    ]
  };

  // Removed local formatCurrency as we use global formatINR

  return (
    <ChartCard
      title="Revenue Progress"
      subtitle="Qualified vs Generated comparison"
      chartMinHeight={460}
      className="h-[460px]"
      isPending={isPending}
    >
      {/* Values side-by-side */}
      <div className="flex items-start justify-around gap-4 ">
        <div className="flex flex-col items-center gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            <span className="text-lg font-bold text-foreground tabular-nums">
              {isPending ? "—" : formatINR(qualifiedRevenue)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Qualified revenue
          </span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
            <span className="text-lg font-bold text-foreground tabular-nums">
              {isPending ? "—" : formatINR(generatedRevenue)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            Generated revenue
          </span>
        </div>
      </div>

      {/* Donut chart */}
      <div className="flex-1 flex items-center justify-center">
        <ReactECharts
          option={option}
          style={{ height: "300px", width: "100%" }}
          notMerge
        />
      </div>
    </ChartCard>
  );
}
