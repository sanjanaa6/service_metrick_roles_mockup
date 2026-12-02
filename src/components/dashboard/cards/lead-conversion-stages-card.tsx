import ReactECharts from "echarts-for-react";
import { ChartCard } from "./chart-card";

export interface LeadConversionStagesCardProps {
  totalLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  isPending?: boolean;
}

const STAGES = [
  { name: "Converted Leads", color: "#22c55e", bg: "rgba(34,197,94,0.10)" },
  { name: "Qualified Leads", color: "#f59e0b", bg: "rgba(245,158,11,0.10)" },
  { name: "Total Leads", color: "#6366f1", bg: "rgba(99,102,241,0.10)" },
];

export function LeadConversionStagesCard({
  totalLeads,
  qualifiedLeads,
  convertedLeads,
  isPending,
}: LeadConversionStagesCardProps) {
  const max = Math.max(totalLeads, 1);
  const values = [convertedLeads, qualifiedLeads, totalLeads];
  // Map values to 0–180 range (half-circle)
  const angles = values.map((v) => (v / max) * 180);

  const option = {
    polar: { radius: ["10%", "100%"], center: ["50%", "55%"] },
    angleAxis: {
      type: "value",
      max: 360, // full circle = 360, so 180 = half circle visually
      startAngle: 180,
      clockwise: true,
      show: false,
    },
    radiusAxis: {
      type: "category",
      data: STAGES.map((s) => s.name),
      show: false,
    },
    tooltip: {
      formatter: (p: any) => {
        const idx = STAGES.findIndex((s) => s.name === p.name);
        return idx >= 0 ? `${p.name}: ${values[idx]}` : "";
      },
    },
    series: [
      // Background arcs (full half-circle = 180)
      {
        type: "bar",
        coordinateSystem: "polar",
        data: STAGES.map((s) => ({ value: 180, itemStyle: { color: s.bg } })),
        barWidth: 30,
        barGap: "-100%",
        roundCap: true,
        silent: true,
        z: 1,
      },
      // Foreground value arcs
      {
        type: "bar",
        coordinateSystem: "polar",
        data: STAGES.map((s, i) => ({
          value: isPending ? 0 : angles[i],
          name: s.name,
          itemStyle: { color: s.color },
        })),
        barWidth: 30,
        roundCap: true,
        z: 2,
      },
    ],
  };

  return (
    <ChartCard
      title="Lead Conversion Stages"
      subtitle="Multi-stage progress overview"
      chartMinHeight={300}
      isPending={isPending}
    >
      <div className="flex flex-col items-center">
        <div className="w-full overflow-hidden" style={{ height: 260 }}>
          <ReactECharts option={option} style={{ height: 400, width: "100%" }} notMerge />
        </div>
        <div className="flex items-center justify-center gap-5 mt-1 pb-1">
          {[
            { label: "Total Leads", val: totalLeads, cls: "text-indigo-600" },
            { label: "Qualified", val: qualifiedLeads, cls: "text-amber-500" },
            { label: "Converted", val: convertedLeads, cls: "text-emerald-500" },
          ].map((s) => (
            <div key={s.label} className="text-center min-w-[80px]">
              <p className={`text-lg font-bold tabular-nums ${s.cls}`}>
                {isPending ? "—" : s.val.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </ChartCard>
  );
}
