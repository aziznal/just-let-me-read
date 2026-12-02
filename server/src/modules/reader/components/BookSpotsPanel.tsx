import type { Schema_JlmrDate_IsoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import { jlmrDate_timeAgo } from "@jlmr/shared/date-and-time/time-ago";
import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { useEffect, useState } from "react";

import { orpcClient } from "#/integrations/orpc/client.ts";
import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";
import { service_browserDevice_get } from "#/modules/device/services/get-browser-device.ts";
import { service_bookSpots_list } from "#/modules/tracking/services/list-book-spots.ts";

type OtherSpot = {
  deviceId: Schema_Device["id"];
  deviceName: Schema_Device["name"];
  location: Schema_ReadingLocation;
  endedAt: Schema_JlmrDate_IsoInstant;
};

type Spots = { status: "loading" } | { status: "ready"; others: OtherSpot[] } | { status: "error" };

type BookSpotsPanelProps = {
  contentHash: Schema_Book["contentHash"];
  currentPage: number;
  onGoToSpot: (location: Schema_ReadingLocation) => void;
  onClose: () => void;
};

/** Each device's spot in the book (I9). */
export function BookSpotsPanel({ contentHash, currentPage, onGoToSpot, onClose }: BookSpotsPanelProps) {
  const [spots, setSpots] = useState<Spots>({ status: "loading" });

  useEffect(() => {
    let open = true;
    (async () => {
      const [deviceError, device] = service_browserDevice_get();
      if (deviceError) {
        console.warn("Reading this browser's device id failed", deviceError.reason);
        setSpots({ status: "error" });
        return;
      }
      const [spotsError, result] = await service_bookSpots_list({ orpc: orpcClient }, { contentHash });
      if (!open) return;
      if (spotsError) {
        console.warn("Loading the book's spots failed", spotsError.reason);
        setSpots({ status: "error" });
        return;
      }
      setSpots({
        status: "ready",
        others: result.spots
          .filter((spot) => spot.deviceId !== device.id)
          .map((spot) => ({
            deviceId: spot.deviceId,
            deviceName: spot.deviceName,
            location: spot.endLocation,
            endedAt: spot.endedAt,
          })),
      });
    })();
    return () => {
      open = false;
    };
  }, [contentHash]);

  return (
    <aside className="absolute inset-y-0 right-0 z-panel flex w-80 max-w-[85%] flex-col border-l border-border bg-background shadow-lg">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <h2 className="text-heading4">Spots in this book</h2>
        <JlmrButton variant="text" size="sm" onClick={onClose}>
          Close
        </JlmrButton>
      </div>
      <div className="overflow-y-auto">
        <div className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
          <span className="flex justify-between gap-4">
            <span>This browser</span>
            <span>p. {currentPage + 1}</span>
          </span>
          <span className="text-muted">Here now</span>
        </div>
        {spots.status === "loading" && <p className="p-4 text-muted">Loading other devices…</p>}
        {spots.status === "error" && <p className="p-4 text-muted">Other devices cannot be loaded.</p>}
        {spots.status === "ready" && spots.others.length === 0 && (
          <p className="p-4 text-muted">No other device has read this book.</p>
        )}
        {spots.status === "ready" &&
          spots.others.map((spot) => (
            <button
              key={spot.deviceId}
              type="button"
              className="flex w-full cursor-pointer flex-col gap-0.5 border-b border-border px-4 py-3 text-left hover:bg-surface"
              onClick={() => onGoToSpot(spot.location)}
            >
              <span className="flex w-full justify-between gap-4">
                <span className="truncate">{spot.deviceName}</span>
                <span>p. {spot.location.page + 1}</span>
              </span>
              <span className="text-muted">{jlmrDate_timeAgo(spot.endedAt)}</span>
            </button>
          ))}
      </div>
    </aside>
  );
}

