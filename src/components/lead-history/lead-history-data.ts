import { type LeadHistoryItemData } from "./lead-history.types";

export const dummyLeadHistories: LeadHistoryItemData[] = [
  {
    id: "1",
    fromStatus: "Target",
    toStatus: "Hot",
    notes:
      "Customer showed strong interest in the premium plan. Mentioned they are comparing with competitors but prefer our pricing. Scheduled follow-up call for next week.",
    followUpDate: "2026-02-20",
    updatedBy: {
      name: "John Smith",
      initials: "JS",
    },
    reason: "Customer Interest",
    createdAt: "2026-02-13T10:30:00Z",
  },
  {
    id: "2",
    fromStatus: "Hot",
    toStatus: "Follow Up",
    notes:
      "Customer requested time to discuss with their team. They have budget approval pending. Need to send additional documentation about enterprise features.",
    followUpDate: "2026-02-18",
    updatedBy: {
      name: "Sarah Johnson",
      initials: "SJ",
    },
    reason: "Internal Discussion",
    createdAt: "2026-02-10T14:15:00Z",
  },
  {
    id: "3",
    fromStatus: "Follow Up",
    toStatus: "Confirmed",
    notes:
      "Great news! Customer approved the proposal. Contract is being reviewed by their legal team. Expect signature by end of week.",
    updatedBy: {
      name: "Mike Davis",
      initials: "MD",
    },
    reason: "Proposal Accepted",
    createdAt: "2026-02-08T09:45:00Z",
  },
  {
    id: "4",
    fromStatus: "Target",
    toStatus: "Cold",
    notes:
      "Initial outreach completed. Customer not currently looking for solutions but agreed to keep in touch for future reference.",
    followUpDate: "2026-04-15",
    updatedBy: {
      name: "Emily Brown",
      initials: "EB",
    },
    reason: "Not Ready",
    createdAt: "2026-02-05T16:20:00Z",
  },
  {
    id: "5",
    fromStatus: "Cold",
    toStatus: "Reconnect",
    notes:
      "Reached out after 3 months. Customer situation has changed - they are now actively evaluating solutions. Re-engaged successfully.",
    followUpDate: "2026-02-25",
    updatedBy: {
      name: "John Smith",
      initials: "JS",
    },
    reason: "Changed Requirements",
    createdAt: "2026-02-01T11:00:00Z",
  },
  {
    id: "6",
    fromStatus: "Confirmed",
    toStatus: "Converted",
    notes:
      "Contract signed! Customer is now officially onboarded. Handed over to implementation team. Welcome call scheduled.",
    updatedBy: {
      name: "Sarah Johnson",
      initials: "SJ",
    },
    reason: "Deal Closed",
    createdAt: "2026-01-28T13:30:00Z",
  },
  {
    id: "7",
    fromStatus: "Target",
    toStatus: "Out of Reach",
    notes:
      "Multiple attempts to contact failed. Phone disconnected, emails bouncing. Marking as unreachable after 5 attempts.",
    updatedBy: {
      name: "Mike Davis",
      initials: "MD",
    },
    reason: "No Response",
    createdAt: "2026-01-25T15:45:00Z",
  },
  {
    id: "8",
    fromStatus: "Hot",
    toStatus: "Closed",
    notes:
      "Customer decided to go with a competitor offering. Lost the deal due to pricing concerns. Lessons learned documented.",
    updatedBy: {
      name: "Emily Brown",
      initials: "EB",
    },
    reason: "Lost to Competitor",
    createdAt: "2026-01-22T10:15:00Z",
  },
];
