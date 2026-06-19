import {
  format,
  formatDistanceToNowStrict,
  isThisYear,
  isToday,
  isYesterday,
} from "date-fns";

/** Short relative time for cards & feeds, e.g. "3h ago", "2d ago". */
export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return "just now";
  return `${formatDistanceToNowStrict(ts)} ago`;
}

/** Heading for a day-group in a timeline. */
export function dayHeading(ts: number): string {
  if (isToday(ts)) return "Today";
  if (isYesterday(ts)) return "Yesterday";
  if (isThisYear(ts)) return format(ts, "EEEE, MMM d");
  return format(ts, "MMM d, yyyy");
}

/** Stable key (YYYY-MM-DD) to bucket photos into day groups. */
export function dayKey(ts: number): string {
  return format(ts, "yyyy-MM-dd");
}

export function fullTimestamp(ts: number): string {
  return format(ts, "MMM d, yyyy · h:mm a");
}

export function clockTime(ts: number): string {
  return format(ts, "h:mm a");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
