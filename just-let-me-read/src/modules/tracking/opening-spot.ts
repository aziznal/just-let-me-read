import type { Schema_JlmrDate_IsoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";

type BookSpot = {
  deviceId: Schema_Device["id"];
  deviceName: string;
  endLocation: Schema_ReadingLocation;
  endedAt: Schema_JlmrDate_IsoInstant;
};

/**
 * Where a book opens (LS8): the newest spot from another device when it is newer than this
 * device's spot, else this device's spot. `continuedFrom` is set only when another device won,
 * for the note that names that device.
 */
export function openingSpot_pick(args: {
  local: { location: Schema_ReadingLocation | null; updatedAt: Schema_JlmrDate_IsoInstant | null };
  /** Newest first, as the server sends them. */
  spots: BookSpot[];
  deviceId: Schema_Device["id"];
}) {
  const newestOther = args.spots.find((spot) => spot.deviceId !== args.deviceId);
  // Iso instants sort as strings.
  if (newestOther === undefined || (args.local.updatedAt !== null && args.local.updatedAt >= newestOther.endedAt)) {
    return { location: args.local.location, continuedFrom: null };
  }
  return {
    location: newestOther.endLocation,
    continuedFrom: { deviceName: newestOther.deviceName, localLocation: args.local.location },
  };
}
