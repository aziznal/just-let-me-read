import type { Schema_RenameShelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Renames one of the reader's shelves. */
export async function service_serverShelves_rename(ctx: { orpc: typeof orpcClient }, args: Schema_RenameShelf) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.renameShelf(args));
  if (requestError) return err({ reason: "server-shelves/rename/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-shelves/rename/rejected" });

  return ok(undefined);
}
