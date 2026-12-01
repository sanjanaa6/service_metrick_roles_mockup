/** Whole number inside [min, max] from a text field; null when empty, invalid or out of range. */
export function parseValue(text: string, min: number, max: number, options?: RuleOptions): number | null {
  const t = text.trim();
  if (!/^\d{1,3}$/.test(t)) return null;
  const n = Number(t);
  return n >= min && n <= max && (!options || options.some((choice) => choice.value === n)) ? n : null;
}

export type RuleUnit = "days" | "elapsed_days" | "years" | "month" | "day" | "flag" | "choice";
type RuleOptions = { value: number; label: string }[];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function describeValue(value: number, unit: RuleUnit, options?: RuleOptions): string {
  const option = options?.find((choice) => choice.value === value);
  if (option) return option.label;
  if (unit === "month") return MONTHS[value - 1] ?? String(value);
  if (unit === "day" && value === 31) return "Last day of month";
  if (unit === "day") return `Day ${value}`;
  if (unit === "flag") return value === 1 ? "On" : "Off";
  if (unit === "choice") return String(value);
  if (unit === "elapsed_days") return value === 0 ? "No minimum" : `${value} ${value === 1 ? "day" : "days"}`;
  if (unit === "days" && value === 0) return "same day only";
  const one = unit === "days" ? "day" : "year";
  return `${value} ${value === 1 ? one : unit}`;
}

/** Short label next to the input and in column headings: what the number means. */
export function unitHint(unit: RuleUnit, min: number, max: number): string {
  if (unit === "month") return "month (1 to 12)";
  if (unit === "day") return `day of month (${min} to ${max})`;
  if (unit === "flag") return "1 = on, 0 = off";
  if (unit === "elapsed_days") return "24-hour days";
  return unit;
}

/** Short sentence for a value, used in toasts and confirmations. */
export const describeChange = (value: number | null, unit: RuleUnit, defaultValue: number, options?: RuleOptions) =>
  value === null ? `back to the default (${describeValue(defaultValue, unit, options)})` : `to ${describeValue(value, unit, options)}`;

/**
 * "Was" and "now" for one history row. A missing value means the level above applied: the built-in
 * value for an organization default, the organization default for a branch override.
 */
export function describeTransition(
  change: { oldValue: number | null; newValue: number | null; branchId: number | null },
  unit: RuleUnit,
  defaultValue: number,
  options?: RuleOptions,
): { from: string; to: string } {
  const inherited = change.branchId === null ? `Built-in (${describeValue(defaultValue, unit, options)})` : "Organization default";
  const show = (v: number | null) => (v === null ? inherited : describeValue(v, unit, options));
  return { from: show(change.oldValue), to: show(change.newValue) };
}

/** Date and time in IST, the zone every day window in the rules uses. */
export const formatWhen = (iso: string) =>
  `${new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST`;
