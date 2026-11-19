import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import * as Network from "expo-network";
import { useEffect, useSyncExternalStore } from "react";

import { bookUploadSender_request, bookUploadSender_snapshot, bookUploadSender_subscribe } from "./book-upload-sender";

// Uploads the waiting PDFs when the user signs in or the app starts signed in, and when the network
// comes back (card 03 LS28). Adding a book asks for an upload too, from the library screen.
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

/** The upload sender's snapshot, for the library screen. */
export function useBookUploads() {
  return useSyncExternalStore(bookUploadSender_subscribe, bookUploadSender_snapshot);
}
