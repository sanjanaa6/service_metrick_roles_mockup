import { PageHeader } from "@/components/layout/page-header";
import { AnalyticsFilters } from "./analytics-filters";

export function AnalyticsPageHeader() {
  return (
    <PageHeader>
      <div>
        <h1 className="text-[25px] font-semibold text-foreground tracking-tight mt-2">
          Analytics
        </h1>
        <p className="text-[16px] text-muted-foreground mt-0">
          Monitor and manage your business metrics
        </p>
      </div>
      <div className="shrink-0 flex flex-row gap-3">
        <AnalyticsFilters />
      </div>
    </PageHeader>
  );
}