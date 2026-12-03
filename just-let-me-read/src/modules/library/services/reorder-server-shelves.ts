import type { Schema_ReorderShelves } from "@jlmr/shared/modules/library/schemas/shelf";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Saves a new order for the reader's shelves. */
export async function service_serverShelves_reorder(ctx: { orpc: typeof orpcClient }, args: Schema_ReorderShelves) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.reorderShelves(args));
  if (requestError) return err({ reason: "server-shelves/reorder/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-shelves/reorder/rejected" });

  return ok(undefined);
}
