import { type AnyResult, caughtError, err, type ErrValue, ok, type OkValue, type Result } from "@jlmr/shared/result";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";

// Wrap every database call. The caught error is logged here, so the caller only returns its own reason.
export async function tryCatchDb<Success>(promise: () => Promise<Success>) {
  try {
    return ok(await promise());
  } catch (error) {
    console.error("tryCatchDb", error);
    return err(caughtError(error, "try-catch-db"));
  }
}

class TransactionRollback<Err extends { reason: string }> extends Error {
  readonly failure: Err;

  constructor(failure: Err) {
    super(failure.reason);
    this.failure = failure;
  }
}

// Runs the callback in one transaction. Drizzle rolls back only on a throw, so a returned err is
// thrown here, caught below, and handed back with its reason intact.
// Docs: https://orm.drizzle.team/docs/transactions
export async function tryCatchDbTransaction<R extends AnyResult>(
  db: DatabaseClient,
  callback: (tx: DatabaseClient) => Promise<R>,
): Promise<Result<OkValue<R>, ErrValue<R> | ReturnType<typeof caughtError<"try-catch-db-transaction">>>> {
  try {
    const data = await db.transaction(async (tx) => {
      const [failure, success] = await callback(tx);
      if (failure) throw new TransactionRollback(failure);
      return success as OkValue<R>;
    });
    return ok(data);
  } catch (error) {
    if (error instanceof TransactionRollback) return err(error.failure as ErrValue<R>);

    console.error("tryCatchDbTransaction", error);
    return err(caughtError(error, "try-catch-db-transaction"));
  }
}
