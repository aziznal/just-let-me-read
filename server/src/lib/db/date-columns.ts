import { customType } from "drizzle-orm/pg-core";
import { okOrThrow } from "@jlmr/shared/result";
import {
  jlmrDate_dateToIsoInstant,
  type Schema_JlmrDate_IsoInstant,
} from "@jlmr/shared/date-and-time/iso-instant";

// A timestamptz column that reads and writes iso instants. Postgres hands the driver its own text
// form, `2026-09-04 10:00:00.123456+00`, so the read path normalizes to the iso form and rounds
// microseconds to milliseconds. Drizzle has no error channel on a read, and Postgres only hands back
// readable timestamps, so the conversion throws.
export const jlmrDate_pgInstant = customType<{ data: Schema_JlmrDate_IsoInstant; driverData: string }>({
  dataType: () => "timestamp with time zone",
  fromDriver: (value) => okOrThrow(jlmrDate_dateToIsoInstant(new Date(value))),
  toDriver: (value) => value,
});
