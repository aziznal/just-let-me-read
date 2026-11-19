import { z } from "zod";

import { err, ok, okOrThrow } from "../result";

// A point in time as `2026-09-04T10:00:00.000Z`. Always UTC and always milliseconds, so two values
// compare and sort as plain strings.
//
// Take the factory where a field names what went wrong in its own words.
// `schema_jlmrDate_isoInstant` is the same schema with zod's own messages.
//
// The brand sits on the input type too, so a form field holding a moment stays branded.
export const jlmrDate_zodIsoInstant = (error?: z.core.$ZodErrorMap) =>
  z.iso.datetime({ error }).brand<"iso-instant", "inout">();

export const schema_jlmrDate_isoInstant = jlmrDate_zodIsoInstant();
export type Schema_JlmrDate_IsoInstant = z.infer<typeof schema_jlmrDate_isoInstant>;

export function jlmrDate_dateToIsoInstant(date: Date) {
  if (Number.isNaN(date.getTime())) {
    return err({ reason: "iso-instant/invalid-date", message: "That date could not be read." });
  }

  return ok(schema_jlmrDate_isoInstant.parse(date.toISOString()));
}

// `new Date()` reads the clock, so the conversion has no failing branch to hand back.
export function jlmrDate_isoInstantNow(): Schema_JlmrDate_IsoInstant {
  return okOrThrow(jlmrDate_dateToIsoInstant(new Date()));
}

/** Milliseconds from `from` to `to`. Negative when `to` is earlier. */
export function jlmrDate_msBetween(from: Schema_JlmrDate_IsoInstant, to: Schema_JlmrDate_IsoInstant): number {
  return Date.parse(to) - Date.parse(from);
}
