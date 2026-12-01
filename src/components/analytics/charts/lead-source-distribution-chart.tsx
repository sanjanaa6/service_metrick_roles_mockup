import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "@/components/dashboard/cards/chart-card";
import type { ConversionRates } from "@/services/queries/getConversionAnalytics";

export interface LeadSourceDistributionChartProps {
  conversionRates?: ConversionRates;
  isPending?: boolean;
}

type LeadSourceTooltipParams = {
  name: string;
  value: number;
};

export function LeadSourceDistributionChart({
  conversionRates,
  isPending,
}: LeadSourceDistributionChartProps) {
  const saConversion = conversionRates?.saConversion ?? 0;
  const backendConversion = conversionRates?.backendConversion ?? 0;

  const option: EChartsOption = {
    tooltip: { trigger: "item", formatter: (params: LeadSourceTooltipParams) => `${params.name}: ${params.value}%` },
    legend: { bottom: "0%", data: ["SA Conversion", "Backend Conversion"] },
    series: [{
      type: "pie",
      radius: ["40%", "70%"],
      center: ["50%", "45%"],
      avoidLabelOverlap: false,
      padAngle: 3,
      itemStyle: { borderRadius: 5 },
      label: { show: true, formatter: "{d}%", fontSize: 14, fontWeight: "bold" },
      labelLine: { show: true },
      data: [
        { value: saConversion, name: "SA Conversion", itemStyle: { color: "#3b82f6" } },
        { value: backendConversion, name: "Backend Conversion", itemStyle: { color: "#22c55e" } },
      ],
      emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: "rgba(0, 0, 0, 0.15)" } },
    }],
  };

  return (
    <ChartCard title="Lead Source Distribution" subtitle="SA vs Backend conversion rate" chartMinHeight={430} className="h-[500px]" isPending={isPending}>
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-around mb-4">
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-foreground">{isPending ? "—" : `${saConversion}%`}</span>
            <span className="text-sm text-muted-foreground">SA Conversion</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-foreground">{isPending ? "—" : `${backendConversion}%`}</span>
            <span className="text-sm text-muted-foreground">Backend Conversion</span>
          </div>
        </div>
        <div className="flex-1 flex items-start justify-center">
          <ReactECharts option={option} style={{ height: "320px", width: "100%" }} notMerge />
        </div>
      </div>
    </ChartCard>
  );
}