import { z } from "zod";

// Date format: yyyy-mm-dd
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

// Enum values for insurance_protect
const InsuranceProtectEnum = z.enum(["Toyota Protect", "Non Toyota Protect"]);

// Helper to convert null to undefined and validate dates
const optionalDateString = z
  .string()
  .regex(dateRegex, "Date must be in yyyy-mm-dd format")
  .optional()
  .or(z.literal(undefined));

const optionalString = z
  .string()
  .min(1, "String cannot be empty")
  .optional()
  .or(z.literal(undefined));

// Insurance Payload Schema
export const InsuranceUpdatePayloadSchema = z.object({
  insurance_provider: optionalString,
  insurance_policy_number: optionalString,
  first_party_expiry_date: optionalDateString,
  third_party_expiry_date: optionalDateString,
  insurance_protect: InsuranceProtectEnum.optional().or(z.literal(undefined)),
});

// Emission Payload Schema
export const EmissionUpdatePayloadSchema = z.object({
  expiry_date: optionalDateString,
});

// FC (Fitness Certificate) Payload Schema
export const FCUpdatePayloadSchema = z.object({
  expiry_date: optionalDateString,
});

// Battery Payload Schema
export const BatteryUpdatePayloadSchema = z.object({
  expiry_date: optionalDateString,
});

// Extended Warranty Payload Schema
export const ExtendedWarrantyUpdatePayloadSchema = z.object({
  oe_warranty_expiry: optionalDateString,
});

// Type inference from schemas
export type InsuranceUpdatePayload = z.infer<typeof InsuranceUpdatePayloadSchema>;
export type EmissionUpdatePayload = z.infer<typeof EmissionUpdatePayloadSchema>;
export type FCUpdatePayload = z.infer<typeof FCUpdatePayloadSchema>;
export type BatteryUpdatePayload = z.infer<typeof BatteryUpdatePayloadSchema>;
export type ExtendedWarrantyUpdatePayload = z.infer<typeof ExtendedWarrantyUpdatePayloadSchema>;

/**
 * Safely builds an insurance payload by filtering out invalid values
 * Returns null if no valid fields remain after filtering
 */
export function buildInsurancePayload(
  values: Record<string, string | null>,
  originalData: Record<string, string | undefined>
): InsuranceUpdatePayload | null {
  const payload: Record<string, string | undefined> = {};

  // Helper to add field if changed and not null/empty
  const addIfChanged = (key: string, originalKey?: string) => {
    const value = values[key];
    const originalValue = originalData[originalKey || key];

    if (value !== originalValue) {
      // Convert null or empty string to undefined
      payload[key] = value === null || value === "" ? undefined : value;
    }
  };

  addIfChanged("insurance_provider");
  addIfChanged("insurance_policy_number");
  addIfChanged("expiry_date", "third_party_expiry_date");
  addIfChanged("first_party_expiry_date");

  // Handle insurance_protect separately with enum validation
  if (values.insurance_protect !== originalData.insurance_protect) {
    const protectResult = InsuranceProtectEnum.safeParse(values.insurance_protect);
    if (protectResult.success) {
      payload.insurance_protect = protectResult.data;
    } else if (values.insurance_protect === null || values.insurance_protect === "") {
      // Explicitly set to undefined to clear the value
      payload.insurance_protect = undefined;
    }
    // Invalid non-empty values are filtered out (not added to payload)
  }

  // Validate the entire payload
  const result = InsuranceUpdatePayloadSchema.safeParse(payload);

  if (!result.success) {
    console.warn("Insurance payload validation failed:", result.error.issues);
    return null;
  }

  // Check if any actual fields are present (not just undefined)
  const hasValidFields = Object.entries(result.data).some(
    ([_, value]) => value !== undefined
  );

  return hasValidFields ? result.data : null;
}

/**
 * Safely builds an emission payload by filtering out invalid values
 */
export function buildEmissionPayload(
  values: Record<string, string | null>,
  originalData: Record<string, string | undefined>
): EmissionUpdatePayload | null {
  const payload: Record<string, string | undefined> = {};

  if (values.expiry_date !== originalData.expiry_date) {
    payload.expiry_date = values.expiry_date === null || values.expiry_date === ""
      ? undefined
      : values.expiry_date;
  }

  const result = EmissionUpdatePayloadSchema.safeParse(payload);

  if (!result.success) {
    console.warn("Emission payload validation failed:", result.error.issues);
    return null;
  }

  const hasValidFields = Object.entries(result.data).some(
    ([_, value]) => value !== undefined
  );

  return hasValidFields ? result.data : null;
}

/**
 * Safely builds an FC payload by filtering out invalid values
 */
export function buildFCPayload(
  values: Record<string, string | null>,
  originalData: Record<string, string | undefined>
): FCUpdatePayload | null {
  const payload: Record<string, string | undefined> = {};

  if (values.expiry_date !== originalData.expiry_date) {
    payload.expiry_date = values.expiry_date === null || values.expiry_date === ""
      ? undefined
      : values.expiry_date;
  }

  const result = FCUpdatePayloadSchema.safeParse(payload);

  if (!result.success) {
    console.warn("FC payload validation failed:", result.error.issues);
    return null;
  }

  const hasValidFields = Object.entries(result.data).some(
    ([_, value]) => value !== undefined
  );

  return hasValidFields ? result.data : null;
}

/**
 * Safely builds a battery payload by filtering out invalid values
 */
export function buildBatteryPayload(
  values: Record<string, string | null>,
  originalData: Record<string, string | undefined>
): BatteryUpdatePayload | null {
  const payload: Record<string, string | undefined> = {};

  if (values.battery_expiry_date !== originalData.battery_expiry_date) {
    payload.expiry_date = values.battery_expiry_date === null || values.battery_expiry_date === ""
      ? undefined
      : values.battery_expiry_date;
  }

  const result = BatteryUpdatePayloadSchema.safeParse(payload);

  if (!result.success) {
    console.warn("Battery payload validation failed:", result.error.issues);
    return null;
  }

  const hasValidFields = Object.entries(result.data).some(
    ([_, value]) => value !== undefined
  );

  return hasValidFields ? result.data : null;
}

/**
 * Safely builds an extended warranty payload by filtering out invalid values
 */
export function buildExtendedWarrantyPayload(
  values: Record<string, string | null>,
  originalData: Record<string, string | undefined>
): ExtendedWarrantyUpdatePayload | null {
  const payload: Record<string, string | undefined> = {};

  if (values.oe_warranty_expiry !== originalData.oe_warranty_expiry) {
    payload.oe_warranty_expiry = values.oe_warranty_expiry === null || values.oe_warranty_expiry === ""
      ? undefined
      : values.oe_warranty_expiry;
  }

  const result = ExtendedWarrantyUpdatePayloadSchema.safeParse(payload);

  if (!result.success) {
    console.warn("Extended warranty payload validation failed:", result.error.issues);
    return null;
  }

  const hasValidFields = Object.entries(result.data).some(
    ([_, value]) => value !== undefined
  );

  return hasValidFields ? result.data : null;
}
