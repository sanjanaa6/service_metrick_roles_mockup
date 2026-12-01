/** Who a purpose-of-visit reason is offered to in the mobile apps. */
export type PurposeVisibility = "SA" | "BSA" | "Both";

export interface PurposeOfVisit {
  id: number;
  reason: string;
  is_active: boolean;
  visible_to: PurposeVisibility;
  created_at: string;
}

export interface CreatePurposeOfVisitPayload {
  reasons: string[];
  visible_to?: PurposeVisibility;
}

export interface CreatePurposeOfVisitResult {
  created: PurposeOfVisit[];
  skipped: string[];
}

export interface UpdatePurposeOfVisitPayload {
  reason?: string;
  is_active?: boolean;
  visible_to?: PurposeVisibility;
}
