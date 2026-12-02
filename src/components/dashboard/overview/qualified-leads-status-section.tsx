import { DashboardStatCard } from "../cards/dashboard-stat-card";
import {
  Clock,
  PhoneOff,
  Handshake,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { QualifiedLeadMetricsResponse } from "@/services/queries/getQualifiedLeadMetrics";

// ────────────────────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────────────────────
export interface QualifiedLeadsStatusProps {
  data?: QualifiedLeadMetricsResponse | null;
  isPending?: boolean;
}

interface StatusCardConfig {
  key: string;
  label: string;
  icon: LucideIcon;
  barColor: string; // Tailwind gradient class
  iconBg: string;
  iconColor: string;
  cardBgClass: string;
  dataKey: keyof QualifiedLeadMetricsResponse;
}

// ────────────────────────────────────────────────────────────────
// Config — maps data fields to display
// ────────────────────────────────────────────────────────────────
const STATUS_CARDS: StatusCardConfig[] = [
  {
    key: "followUp",
    label: "Follow Up",
    icon: Clock,
    barColor: "bg-gradient-to-r from-amber-500 to-amber-400",
    iconBg: "bg-amber-100 dark:bg-amber-900/40",
    iconColor: "text-amber-600",
    cardBgClass: "bg-amber-50 border-amber-300 dark:bg-amber-950/20 dark:border-amber-900/50",
    dataKey: "followUp",
  },
  {
    key: "outOfReach",
    label: "Out of Reach",
    icon: PhoneOff,
    barColor: "bg-gradient-to-r from-indigo-500 to-indigo-400",
    iconBg: "bg-indigo-100 dark:bg-indigo-900/40",
    iconColor: "text-indigo-600",
    cardBgClass: "bg-indigo-50/50 border-indigo-300 dark:bg-indigo-950/20 dark:border-indigo-900/50",
    dataKey: "outOfReach",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    icon: Handshake,
    barColor: "bg-gradient-to-r from-emerald-200 to-emerald-400",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
    iconColor: "text-emerald-600",
    cardBgClass: "bg-emerald-50/50 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-900/50",
    dataKey: "confirmed",
  },
  {
    key: "leadLost",
    label: "Lead Lost",
    icon: XCircle,
    barColor: "bg-gradient-to-r from-rose-500 to-rose-400",
    iconBg: "bg-rose-100 dark:bg-rose-900/40",
    iconColor: "text-rose-600",
    cardBgClass: "bg-rose-50/50 border-rose-300 dark:bg-rose-950/20 dark:border-rose-900/50",
    dataKey: "leadLost",
  },
];

//

// ────────────────────────────────────────────────────────────────
// Main Section
// ────────────────────────────────────────────────────────────────
export function QualifiedLeadsStatusSection({
  data,
  isPending,
}: QualifiedLeadsStatusProps) {
  const total = (data?.followUp ?? 0) + (data?.outOfReach ?? 0) + (data?.confirmed ?? 0) + (data?.leadLost ?? 0);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">
          Qualified Leads Status
        </h2>
        <p className="text-sm text-muted-foreground">
          Breakdown of qualified lead stages and outcomes
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STATUS_CARDS.map((config) => {
          const value = data?.[config.dataKey] ?? 0;
          const percentage = total > 0 ? (value / total) * 100 : 0;
          return (
            <DashboardStatCard
              key={config.key}
              label={config.label}
              value={value}
              icon={config.icon}
              iconBgClass={config.iconBg}
              iconColorClass={config.iconColor}
              subtitle={`${percentage.toFixed(1)}% of total`}
              progressPercent={percentage}
              progressBarClass={config.barColor}
              className={`overflow-hidden rounded-2xl border ${config.cardBgClass} shadow-sm hover:shadow-md transition-shadow duration-200`}
              isPending={isPending}
            />
          );
        })}
      </div>
    </section>
  );
}
