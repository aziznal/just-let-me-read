import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import * as Network from "expo-network";
import { useEffect, useSyncExternalStore } from "react";

import { bookUploadSender_request, bookUploadSender_snapshot, bookUploadSender_subscribe } from "./book-upload-sender";

// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/network/
export function useBookUploadSync(userId: Schema_User["id"] | null) {
  useEffect(() => {
    if (!userId) return;

    bookUploadSender_request(userId);

    const network = Network.addNetworkStateListener((state) => {
      if (state.isInternetReachable) bookUploadSender_request(userId);
    });

    return () => network.remove();
  }, [userId]);
}

export function useBookUploads() {
  return useSyncExternalStore(bookUploadSender_subscribe, bookUploadSender_snapshot);
}
