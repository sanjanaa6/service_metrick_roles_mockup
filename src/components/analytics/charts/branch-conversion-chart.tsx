import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import type { BranchConversionItem } from "@/services/queries/getConversionAnalytics";

export interface BranchConversionChartProps {
  branchConversionData?: BranchConversionItem[];
  isPending?: boolean;
}

type BranchTooltipParams = {
  name: string;
  value: number;
};

export function BranchConversionChart({
  branchConversionData,
  isPending,
}: BranchConversionChartProps) {
  const data = branchConversionData ?? [];
  const reservedCategorySlots = 6;
  const xAxisMaxIndex = Math.max(data.length - 1, reservedCategorySlots - 1);

  if (data.length === 0 && !isPending) {
    return (
      <ChartCard title="Branch Conversion" subtitle="Converted leads by branch" chartMinHeight={430} className="h-[500px]" isPending={isPending}>
        <div className="flex h-full items-center justify-center text-muted-foreground">No branch conversion data available</div>
      </ChartCard>
    );
  }

  const option: EChartsOption = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params: BranchTooltipParams[]) =>
        `<strong>${params[0].name}</strong><br/>Converted: ${params[0].value}`,
    },
    grid: { left: "3%", right: "4%", bottom: "15%", containLabel: true },
    xAxis: {
      type: "category",
      data: data.map((item) => item.branchName),
      min: 0,
      max: xAxisMaxIndex,
      axisTick: { alignWithLabel: true },
      axisLabel: { rotate: data.length > 5 ? 45 : 0, interval: 0 },
    },
    yAxis: { type: "value", name: "Converted Leads" },
    series: [{ name: "Converted", type: "bar", barWidth: 45, barMaxWidth: 50, data: data.map((item) => item.convertedCount), itemStyle: { color: "#3b82f6", borderRadius: [5, 5, 0, 0] } }],
  };

  return (
    <ChartCard title="Branch Conversion" subtitle="Converted leads by branch" chartMinHeight={430} className="h-[500px]" isPending={isPending}>
      <div className="flex h-full items-start justify-center">
        <ReactECharts option={option} style={{ height: "450px", width: "100%" }} notMerge />
      </div>
    </ChartCard>
  );
}