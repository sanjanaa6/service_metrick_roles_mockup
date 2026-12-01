import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts-for-react";
import { ChartCard } from "./chart-card";
import type { NormalizedRevenueData } from "@/utils/revenue-data";
import { getLighterColor } from "@/config/revenue-colors";
import { formatINR } from "@/utils/format-utils";

export interface RevenueByModuleCardProps {
  moduleRevenueData?: NormalizedRevenueData[];
  isPending?: boolean;
}

export function RevenueByModuleCard({
  moduleRevenueData,
  isPending,
}: RevenueByModuleCardProps) {
  // Removed local formattedCurrency as we use global formatINR

  const data = moduleRevenueData ?? [];
  const isSingleSubmodule = data.length === 1;

  console.log("Is Single Submodule:", isSingleSubmodule);

  if (data.length === 0 && !isPending) {
    return (
      <ChartCard
        title="Revenue by Module"
        subtitle="Generated revenue distribution"
        chartMinHeight={460}
        className="h-[460px]"
        isPending={isPending}
      >
        <div className="flex h-full items-center justify-center text-muted-foreground">
          No revenue data available
        </div>
      </ChartCard>
    );
  }

  let option: EChartsOption;
  let legendItems: { label: string; color: string }[];

  if (isSingleSubmodule) {
    const item = data[0];
    const actualRevenue = item.actualRevenue;
    const potentialRevenue = item.potentialRevenue;
    const lighterColor = getLighterColor(item.color, 50);

    const pieData = [
      {
        value: actualRevenue,
        name: "Actual Revenue",
        itemStyle: { color: item.color },
        actualRevenue,
        potentialRevenue,
      },
      {
        value: potentialRevenue,
        name: "Potential Revenue",
        itemStyle: { color: lighterColor },
        actualRevenue,
        potentialRevenue,
      },
    ];

    option = {
      tooltip: {
        trigger: "item",
        formatter: (params: any) => {
          const dataPoint = params.data;
          return [
            `<strong>${dataPoint.name}</strong>`,
            `Actual Revenue: ${formatINR(dataPoint.actualRevenue)}`,
            `Potential Revenue: ${formatINR(dataPoint.potentialRevenue)}`,
          ].join("<br/>");
        },
      },
      series: [
        {
          type: "pie",
          radius: ["0%", "74%"],
          center: ["50%", "50%"],
          data: pieData,
          minAngle: 35,
          padAngle: 3,
          itemStyle: { borderRadius: 5 },
          label: {
            show: false,
          },
          labelLine: { show: false },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: "rgba(0, 0, 0, 0.15)",
            },
          },
        },
      ],
    };

    legendItems = [{ label: item.name, color: item.color }];
  } else {
    const hasAnyRevenue = data.some((item) => item.actualRevenue > 0);

    const pieData = data.map((item) => ({
      value: hasAnyRevenue ? Math.max(item.actualRevenue, 1) : 1,
      name: item.name,
      itemStyle: { color: item.color },
      actualRevenue: item.actualRevenue,
      potentialRevenue: item.potentialRevenue,
    }));

    option = {
      tooltip: {
        trigger: "item",
        formatter: (params: any) => {
          const dataPoint = params.data;
          return [
            `<strong>${dataPoint.name}</strong>`,
            `Actual Revenue: ${formatINR(dataPoint.actualRevenue)}`,
            `Potential Revenue: ${formatINR(dataPoint.potentialRevenue)}`,
          ].join("<br/>");
        },
      },
      series: [
        {
          type: "pie",
          radius: ["0%", "74%"],
          center: ["50%", "50%"],
          data: pieData,
          minAngle:  35,
          padAngle: 3,
          itemStyle: { borderRadius: 5 },
          label: {
            show: false,
          },
          labelLine: { show: false },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: "rgba(0, 0, 0, 0.15)",
            },
          },
        },
      ],
    };

    legendItems = data.map((item) => ({
      label: item.name,
      color: item.color,
    }));
  }

  return (
    <ChartCard
      title="Revenue by Module"
      subtitle="Generated revenue distribution"
      chartMinHeight={460}
      className="h-[460px]"
      isPending={isPending}
    >
      <div className="flex h-full flex-col gap-1">
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
          {legendItems.map((item) => (
            <div
              key={item.label}
              className="flex shrink-0 items-center gap-1.5"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm text-muted-foreground">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        <div className="flex-1 flex items-start justify-center">
          <ReactECharts
            option={option}
            style={{ height: "360px", width: "100%" }}
            notMerge
          />
        </div>
      </div>
    </ChartCard>
  );
}
