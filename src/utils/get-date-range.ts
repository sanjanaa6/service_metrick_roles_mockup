import { addDays, addMonths, endOfMonth, format, parseISO, startOfMonth, subDays } from "date-fns";
import { getCurrentDate } from "./get-current-date";

const fmt = (d: Date) => format(d, "yyyy-MM-dd");

/**
 * Preset ranges as IST calendar days (YYYY-MM-DD). Today's IST date is parsed as a local-midnight
 * Date, so date-fns does plain calendar arithmetic on it and format() returns the same days on
 * any browser timezone. The end is exclusive (the next day) unless inclusiveEnd is set.
 */
const getDateRange = (value: string, options?: { inclusiveEnd?: boolean }) => {
  const today = parseISO(getCurrentDate());
  const end = (d: Date) => fmt(options?.inclusiveEnd ? d : addDays(d, 1));

  switch (value) {
    case "today":
      return { start: fmt(today), end: end(today) };
    case "yesterday": {
      const yesterday = subDays(today, 1);
      return { start: fmt(yesterday), end: end(yesterday) };
    }
    case "this-week":
      return { start: fmt(subDays(today, 7)), end: end(today) };
    case "this-month":
      return { start: fmt(startOfMonth(today)), end: end(today) };
    case "last-month": {
      const first = startOfMonth(addMonths(today, -1));
      return { start: fmt(first), end: end(endOfMonth(first)) };
    }
    case "next-30-days":
      return { start: fmt(today), end: end(addDays(today, 30)) };
    case "next-month": {
      const first = startOfMonth(addMonths(today, 1));
      return { start: fmt(first), end: end(endOfMonth(first)) };
    }
    default:
      return null;
  }
};

export default getDateRange;
