import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import { RevenueTypeToggle } from "@/components/analytics/revenue-type-toggle";
import type {
  ChartDataItem,
  RevenueTrendType,
} from "@/services/queries/getRevenueTrend";

export interface RevenueTrendChartProps {
  chartData?: ChartDataItem[];
  type: RevenueTrendType;
  onTypeChange: (type: RevenueTrendType) => void;
  isPending?: boolean;
}

export function RevenueTrendChart({
  chartData,
  type,
  onTypeChange,
  isPending,
}: RevenueTrendChartProps) {
  const data = chartData || [];
  const labels = data.map((item) => item.week);
  const spotRevenueData = data.map((item) => item.spotRevenue);
  const backendRevenueData = data.map((item) => item.backendRevenue);

  console.log("RevenueTrendChart data:", data);
  console.log("Labels:", labels);
  console.log("Spot Revenue Data:", spotRevenueData);
  console.log("Backend Revenue Data:", backendRevenueData);

  const option: EChartsOption = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "cross" },
      textStyle: { fontSize: 14 },
      formatter: (params: any) => {
        const label = params[0].name;
        let html = `<strong>${label}</strong><br/>`;
        params.forEach((item: any) => {
          html += `${item.marker} ${item.seriesName}: ₹${(item.value / 1000).toFixed(0)}K<br/>`;
        });
        return html;
      },
    },
    legend: { data: ["Spot Revenue", "Backend Revenue"], bottom: "0%", textStyle: { fontSize: 14 } },
    grid: { left: "3%", right: "4%", bottom: "15%", containLabel: true },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: labels,
      axisLabel: { fontSize: 13 },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        fontSize: 13,
        formatter: (value: number) => `₹${(value / 1000).toFixed(0)}K`,
      },
    },
    series: [
      {
        name: "Spot Revenue",
        type: "line",
        data: spotRevenueData,
        smooth: true,
        areaStyle: { color: "rgba(59, 130, 246, 0.2)" },
        itemStyle: { color: "#3b82f6" },
        lineStyle: { width: 3 },
      },
      {
        name: "Backend Revenue",
        type: "line",
        data: backendRevenueData,
        smooth: true,
        areaStyle: { color: "rgba(34, 197, 94, 0.2)" },
        itemStyle: { color: "#22c55e" },
        lineStyle: { width: 3 },
      },
    ],
  };

  return (
    <ChartCard
      title="Revenue Trend"
      subtitle="Spot Revenue vs Backend Revenue"
      chartMinHeight={480}
      className="h-[550px]"
      isPending={isPending}
    >
      <div className="flex justify-end mb-2">
        <RevenueTypeToggle value={type} onChange={onTypeChange} />
      </div>
      <div className="flex h-full items-start justify-center">
        <ReactECharts
          option={option}
          style={{ height: "410px", width: "100%" }}
          notMerge
        />
      </div>
    </ChartCard>
  );
}
