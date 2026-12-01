import { z } from "zod";

// Helper: strip non-digits before validating phone length
// If there are no digits (empty input), return undefined so optional/nullish
// schemas accept an empty field instead of failing validation.
const digitsOnlyPreprocess = (val: unknown) => {
  const digits = String(val ?? "").replace(/\D/g, "");
  return digits === "" ? undefined : digits;
};

// Preprocess digits and allow nullish inner value so empty input is accepted
export const phoneSchema = z.preprocess(
  digitsOnlyPreprocess,
  z.string().length(10, "Please enter valid number").nullish(),
);

// Preprocess empty string/null/undefined to undefined so empty email saves
// Preprocess empty values to undefined and allow nullish inner value
export const emailSchema = z.preprocess((val: unknown) => {
  if (val === "" || val == null) return undefined;
  return val;
}, z.string().email("Please enter valid email").nullish());


// Each config item can be { key: string, required?: boolean }
export const buildSchemaFromConfig = (
  config: Array<{ key: string; required?: boolean }>,
) => {
  const shape: Record<string, any> = {};

  config.forEach((item) => {
    // map by key pattern; keep default to optional string
    const key = item.key;
    const base = /phone|contact/i.test(key)
      ? phoneSchema
      : /email/i.test(key)
        ? emailSchema
        : z.string();

    // Use nullish to allow both null and undefined
    shape[key] = item.required ? base.nullish() : base.nullish();
  });

  return z.object(shape);
};

export const formatPhoneForSave = (value: unknown) => {
  const digits = digitsOnlyPreprocess(value);
  return digits ? `+91${digits}` : "";
};

export default {
  phoneSchema,
  emailSchema,
  buildSchemaFromConfig,
  formatPhoneForSave,
};
