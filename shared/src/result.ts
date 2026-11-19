// Errors are values in jlmr (CONVENTIONS.md, Server code). A Result is a tuple: the error on the
// left, the data on the right, and exactly one of the two is null.
export type Result<Success, Err extends { reason: string }> = [Err, null] | [null, Success];

export type AnyResult = Result<unknown, { reason: string }>;
export type OkValue<R extends AnyResult> = R extends [null, infer S] ? S : never;
export type ErrValue<R extends AnyResult> = R extends [infer E extends { reason: string }, null] ? E : never;

/** Use in switch default branches so missing cases become type errors. */
export function exhaustiveGuard(_value: never): never {
  throw new Error(`Reached exhaustiveGuard with an unexpected value: ${JSON.stringify(_value)}`);
}

export function ok<Success>(data: Success): Result<Success, never> {
  return [null, data];
}

export function err<const Reason extends string, Err extends { reason: Reason }>(error: Err): Result<never, Err> {
  return [error, null];
}

/** Returns the data, or throws the error's message when the Result failed. */
export function okOrThrow<R extends AnyResult>(result: R): OkValue<R> {
  if (result[0] !== null) {
    const error = result[0];

    if ("message" in error && typeof error.message === "string") {
      throw new Error(error.message, { cause: error });
    }

    throw new Error("An unknown error has occurred", { cause: error });
  }

  const data = result[1];

  // A service with nothing to return hands back ok(undefined), so a null here is a malformed Result.
  if (data === null) {
    throw new Error("Invalid state: received [null, null] as a Result.");
  }

  return data as OkValue<R>;
}

export async function tryCatch<Success>(promise: () => Promise<Success>) {
  try {
    return ok(await promise());
  } catch (error) {
    return err(caughtError(error, "try-catch"));
  }
}

export function tryCatchSync<Success>(fn: () => Success) {
  try {
    return ok(fn());
  } catch (error) {
    return err(caughtError(error, "try-catch-sync"));
  }
}

// The reason is a placeholder on purpose. Seeing it in a client means a tryCatch error reached
// that client, and the original error can carry database or env details.
export function caughtError<const Source extends string>(error: unknown, source: Source) {
  return {
    reason: `YOU-SHOULD-NOT-SEE-THIS-ERROR-CODE (${source})` as const,
    message: error instanceof Error ? error.message : `An unknown error occurred. ${String(error)}`,
    originalError: error,
  };
}
