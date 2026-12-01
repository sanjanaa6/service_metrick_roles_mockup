import { PageHeader } from "@/components/layout/page-header";

interface AllLeadsPageHeaderProps {
  totalLeads: number;
}

export function AllLeadsPageHeader({ totalLeads }: AllLeadsPageHeaderProps) {
  return (
    <PageHeader>
      <div>
        <h1 className="text-[25px] font-semibold text-foreground tracking-tight mt-2">
          All Leads
        </h1>
        <p className="text-[16px] text-muted-foreground mt-0">
          Track and manage leads in one place
        </p>
      </div>
      <div className="shrink-0 flex flex-row gap-3">
        <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-5 py-2 text-sm font-semibold text-slate-700">
          Total Leads Fetched: {totalLeads}
        </div>
      </div>
    </PageHeader>
  );
}
