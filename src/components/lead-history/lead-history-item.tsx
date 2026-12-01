import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusFlag } from "@/components/flags/status-flag";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import { type LeadHistoryItemData } from "./lead-history.types";
import { format, parseISO } from "date-fns";
import { formatIstDateTime } from "@/utils/get-current-date";

interface LeadHistoryItemProps {
  data: LeadHistoryItemData;
}

export const LeadHistoryItem = ({ data }: LeadHistoryItemProps) => {
  const {
    fromStatus,
    toStatus,
    notes,
    followUpDate,
    updatedBy,
    reason,
    createdAt,
  } = data;

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    try {
      // an instant: show it in IST
      return formatIstDateTime(dateString, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }, "en-US");
    } catch {
      return dateString;
    }
  };

  const formatFollowUpDate = (dateString: string) => {
    try {
      // a calendar date: read the YYYY-MM-DD part as a local date, never through UTC
      return format(parseISO(dateString.slice(0, 10)), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  return (
    <Card className="shadow-none border mb-4">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusFlag status={fromStatus} />
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <StatusFlag status={toStatus} />
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{formatDate(createdAt)}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {notes && (
          <div className="mb-4">
            <p className="text-sm text-gray-700 leading-relaxed">{notes}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 text-sm">
          {followUpDate && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span className="text-base font-bold">
                Follow-up: {formatFollowUpDate(followUpDate)}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={updatedBy.avatar} alt={updatedBy.name} />
              <AvatarFallback className="text-xs bg-gray-200 text-gray-700">
                {updatedBy.initials || getInitials(updatedBy.name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-muted-foreground">{updatedBy.name}</span>
          </div>

          {reason && (
            <div className="inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700">
              {reason}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default LeadHistoryItem;
