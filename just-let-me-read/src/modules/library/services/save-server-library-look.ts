import type { Schema_SaveLibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Saves the reader's library look for every device. */
export async function service_serverLibrary_saveLook(ctx: { orpc: typeof orpcClient }, args: Schema_SaveLibraryLook) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.saveLibraryLook(args));
  if (requestError) return err({ reason: "server-library/save-look/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-library/save-look/rejected" });

  return ok(undefined);
}
