import { constants_lastRead } from "@jlmr/shared/modules/tracking/constants";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";
import { withTimeout } from "@/lib/with-timeout";


/** The book last read on any device, from the server (LS6). */
export async function service_lastRead_get(ctx: { orpc: typeof orpcClient }) {
  const [requestError, result] = await tryCatch(() =>
    withTimeout(constants_lastRead.REQUEST_TIMEOUT_MS, (signal) => ctx.orpc.library.getLastRead(undefined, { signal })),
  );
  // A timeout lands here too.
  if (requestError) return err({ reason: "last-read/get/request-failed" });
  const [getError, data] = result;
  if (getError) return err({ reason: "last-read/get/rejected" });

  return ok(data);
}
