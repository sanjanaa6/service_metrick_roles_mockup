/** Today's IST calendar date (YYYY-MM-DD), whatever the device timezone. */
export const getCurrentDate = (now = new Date()) => istDate(now);

export const IST = "Asia/Kolkata";

/** Show an instant (API timestamp) in IST, whatever the browser timezone. */
export const formatIstDateTime = (
  value: string | Date,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" },
  locale = "en-IN",
) => new Date(value).toLocaleString(locale, { ...options, timeZone: IST });

/** IST calendar date (YYYY-MM-DD) of an instant. */
export const istDate = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** First day of current month YYYY-MM-DD (for backdated expiry default) */
export const getFirstDayOfMonth = () => {
  return `${getCurrentDate().slice(0, 8)}01`;
};
