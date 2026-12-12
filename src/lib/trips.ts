import { formatDayLabel } from "@/lib/utils";

export const MAX_TRIP_DAYS = 21;

export function formatTripDates(start: string, end: string): string {
  const short: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  if (start === end) return formatDayLabel(start, short);
  return `${formatDayLabel(start, short)} – ${formatDayLabel(end, short)}`;
}
