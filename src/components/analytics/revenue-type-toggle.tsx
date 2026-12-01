import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RevenueTrendType } from "@/services/queries/getRevenueTrend";

interface RevenueTypeToggleProps {
  value: RevenueTrendType;
  onChange: (value: RevenueTrendType) => void;
}

export function RevenueTypeToggle({ value, onChange }: RevenueTypeToggleProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as RevenueTrendType)}>
      <TabsList>
        <TabsTrigger value="week">Week</TabsTrigger>
        <TabsTrigger value="month">Month</TabsTrigger>
        <TabsTrigger value="year">Year</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
