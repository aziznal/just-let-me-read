import type { Schema_SetBookShelf } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Puts one book on a shelf. A null shelf moves the book to "Unsorted". */
export async function service_serverLibrary_moveBook(ctx: { orpc: typeof orpcClient }, args: Schema_SetBookShelf) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.setBookShelf(args));
  if (requestError) return err({ reason: "server-library/move-book/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-library/move-book/rejected" });

  return ok(undefined);
}
