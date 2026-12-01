import CardSection, { type CardDetails } from "@/components/cards/card-section";
import { Button } from "@/components/ui/button";
import {
  allLeadsColumns,
  type Lead,
} from "@/components/data-table/leads-column-config";
import AllLeadsFilterSection from "@/components/filters/all-leads/filter-section";
import { AppliedFiltersSummary } from "@/components/filters/all-leads/applied-filters-summary";
import DateFilter from "@/components/filters/date-filter/date-filter";
import SearchBar from "@/components/search-bar/search-bar";
import type { AllLeadsPayload } from "@/types/common-types";
import { useQuery } from "@tanstack/react-query";
import { getAllLeads } from "@/services/queries/getAllLeads";
import { useCallback, useEffect, useMemo, useState } from "react";
import AllLeadsTable from "@/components/page-wise-components/all-leads/all-leads-table";
import {
  IconRefresh,
} from "@tabler/icons-react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { transformLeads } from "@/utils/transform-leads";
import { ViewsTabs } from "@/components/views-tabs/views-tabs";
import { AllLeadsPageHeader } from "@/components/page-wise-components/all-leads/all-leads-page-header";
import { useLeadFilters } from "@/hooks/use-lead-filters";
import { buildApiPayload } from "@/utils/url-filter-utils";
import { useSelector } from "react-redux";

const STATUS_TO_CARD_KEY: Record<string, string> = {
  "": "leadsGenerated",
  Qualified: "qualifiedLeads",
  "Follow Up": "followUp",
  Confirmed: "confirmed",
  Converted: "leadsConverted",
  "Lead Lost": "leadsLost",
  Closed: "leadsClosed",
};

function LeadSearch({ value, onCommit }: { value: string; onCommit: (value: string) => void }) {
  const { key } = useLocation();
  const navigationType = useNavigationType();
  const [edit, setEdit] = useState({ key, committed: value, draft: value });
  if (edit.key !== key || edit.committed !== value) {
    // Keep typing when a filter changes, but restore the URL value on Back/Forward.
    const restore = edit.committed !== value || navigationType === "POP";
    setEdit({ key, committed: value, draft: restore ? value : edit.draft });
  }

  const search = edit.draft.trim();
  useEffect(() => {
    if (search === value.trim()) return;
    const timer = setTimeout(() => onCommit(search), 400);
    return () => clearTimeout(timer);
  }, [key, search, value, onCommit]);

  return (
    <SearchBar
      value={edit.draft}
      onSearch={(draft) => setEdit({ key, committed: value, draft })}
      placeholder="Search by vehicle number or customer name"
      static
    />
  );
}

const AllLeads = () => {
  const navigate = useNavigate();
  const { filters, defaultFilters, updateFilters, resetFilters, searchParams } = useLeadFilters();
  const [searchResetCount, setSearchResetCount] = useState(0);
  const view = searchParams.get("view") ?? "";

  const [highlightedRowIds] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(
        sessionStorage.getItem("clicked_lead_ids") || "[]",
      );
      return Array.isArray(ids) ? ids : [];
    } catch (e) {
      console.error("Failed to parse clicked_lead_ids", e);
      return [];
    }
  });

  const hasAppliedFilters = useMemo(() => {
    const ignoredKeys = new Set(["limit", "offset", "page", "showHeader"]);

    const hasChangedLeadFilters = Object.keys(filters).some((key) => {
      if (ignoredKeys.has(key)) return false;

      const currentValue = String(filters[key as keyof typeof filters] ?? "");
      const defaultValue = String(defaultFilters[key as keyof typeof defaultFilters] ?? "");

      return currentValue !== defaultValue;
    });

    return hasChangedLeadFilters || !!view;
  }, [defaultFilters, filters, view]);

  const commitSearch = useCallback((value: string) => {
    updateFilters({ search: value, offset: 0, page: 1 });
  }, [updateFilters]);

  const discardSearchDraft = () => setSearchResetCount((count) => count + 1);

  const handleFilterChange = (cardKey: string) => {
    let statusValue = "";

    switch (cardKey) {
      case "qualifiedLeads":
        statusValue = "Qualified";
        break;
      case "leadsLost":
        statusValue = "Lead Lost";
        break;
      case "leadsConverted":
        statusValue = "Converted";
        break;
      case "leadsGenerated":
        statusValue = "";
        break;
      case "followUp":
        statusValue = "Follow Up";
        break;
      case "confirmed":
        statusValue = "Confirmed";
        break;
    }

    updateFilters({ status: statusValue, offset: 0, page: 1 });
  };

  const payloadWithSearch: AllLeadsPayload = {
    ...buildApiPayload(filters),
    search: filters.search.trim(),
  };

  const user = useSelector((state: any) => state.user);

  const { data: rawLeads, isPending, isError } = useQuery({
    queryKey: ["allLeads", payloadWithSearch, user],
    queryFn: ({ signal }) => getAllLeads(payloadWithSearch, signal),
    staleTime: 1000 * 60 * 5,
  });

  const leads: Lead[] = useMemo(() => transformLeads(rawLeads?.data ?? []), [rawLeads?.data]);
  const cardDetails: CardDetails = rawLeads?.aggregate as CardDetails;
  const totalLeads = rawLeads?.aggregate.total || 0;

  const activeCardKey = filters.status != null
    ? STATUS_TO_CARD_KEY[filters.status]
    : undefined;

  return (
    <>
      <AllLeadsPageHeader totalLeads={totalLeads} />

      <div className="flex flex-col w-full h-full gap-6 p-3 pb-10 max-[360px]:px-2 sm:p-6 sm:pb-10 bg-[#F8FAFC]">

        <CardSection
          cardDetails={cardDetails || 0}
          isPending={isPending}
          onCardClick={handleFilterChange}
          activeCardKey={activeCardKey}
        />

        <div className="grid w-full grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white px-3 py-4 shadow-sm max-[360px]:px-2 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
          <div className="flex min-w-0 items-start gap-3">
            <ViewsTabs />
          </div>

          <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-3 lg:w-auto lg:justify-end">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <AllLeadsFilterSection onReset={discardSearchDraft} />
              <Button
                variant="outline"
                size="sm"
                className={`h-9 px-3 gap-2 font-medium ${hasAppliedFilters
                    ? "text-red-600 border-red-200 bg-red-50 hover:bg-red-100"
                    : "text-slate-600 border-slate-200 hover:bg-slate-50 bg-white"
                  }`}
                onClick={() => {
                  discardSearchDraft();
                  resetFilters({ preserveOtherParams: false });
                }}
              >
                <IconRefresh size={14} />
                Reset
              </Button>
              <DateFilter />
            </div>
            <div className="w-full max-w-full min-w-0 sm:w-96">
              <LeadSearch
                key={`${view}:${searchResetCount}`}
                value={filters.search}
                onCommit={commitSearch}
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <AppliedFiltersSummary />
          </div>
        </div>

        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-0">
          {isError && !rawLeads ? (
            <p role="alert" className="p-8 text-center text-sm">
              Could not load leads. Please try again.
            </p>
          ) : (
            <AllLeadsTable
              columns={allLeadsColumns}
              data={leads}
              isPending={isPending}
              total={totalLeads}
              highlightedRowIds={highlightedRowIds}
              onRowClick={(row) => {
                const currentIds = JSON.parse(
                  sessionStorage.getItem("clicked_lead_ids") || "[]",
                );
                if (!currentIds.includes(String(row.id))) {
                  const newIds = [...currentIds, String(row.id)];
                  sessionStorage.setItem(
                    "clicked_lead_ids",
                    JSON.stringify(newIds),
                  );
                }
                sessionStorage.setItem("last_clicked_lead_id", String(row.id));
                navigate(`/lead-details/${row.id}`);
              }}
            />
          )}
        </div>
      </div>
    </>
  );
};

export default AllLeads;
