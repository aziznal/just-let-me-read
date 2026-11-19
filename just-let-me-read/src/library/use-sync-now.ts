import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { useCallback, useState } from "react";

import { bookDownloader_syncNow } from "@/modules/library/book-downloader";
import { bookUploadSender_requestAndWait } from "@/modules/library/book-upload-sender";
import { serverTrackingSender_requestAndWait } from "@/modules/tracking/server-tracking-sender";

// The library's "Sync" button and pull-to-refresh (card 03 U9). Runs the reading-spot send, the
// uploads and the download check at once, through the same senders the automatic triggers use, so
// a tap during an automatic run waits for that run instead of starting a second one.

export type SyncNowOutcome = "synced" | "waiting" | "failed";

export function useSyncNow(userId: Schema_User["id"] | null, onDone: (outcome: SyncNowOutcome) => void) {
  const [syncing, setSyncing] = useState(false);

  const syncNow = useCallback(async () => {
    if (userId === null || syncing) return;
    setSyncing(true);
    const [tracking, uploads, downloads] = await Promise.all([
      serverTrackingSender_requestAndWait(userId),
      bookUploadSender_requestAndWait(userId),
      bookDownloader_syncNow(userId),
    ]);
    setSyncing(false);
    if (!tracking || !uploads || downloads === "failed") return onDone("failed");
    onDone(downloads === "waiting" ? "waiting" : "synced");
  }, [userId, syncing, onDone]);

  return { syncing, syncNow };
}
