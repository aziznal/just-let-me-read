import type { Schema_DeleteShelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Deletes a shelf. Its books move to "Unsorted". */
export async function service_serverShelves_delete(ctx: { orpc: typeof orpcClient }, args: Schema_DeleteShelf) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.deleteShelf(args));
  if (requestError) return err({ reason: "server-shelves/delete/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-shelves/delete/rejected" });

  return ok(undefined);
}
