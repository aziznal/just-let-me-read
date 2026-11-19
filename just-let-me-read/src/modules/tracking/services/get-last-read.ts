import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

import { constants_lastRead } from "../constants";

/** The book last read on any device, from the server (LS6). */
export async function service_lastRead_get(ctx: { orpc: typeof orpcClient }) {
  const [requestError, result] = await tryCatch(() =>
    Promise.race([
      ctx.orpc.library.getLastRead(),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Timed out")), constants_lastRead.REQUEST_TIMEOUT_MS);
      }),
    ]),
  );
  // A timeout lands here too.
  if (requestError) return err({ reason: "last-read/get/request-failed" });
  const [getError, data] = result;
  if (getError) return err({ reason: "last-read/get/rejected" });

  return ok(data);
}
