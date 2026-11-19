import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { useCallback, useState } from "react";

import { bookDownloader_syncNow } from "@/modules/library/book-downloader";
import { bookUploadSender_requestAndWait } from "@/modules/library/book-upload-sender";
import { DownloadRunOutcomes } from "@/modules/library/types/download-run-outcome";
import { type SyncNowOutcome, SyncNowOutcomes } from "@/modules/library/types/sync-now-outcome";
import { serverTrackingSender_requestAndWait } from "@/modules/tracking/server-tracking-sender";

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
    if (!tracking || !uploads || downloads === DownloadRunOutcomes.Failed) return onDone(SyncNowOutcomes.Failed);
    onDone(downloads === DownloadRunOutcomes.Waiting ? SyncNowOutcomes.Waiting : SyncNowOutcomes.Synced);
  }, [userId, syncing, onDone]);

  return { syncing, syncNow };
}
