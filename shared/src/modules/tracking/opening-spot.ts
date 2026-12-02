import type { Schema_JlmrDate_IsoInstant } from "../../date-and-time/iso-instant";
import type { Schema_Device } from "../device/schemas/device";
import type { Schema_ReadingLocation } from "../reader/schemas/reading-location";

type BookSpot = {
  deviceId: Schema_Device["id"];
  deviceName: string;
  endLocation: Schema_ReadingLocation;
  endedAt: Schema_JlmrDate_IsoInstant;
};

/** Where the reader last stopped in a book, when, and on which device. A null device is this device. */
export type StoppedAt = {
  location: Schema_ReadingLocation;
  at: Schema_JlmrDate_IsoInstant;
  deviceName: string | null;
};

type LocalSpot = { location: Schema_ReadingLocation | null; updatedAt: Schema_JlmrDate_IsoInstant | null };

type OpeningSpot = {
  location: Schema_ReadingLocation | null;
  continuedFrom: { deviceName: string; localLocation: Schema_ReadingLocation | null } | null;
  stoppedAt: StoppedAt | null;
};

/** Where a book opens from this device's spot alone, for when the server's spots are out of reach. */
export function openingSpot_local({ location, updatedAt }: LocalSpot): OpeningSpot {
  return {
    location,
    continuedFrom: null,
    stoppedAt: location === null || updatedAt === null ? null : { location, at: updatedAt, deviceName: null },
  };
}

/**
 * Where a book opens (LS8): the newest spot from another device when it is newer than this
 * device's spot, else this device's spot. `continuedFrom` is set only when another device won,
 * for the note that names that device. `stoppedAt` is the same spot with when and where the reader
 * stopped there, for the bookmark. A null `deviceName` means this device.
 */
export function openingSpot_pick(args: {
  local: LocalSpot;
  /** Newest first, as the server sends them. */
  spots: BookSpot[];
  deviceId: Schema_Device["id"];
}): OpeningSpot {
  const newestOther = args.spots.find((spot) => spot.deviceId !== args.deviceId);
  // Iso instants sort as strings.
  if (newestOther === undefined || (args.local.updatedAt !== null && args.local.updatedAt >= newestOther.endedAt)) {
    return openingSpot_local(args.local);
  }
  return {
    location: newestOther.endLocation,
    continuedFrom: { deviceName: newestOther.deviceName, localLocation: args.local.location },
    stoppedAt: { location: newestOther.endLocation, at: newestOther.endedAt, deviceName: newestOther.deviceName },
  };
}
