/**
 * Formats a number as Indian Rupee (INR) currency string
 * @param value The numeric value to format
 * @param includeSymbol Whether to include the ₹ symbol (default: true)
 * @returns Formatted currency string
 */
export const formatINR = (value: number, includeSymbol: boolean = true): string => {
  const formatted = value.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });
  return includeSymbol ? `₹${formatted}` : formatted;
};
