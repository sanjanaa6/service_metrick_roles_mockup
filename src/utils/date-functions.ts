export const parseLocalDate = (value?: string) => {
  if (!value) return undefined;
  return new Date(value + "T00:00:00");
};

export { getCurrentDate } from "./get-current-date";

export const formatLocalDate = (date: Date) => date.toLocaleDateString("en-CA"); // e.g. "2025-02-28"

/** Convert an exclusive picker end to the last selected calendar day. */
export const lastSelectedDay = (end?: string) =>
  end ? format(subDays(parseISO(end), 1), "yyyy-MM-dd") : undefined;
import { format, parseISO, subDays } from "date-fns";
