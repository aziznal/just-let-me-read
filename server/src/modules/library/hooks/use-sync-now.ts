import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { serverTrackingSender_requestAndWait } from "#/modules/tracking/server-tracking-sender.ts";

/**
 * The "Sync" button. Sends the reading sessions that wait, then reloads the library and the last
 * read. The web keeps no book copies, so nothing downloads.
 */
export function useSyncNow(userId: Schema_User["id"], onDone: (synced: boolean) => void) {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  async function syncNow() {
    setSyncing(true);
    const sent = await serverTrackingSender_requestAndWait(userId);
    const reloaded = await queryClient
      .refetchQueries({ queryKey: ["library"] }, { throwOnError: true })
      .then(() => true)
      .catch(() => false);
    setSyncing(false);
    onDone(sent && reloaded);
  }

  return { syncing, syncNow };
}
