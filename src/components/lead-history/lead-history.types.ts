export interface LeadHistoryItemData {
  id: string;
  fromStatus: string;
  toStatus: string;
  notes: string;
  followUpDate?: string;
  updatedBy: {
    name: string;
    avatar?: string;
    initials?: string;
  };
  reason: string;
  createdAt: string;
}

// API Response Types
export interface LeadHistoryApiUser {
  id: number;
  name: string;
  email: string;
  emp_id: string;
}

export interface LeadHistoryApiReason {
  createdAt: string;
  updatedAt: string;
  createdBy: null;
  updatedBy: null;
  id: number;
  status: string;
  reason: string;
}

export interface LeadHistoryApiItem {
  createdAt: string;
  updatedAt: string;
  createdBy: null;
  updatedBy: null;
  id: number;
  lead_type: string;
  status_update_from: string;
  status_update_to: string;
  lead_notes: string | null;
  update_notes: string | null;
  follow_up_date: string | null;
  old_state: Record<string, unknown>;
  new_state: Record<string, unknown>;
  history_type: string;
  user: LeadHistoryApiUser;
  branch: {
    id: number;
    name: string;
  };
  update_reason: LeadHistoryApiReason | null;
  leadpics: unknown[];
}

export interface LeadHistoryApiResponse {
  success: boolean;
  data: LeadHistoryApiItem[];
}
