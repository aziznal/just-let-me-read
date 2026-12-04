import type { Schema_JlmrDate_IsoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import { jlmrDate_timeAgo } from "@jlmr/shared/date-and-time/time-ago";
import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { orpcClient } from "@/integrations/orpc/client";
import { service_device_get } from "@/modules/device/services/get-device";
import type { Schema_LibraryBook } from "@/modules/library/schemas/library-book";
import { service_bookSpots_list } from "@/modules/tracking/services/list-book-spots";
import { jlmrText } from "@/lib/design-tokens/text";
import { constants_hitArea } from "@/lib/design-tokens/hit-area";

type OtherSpot = {
  deviceId: Schema_Device["id"];
  deviceName: Schema_Device["name"];
  location: Schema_ReadingLocation;
  endedAt: Schema_JlmrDate_IsoInstant;
};

type Spots = { status: "loading" } | { status: "ready"; others: OtherSpot[] } | { status: "error" };

type BookSpotsPanelProps = {
  contentHash: Schema_LibraryBook["contentHash"];
  currentPage: number;
  onGoToSpot: (location: Schema_ReadingLocation) => void;
  onClose: () => void;
};

export function BookSpotsPanel({ contentHash, currentPage, onGoToSpot, onClose }: BookSpotsPanelProps) {
  const [spots, setSpots] = useState<Spots>({ status: "loading" });

  useEffect(() => {
    let open = true;
    (async () => {
      const [deviceError, device] = await service_device_get();
      if (deviceError) {
        console.warn("Reading this device's id failed", deviceError.reason);
        if (open) setSpots({ status: "error" });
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
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.heading}>Spots in this book</Text>
        <Pressable onPress={onClose} accessibilityRole="button" hitSlop={constants_hitArea.TEXT}>
          <Text>Close</Text>
        </Pressable>
      </View>
      <ScrollView>
        <View style={styles.row}>
          <View style={styles.line}>
            <Text style={styles.device}>This device</Text>
            <Text>p. {currentPage + 1}</Text>
          </View>
          <Text style={styles.detail}>Here now</Text>
        </View>
        {spots.status === "loading" && <Text style={styles.message}>Loading other devices…</Text>}
        {spots.status === "error" && <Text style={styles.message}>Other devices cannot be loaded.</Text>}
        {spots.status === "ready" && spots.others.length === 0 && (
          <Text style={styles.message}>No other device has read this book.</Text>
        )}
        {spots.status === "ready" &&
          spots.others.map((spot) => (
            <Pressable
              key={spot.deviceId}
              onPress={() => onGoToSpot(spot.location)}
              accessibilityRole="button"
              style={styles.row}
            >
              <View style={styles.line}>
                <Text style={styles.device}>{spot.deviceName}</Text>
                <Text>p. {spot.location.page + 1}</Text>
              </View>
              <Text style={styles.detail}>{jlmrDate_timeAgo(spot.endedAt)}</Text>
            </Pressable>
          ))}
      </ScrollView>
    </View>
  );
}


const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: 300,
    maxWidth: "85%",
    backgroundColor: "#ffffff",
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "#d4d4d4",
    elevation: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#d4d4d4",
  },
  heading: {
    fontWeight: "600",
  },
  row: {
    gap: 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#d4d4d4",
  },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
  },
  device: {
    flex: 1,
    ...jlmrText.body,
  },
  detail: {
    color: "#737373",
  },
  message: {
    padding: 16,
    color: "#737373",
  },
});
