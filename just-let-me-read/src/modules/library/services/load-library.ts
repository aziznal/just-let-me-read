import { err, ok, tryCatch } from "@jlmr/shared/result";
import { asc } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_libraryBook } from "../db";

/** Every book in the library, oldest first. */
export async function service_library_load(ctx: { db: DatabaseClient }) {
  const [loadError, books] = await tryCatch(() =>
    ctx.db.select().from(table_libraryBook).orderBy(asc(table_libraryBook.addedAt)),
  );
  if (loadError) return err({ reason: "library/load/load-failed" });

  return ok(books);
}
