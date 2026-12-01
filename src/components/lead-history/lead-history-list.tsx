import { LeadHistoryItem } from "./lead-history-item";
import { type LeadHistoryItemData } from "./lead-history.types";

interface LeadHistoryListProps {
  histories: LeadHistoryItemData[];
}

export const LeadHistoryList = ({ histories }: LeadHistoryListProps) => {
  if (histories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
        <p className="text-sm">No history records found</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {histories.map((history) => (
        <LeadHistoryItem key={history.id} data={history} />
      ))}
    </div>
  );
};

export default LeadHistoryList;
