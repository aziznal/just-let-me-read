import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import * as Network from "expo-network";
import { useEffect, useSyncExternalStore } from "react";

import { bookDownloader_request, bookDownloader_snapshot, bookDownloader_subscribe } from "./book-downloader";

// Any network change asks too, so joining Wi-Fi starts the waiting downloads.
// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/network/
export function useBookDownloadSync(userId: Schema_User["id"] | null) {
  useEffect(() => {
    if (!userId) return;

    bookDownloader_request(userId);

    const network = Network.addNetworkStateListener((state) => {
      if (state.isInternetReachable) bookDownloader_request(userId);
    });

    return () => network.remove();
  }, [userId]);
}

export function useBookDownloader() {
  return useSyncExternalStore(bookDownloader_subscribe, bookDownloader_snapshot);
}
