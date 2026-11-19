---
name: services-and-orpc-handlers
description: >-
  How to split a feature between services (`service_namespace_verb` functions
  in `modules/<feature>/services/` holding the business logic) and adapters
  (oRPC handlers in `orpc.ts`, TanStack Start loaders, scripts), and how the
  web app and the Expo app call them (`clientFn_x` options). Use when writing
  or editing an oRPC handler, a service, or a `clientFn_x`, extracting logic
  out of a handler, adding business logic anywhere, or when two surfaces need
  the same operation.
---

# Services and oRPC handlers

A service holds business logic. A service is a plain function that does the thing and returns a `Result`. The service knows what to do and nothing about who is asking or how they arrived: no session, no request, no HTTP status. Everything the service needs is a parameter.

An adapter is whatever calls a service: an oRPC handler, a TanStack Start loader, a script, a client component. The adapter resolves who is asking, authorizes them, calls the service, and turns the service's reason into a message a person can read.

| Id | Layer | Job |
|----|-------|-----|
| A1 | Adapter (`orpc.ts`, loader, script) | Resolve the user, authorize, call the service, write the message. |
| A2 | Service (`services/*.ts`) | The business logic. |

Any business logic belongs in a service. A handler is thin glue.

## Naming

A service is named `service_<namespace>_<verbPhrase>`, one per file. The function name is namespaced, then short. The file name spells the domain out, because a file name has to make sense in a search result where the folder is not visible:

```text
modules/locations/services/
  get-book-location.ts    → service_locations_get
  save-book-location.ts   → service_locations_save
```

The file is `<verb>-<domain>-<rest>.ts`, never a bare `get.ts`.

The namespace is the domain the service acts on, in camelCase. The namespace carries the context the verb would otherwise repeat. Typing `service_locations_` lists everything the locations domain can do.

## The signature

A service takes two objects. `ctx` holds what the service needs in order to run. `args` holds what the service is asked to do.

```typescript
export async function service_locations_get(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User['id']; bookId: Schema_Book['id'] },
) {
  /* … */
}
```

`ctx` holds only what this service depends on: a `db`, the storage client, a logger. A service with no dependencies takes no `ctx`. Pure logic with no I/O is still a service.

## Rules

### Every field in `args` comes from a schema

`id: string` accepts a book id, a user id, an empty string. Declare the domain's field types once in a zod schema and index into the inferred type:

```typescript
// Bad: values that happen to be strings and numbers
args: { bookId: string; page: number }

// Good: each field says what it is, and the id is branded
args: { bookId: Schema_Book['id']; page: Schema_ReadingLocation['page'] }
```

Make the brand flow instead of casting it in:

1. oRPC input schemas use the same schema's field (`bookId: schema_book.shape.id`). The handler receives a branded value while clients still send a plain string.
2. Columns carry `.$type<Schema_Book['id']>()`, so a selected or returned id is already branded.
3. A `value as Schema_Book['id']` cast means one of the two is missing. Fix the source.

### One schema file per domain

`schemas/<domain>.ts` holds the base schema and one named schema for each operation: `get`, `create`, `update`, `delete`, plus whatever else the domain has. Each operation schema is composed from the base with `.pick`, `.extend` or `.shape`.

Two operation schemas that are identical today stay separate. One schema per operation lets the operations diverge without a rename.

### The subject is a parameter, and the parameter is the authorization

A service never reads auth. An operation scoped to a user takes `userId` as an argument. The `where user_id = args.userId` the service writes is the authorization. The adapter proves the caller may pass that `userId`, by sitting on `procedure_protected` and passing the session's user id.

### Errors carry a reason, never a message

A service fails with `err({ reason: '<namespace>/<verb-phrase>/<what-failed>' })` and nothing else. The adapter turns the reason into words. The reason mirrors the function name, so a search for the exact string lands on the one place that emits it.

Give each failure its own reason. `…/insert-failed` and `…/upload-failed` are worth the extra lines, because the reason is what an error report shows.

A service with nothing to return returns `ok(undefined)`, never `ok(null)`. `okOrThrow` reads a `null` data slot as a malformed Result and throws.

### No service opens a transaction

The adapter decides whether work runs in a transaction. When two or more writes must land together, the adapter wraps them with `tryCatchDbTransaction` from `lib/result.ts`, never a bare `db.transaction()`:

```typescript
const [failure, saved] = await tryCatchDbTransaction(context.db, async (tx) => {
  const [bookErr] = await service_books_create({ db: tx }, { … });
  if (bookErr) return err(bookErr);

  return service_locations_save({ db: tx }, { … });
});
```

The callback returns Results and never throws. Rolling back requires a throw, so the helper throws internally and hands the error back with its `reason` intact.

A service runs on whatever `ctx.db` it receives, a pool or a transaction. A service must not open a transaction itself. A `.transaction()` inside a transaction is a savepoint, and a service returning `err` makes drizzle release a savepoint that Postgres already aborted. The reason is then lost behind "current transaction is aborted".

Keep a transaction short. An open transaction pins one Postgres connection, so a slow call, such as a MinIO upload, goes between transactions, never inside one.

### Query with the plain builder, and check the error and the data apart

Query with `db.select().from(…)`, never `db.query.*`.

Wrap every database call in `tryCatchDb`, which logs the caught error itself. Log any other `tryCatch*` error with `jlmrLogError` before returning your own `err`.

Check the error and the data in two separate `if`s, never `if (findErr || !existing)`. Each check maps to a different reason:

```typescript
const [findErr, rows] = await tryCatchDb(() =>
  ctx.db.select().from(table_book).where(eq(table_book.id, args.bookId)).limit(1),
);
if (findErr) return err({ reason: 'books/get/load-failed' });

const book = rows[0];
if (!book) return err({ reason: 'books/get/not-found' });
```

### Read and check before you write

Every check that can fail, such as not-found, not-yours or too-large, comes before the first write. A failed check then has nothing to undo.

When a check cannot come first, scope the write so it is its own check. An `update … where id = … and user_id = …` with `.returning()` that comes back empty says the row was not the caller's.

### Side effects that leave the database happen after the transaction

Writing to MinIO, sending a request to a third party, or anything else a rollback cannot undo does not belong inside a transaction. The adapter runs the side effect after the service returns `ok`.

### Callers check every Result

Destructure and check every service Result. A Result left unchecked needs a comment that says why.

### Service to service passes the same `ctx`

A service that calls another passes `ctx` straight through, so both run on the same connection and see each other's writes.

## The adapter

An oRPC handler holds four things: the tier, the input schema, the call, and the message.

### Pick the tightest tier

Each handler builds on a procedure tier from `integrations/orpc/procedure.ts`:

1. `procedure_public`: no auth.
2. `procedure_protected`: any signed-in user. The tier reads the better-auth session and puts the user on `context.auth`.

Every tier puts the database on `context.db`. A new tier is a structural decision, so ask the owner.

### The handler

```typescript
export const orpc_getLocation = procedure_protected
  .route({ method: 'GET' })
  .input(schema_getLocation)
  .handler(async ({ context: { auth, db }, input }) => {
    const [loadErr, location] = await service_locations_get(
      { db },
      { userId: auth.userId, bookId: input.bookId },
    );

    if (loadErr) {
      const reason = loadErr.reason;

      switch (reason) {
        case 'locations/get/not-found':
          return err({ reason, message: 'This book has no saved location.' });
        case 'locations/get/load-failed':
          return err({ reason, message: 'The location could not be loaded.' });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(location);
  });
```

The reason passes through unchanged. The adapter adds only the `message`, at the error check, next to the return.

A read procedure, whose router key starts with get, find, list or search, uses `.route({ method: 'GET' })`.

### Never hand a `tryCatch*` error to the client

A `tryCatch*` error still carries the original exception, which can leak database or env details. Return your own `err({ reason, message })`.

### Let inference type the handler

Do not annotate the handler's return type, and do not `as const` a reason. `err` already infers a literal reason.

### Map reasons to messages with an exhaustive `switch`

1. Bind the reason to a local first (`const reason = loadErr.reason`). Switching on `loadErr.reason` narrows `loadErr` itself to `never` in the `default`, and `exhaustiveGuard` can then not be called.
2. Reasons that share a message share a stacked `case`.
3. A service with one reason still gets a `switch` when it is likely to grow.

### The input schema is named, never inlined

Name the input schema in `schemas/<domain>.ts`, so the `.input()` call is one line. A finished `orpc.ts` ideally imports no `z` at all.

## The client side

The web app and the Expo app both reach a handler through `clientFn_x` options in the module's `client-fn.ts`. The options wrap the oRPC client and unwrap the Result with `okOrThrow`, which throws the `message` on failure.

The Expo app imports only the router's type from the server package, so no server code reaches the phone bundle.

A query for a `procedure_protected` handler waits for the session before it fires, so a signed-out screen never sends a request that answers 401. The hooks that enforce this live in `integrations/tanstack-query/`, built when TanStack Query arrives.

A mutation's error is always shown to the user. No global toast reports a failed request.

## Checklist

- [ ] `services/<verb>-<domain>-<rest>.ts`, one exported `service_<namespace>_<verbPhrase>` function
- [ ] `(ctx, args)`, with no `ctx` if the service depends on nothing
- [ ] Every `args` field indexed off a schema type, and ids branded
- [ ] No auth and no request inside the service
- [ ] Every failure has its own `err({ reason })`, with no `message`
- [ ] `ok(undefined)` when there is nothing to return
- [ ] No `.transaction()` inside a service. The adapter uses `tryCatchDbTransaction`
- [ ] Every check before the first write, and side effects after the transaction
- [ ] Nested service calls pass `ctx` through
- [ ] Every caller destructures and checks the Result
- [ ] The adapter maps reasons to messages with a `switch` and `exhaustiveGuard`
- [ ] `db.select().from(…)` inside `tryCatchDb`, with error and data checked in two `if`s
- [ ] No `tryCatch*` error returned to the client as is
- [ ] The tightest procedure tier
- [ ] The `.input()` names a schema from `schemas/<domain>.ts`
