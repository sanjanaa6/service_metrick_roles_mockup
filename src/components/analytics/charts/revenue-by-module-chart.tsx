import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import type { RevenueByModule } from "@/services/queries/getRevenueMetrics";
import { getLighterColor } from "@/config/revenue-colors";
import { formatINR } from "@/utils/format-utils";

export interface RevenueByModuleChartProps {
  moduleRevenueData?: RevenueByModule[];
  isPending?: boolean;
}

type RevenueTooltipDataPoint = {
  name: string;
  displayValue?: number;
};

type RevenueTooltipParams = {
  data: RevenueTooltipDataPoint;
  seriesName: string;
};

export function RevenueByModuleChart({
  moduleRevenueData,
  isPending,
}: RevenueByModuleChartProps) {
  const REFERENCE_PALETTE: Record<string, string> = {
    dent: "#105dd8",
    insurance: "#a47ff9",
    emission: "#ec4899",
    fc: "#aaef32",
    battery: "#10b981",
    "extended warranty": "#ef7240",
  };

  const normalizeModuleName = (name: string) => {
    const key = name.toLowerCase().trim();
    if (key === "clickdent") return "Dent";
    if (key === "clickpolicy") return "Insurance";
    if (key === "clickfc") return "FC"; 
    if (key === "clickbattery") return "Battery";
    if (key === "clickemission") return "Emission";
    if (key === "clickextendedwarranty") return "Extended Warranty";
    return name;
  };

  const getModuleColor = (moduleName: string) => {
    const key = moduleName.toLowerCase().trim();
    return REFERENCE_PALETTE[key] || "#6b7280";
  };

  const data = moduleRevenueData ?? [];

  if (data.length === 0 && !isPending) {
    return (
      <ChartCard
        title="Revenue by Module"
        subtitle="Generated vs Qualified revenue"
        chartMinHeight={480}
        className="h-[550px]"
        isPending={isPending}
      >
        <div className="flex h-full items-center justify-center text-lg text-muted-foreground">
          No revenue data available
        </div>
      </ChartCard>
    );
  }

  const normalizedData = data.map((item) => {
    const name = normalizeModuleName(item.submoduleName);
    const color = getModuleColor(name);
    return {
      name,
      color,
      generatedRevenue: item.actualRevenue ?? 0,
      qualifiedRevenue: item.potentialRevenue ?? 0,
    };
  });

  const innerData = normalizedData.map((item) => ({
    name: item.name,
    value: Math.max(item.generatedRevenue, 0),
    displayValue: item.generatedRevenue,
    itemStyle: { color: getLighterColor(item.color, 58) },
  }));

  const outerData = normalizedData.map((item) => ({
    name: item.name,
    value: Math.max(item.qualifiedRevenue, 0),
    displayValue: item.qualifiedRevenue,
    itemStyle: { color: item.color },
  }));

  const legendOrder = ["Dent", "Insurance", "Emission", "FC", "Battery", "Extended Warranty"];
  const legendMap = new Map(normalizedData.map((item) => [item.name, { label: item.name, color: item.color }]));
  const orderedLegendItems = legendOrder.map((name) => legendMap.get(name)).filter(Boolean) as { label: string; color: string }[];
  const remainingLegendItems = normalizedData.filter((item) => !legendOrder.includes(item.name)).map((item) => ({ label: item.name, color: item.color }));
  const legendItems = [...orderedLegendItems, ...remainingLegendItems];

  const option: EChartsOption = {
    tooltip: {
      trigger: "item",
      formatter: (params: RevenueTooltipParams) => {
        const dataPoint = params.data;
        const seriesName = params.seriesName === "Generated" ? "Generated" : "Qualified";
        return [`<strong>${dataPoint.name}</strong>`, `${seriesName}: ${formatINR(dataPoint.displayValue ?? 0)}`].join("<br/>");
      },
    },
    legend: { show: false },
    series: [
      {
        name: "Generated",
        type: "pie",
        radius: ["26%", "47%"],
        center: ["50%", "50%"],
        padAngle: 1,
        clockwise: true,
        startAngle: 90,
        selectedMode: false,
        selectedOffset: 0,
        itemStyle: { borderRadius: 4, borderColor: "#ffffff", borderWidth: 1 },
        label: { show: false },
        labelLine: { show: false },
        data: innerData,
        z: 10,
      },
      {
        name: "Qualified",
        type: "pie",
        radius: ["49%", "72%"],
        center: ["50%", "50%"],
        padAngle: 1,
        clockwise: true,
        startAngle: 90,
        selectedMode: false,
        selectedOffset: 0,
        itemStyle: { borderRadius: 4, borderColor: "#ffffff", borderWidth: 1 },
        label: { show: false },
        labelLine: { show: false },
        data: outerData,
        z: 5,
      },
    ],
  };

  return (
    <ChartCard title="Revenue by Module" subtitle="Generated vs Qualified revenue" chartMinHeight={480} className="h-[550px]" isPending={isPending}>
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-1 px-1">
          {legendItems.map((item) => (
            <div key={item.label} className="flex shrink-0 items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-base text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>
        <div className="relative flex-1 flex items-start justify-center">
          <ReactECharts option={option} style={{ height: "450px", width: "100%" }} notMerge />
        </div>
      </div>
    </ChartCard>
  );
}