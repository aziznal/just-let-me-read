import { jlmrDate_isoInstantNow, jlmrDate_msBetween, type Schema_JlmrDate_IsoInstant } from "./iso-instant";

/** How long ago `at` was, in words such as "5 min ago". */
export function jlmrDate_timeAgo(at: Schema_JlmrDate_IsoInstant): string {
  const minutes = Math.floor(jlmrDate_msBetween(at, jlmrDate_isoInstantNow()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}
