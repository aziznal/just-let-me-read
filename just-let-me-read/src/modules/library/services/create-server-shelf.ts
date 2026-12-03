import type { Schema_CreateShelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Creates a shelf at the end of the reader's shelves. */
export async function service_serverShelves_create(ctx: { orpc: typeof orpcClient }, args: Schema_CreateShelf) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.createShelf(args));
  if (requestError) return err({ reason: "server-shelves/create/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-shelves/create/rejected" });

  return ok(answer[1].shelf);
}
