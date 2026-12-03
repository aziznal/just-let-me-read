import type { Schema_EditBook } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Saves the user's own title and cover hue for one book. Null puts back the file's title or the automatic hue. */
export async function service_serverLibrary_editBook(ctx: { orpc: typeof orpcClient }, args: Schema_EditBook) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.editBook(args));
  if (requestError) return err({ reason: "server-library/edit-book/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-library/edit-book/rejected" });

  return ok(undefined);
}
