// Re-export payload types from validation module
// These types are inferred from Zod schemas for type safety
export type {
  InsuranceUpdatePayload,
  EmissionUpdatePayload,
  FCUpdatePayload,
  BatteryUpdatePayload,
  ExtendedWarrantyUpdatePayload,
} from "@/lib/validation/policy-validations";
