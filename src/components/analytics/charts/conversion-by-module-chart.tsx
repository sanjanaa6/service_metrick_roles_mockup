import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import type { ModuleConversionItem } from "@/services/queries/getConversionAnalytics";

export interface ConversionByModuleChartProps {
  moduleConversionData?: ModuleConversionItem[];
  isPending?: boolean;
}

type ConversionTooltipEntry = {
  name: string;
  value: number;
  seriesName: string;
};

const MODULE_ORDER = [
  "Dent",
  "Insurance",
  "Battery",
  "Emission",
  "FC",
  "Extended Warranty",
];

const normalizeModuleName = (name: string): string => {
  const key = name?.toLowerCase().trim() || "";
  if (key.includes("dent")) return "Dent";
  if (key.includes("insurance") || key.includes("policy")) return "Insurance";
  if (key.includes("battery")) return "Battery";
  if (key.includes("emission")) return "Emission";
  if (key.includes("fc")) return "FC";
  if (key.includes("extended") || key.includes("warranty")) return "Extended Warranty";
  return name || "";
};

export function ConversionByModuleChart({
  moduleConversionData,
  isPending,
}: ConversionByModuleChartProps) {
  const data = moduleConversionData ?? [];

  if (data.length === 0 && !isPending) {
    return (
      <ChartCard
        title="Conversion by Module"
        subtitle="Qualified vs Converted leads"
        chartMinHeight={460}
        className="h-[540px]"
        isPending={isPending}
      >
        <div className="flex h-full items-center justify-center text-muted-foreground">
          No conversion data available
        </div>
      </ChartCard>
    );
  }

  const normalizedData = data.map((item) => ({
    name: normalizeModuleName(item.submoduleName),
    qualifiedLeads: item.qualifiedLeads ?? 0,
    convertedLeads: item.convertedLeads ?? 0,
  }));

  const dataMap = new Map(normalizedData.map((item) => [item.name, item]));
  const orderedData = MODULE_ORDER.map(
    (name) => dataMap.get(name) ?? { name, qualifiedLeads: 0, convertedLeads: 0 },
  );

  const option: EChartsOption = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params: ConversionTooltipEntry[]) => {
        const moduleName = params[0]?.name ?? "";
        const qualified = params.find((p) => p.seriesName === "Qualified")?.value ?? 0;
        const converted = params.find((p) => p.seriesName === "Converted")?.value ?? 0;
        return `<strong>${moduleName}</strong><br/>Qualified: ${qualified}<br/>Converted: ${converted}`;
      },
    },
    legend: { data: ["Qualified", "Converted"], bottom: "0%" },
    grid: { left: "3%", right: "4%", bottom: "15%", containLabel: true },
    xAxis: {
      type: "category",
      data: orderedData.map((item) => item.name),
      axisLabel: { rotate: 0, interval: 0 },
    },
    yAxis: { type: "value", name: "Leads" },
    series: [
      {
        name: "Qualified",
        type: "bar",
        data: orderedData.map((item) => item.qualifiedLeads),
        itemStyle: { color: "#ec4899", borderRadius: [4, 4, 0, 0] },
        barWidth: 60,       
        barGap: "0%",
      },
      {
        name: "Converted",
        type: "bar",
        data: orderedData.map((item) => item.convertedLeads),
        itemStyle: { color: "#3b82f6", borderRadius: [4, 4, 0, 0] },
        barWidth: 60,
        barGap: "0%",
      },
    ],
  };

  return (
    <ChartCard
      title="Conversion by Module"
      subtitle="Qualified vs Converted leads"
      chartMinHeight={460}
      className="h-[540px]"
      isPending={isPending}
    >
      <div className="flex h-full items-start justify-center">
        <ReactECharts option={option} style={{ height: "440px", width: "100%" }} notMerge />
      </div>
    </ChartCard>
  );
}