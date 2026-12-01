import {
  type LeadHistoryApiItem,
  type LeadHistoryApiResponse,
  type LeadHistoryItemData,
} from "./lead-history.types";

/**
 * Generates initials from user name (first two letters)
 * e.g., "Allen" -> "Al", "Allen Saju" -> "AS"
 */
const getInitials = (name: string): string => {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    // Single name - take first 2 letters
    return name.slice(0, 2).toUpperCase();
  }
  // Multiple names - take first letter of first and last name
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/**
 * Maps a single API history item to component format
 */
const mapLeadHistoryItem = (item: LeadHistoryApiItem): LeadHistoryItemData => {
  return {
    id: String(item.id),
    fromStatus: item.status_update_from,
    toStatus: item.status_update_to,
    notes: item.update_notes || "No notes found",
    followUpDate: item.follow_up_date || undefined,
    updatedBy: {
      name: item.user.name,
      initials: getInitials(item.user.name),
    },
    reason: item.update_reason?.reason || "No reason provided",
    createdAt: item.createdAt,
  };
};

/**
 * Maps the API response to an array of LeadHistoryItemData
 */
export const mapLeadHistoriesResponse = (
  response: LeadHistoryApiResponse,
): LeadHistoryItemData[] => {
  if (!response.success || !Array.isArray(response.data)) {
    return [];
  }

  return response.data.map(mapLeadHistoryItem);
};
