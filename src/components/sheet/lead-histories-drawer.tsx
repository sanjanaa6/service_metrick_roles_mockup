import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { LeadHistoryList } from "@/components/lead-history/lead-history-list";
import { getLeadHistories } from "@/services/queries/getLeadHistories";
import { mapLeadHistoriesResponse } from "@/components/lead-history/lead-history-mapper";
import type { LeadHistoryApiResponse } from "@/components/lead-history/lead-history.types";

interface LeadHistoriesDrawerProps {
  label: string;
  leadId: number;
}

const LeadHistoriesDrawer = ({ label, leadId }: LeadHistoriesDrawerProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["leadHistories", leadId],
    queryFn: () =>
      getLeadHistories({
        leadId,
        historyType: "status_change",
      }),
    enabled: isOpen && !!leadId,
    staleTime: 1000 * 60 * 5,
  });

  // Map API response to component format
  const histories = useMemo(() => {
    if (!data) return [];
    return mapLeadHistoriesResponse(data as LeadHistoryApiResponse);
  }, [data]);

  // Console.log the response when data changes
  useEffect(() => {
    if (data) {
      console.log("Lead histories response:", data);
      console.log("Mapped histories:", histories);
    }
  }, [data, histories]);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          className="bg-white text-slate-700 border-slate-200 shadow-sm hover:bg-slate-50 font-semibold h-9 rounded-md px-4 capitalize"
        >
          {label}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="data-[side=bottom]:max-h-[50vh] data-[side=top]:max-h-[50vh] sm:max-w-lg"
      >
        <SheetHeader>
          <SheetTitle className="text-xl">Lead History</SheetTitle>
          <SheetDescription>
            View the complete history of status changes and updates for this
            lead.
          </SheetDescription>
        </SheetHeader>
        <div className="no-scrollbar overflow-y-auto px-4 mt-4">
          <LeadHistoryList histories={histories} />
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default LeadHistoriesDrawer;
