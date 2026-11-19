import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import * as Network from "expo-network";
import { useEffect, useSyncExternalStore } from "react";

import { bookDownloader_request, bookDownloader_snapshot, bookDownloader_subscribe } from "./book-downloader";

// Looks for books to download when the user signs in or the app starts signed in, and whenever the
// network changes, so joining Wi-Fi starts the waiting downloads. The library screen also asks on
// every visit.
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

/** The downloader's state, for the library screen. */
export function useBookDownloader() {
  return useSyncExternalStore(bookDownloader_subscribe, bookDownloader_snapshot);
}
