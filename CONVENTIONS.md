# Conventions

These rules cover architecture, naming, and the patterns to follow in every package of jlmr. They are ported from the udao rules, which the owner wrote and reads fluently. A rule applies wherever it fits: the Expo app, the server package (TanStack Start, which also serves the web app later), and the shared package.

Skills in [.claude/skills/](./.claude/skills/) hold the step-by-step detail. This file names the skill to load where one exists.

## Where code lives

Each package uses the same top-level vocabulary. In the Expo app the folders sit under `src/`, next to the `src/app/` routes.

| Id | Folder | Holds |
|----|--------|-------|
| W1 | `modules/<feature>/` | Business and features: books, locations, the reader, auth. |
| W2 | `lib/modules/<capability>/` | Capabilities with no business in them, such as storage. Same folder vocabulary as `modules/`, one tier down. |
| W3 | `lib/` | Technical building blocks that are not modules: `result.ts`, `logger/`, `date-and-time/`, `design-tokens/`. |
| W4 | `integrations/<tool>/` | All wiring for a framework or a third-party tool: drizzle, oRPC, better-auth, TanStack Query, TanStack Start. |

The test for W1 against W2 is the subject matter. Code that knows about books, reading, or users belongs in `modules/`. Code that would work unchanged in any other app belongs in `lib/modules/`.

A module contains only the folders it needs, drawn from this vocabulary:

- `db/`: Drizzle tables (`table_x`) and Postgres enums (`pgEnum_x`).
- `schemas/`: zod schemas.
- `types/`: enums and domain types. Load the `enum-creation` skill.
- `orpc.ts`: the module's oRPC handlers (`orpc_x`) and the `router_x` that composes them.
- `services/`: the module's logic as plain functions, one `service_x` per file.
- `components/`: React components for the feature's screens.
- `hooks/`: hooks that more than one component reads, one `useX` per file. A hook used by one component stays in that component's file. One exception: a web hook that copies an Expo app hook keeps the Expo app's file name and folder, so a change carries over between the apps by file name (card 05 WD9).
- `client-fn.ts`: client query and mutation options as `clientFn_x`, wrapping the oRPC client.
- `store.ts`: client state, when the feature needs some.
- `constants.ts`: the module's `constants_x` objects.
- `<concern>.ts` at the module root: plain logic for one concern, with no I/O, such as `jump-guard.ts` or `session-tracker.ts`. A service or a hook calls the logic and does the I/O.
- `<runner>.ts` at the module root: a background job that keeps state in the module and runs one job at a time, such as `book-downloader.ts` or `book-upload-sender.ts`. Each trigger in the app asks the runner for a run. A screen reads the runner's state through `useSyncExternalStore`.

### Import paths

| Id | Package | Prefix | Example |
|----|---------|--------|---------|
| W5 | Expo app | `@/`, a TypeScript path alias for `src/` | `import { env } from "@/lib/env";` |
| W6 | `server/` | `#/`, a Node subpath import declared in `server/package.json`, with the file extension written out | `import { env } from "#/lib/env.ts";` |
| W7 | `shared/` | The package name and an `exports` entry | `import { ok } from "@jlmr/shared/result";` |

The Expo app type-checks the server's router type, so the app's `tsc` reads server files. A TypeScript path alias applies to every file one `tsc` run reads, so a server `@/` would resolve into the app's `src/`. A subpath import resolves against the nearest `package.json`, so `#/` always means the server's `src/`. Node resolves a subpath import to the exact file it names and adds no extension, and TypeScript follows Node. A server import therefore names its `.ts` or `.tsx` file, as any Node ESM import does. The `#/` prefix needs Node 24.14 or later (PROJECT.md D18).

A module's `db/` starts as one `index.ts`. The folder splits into one file per table when two modules need each other's tables, because the split breaks the import cycle.

### Decoupling from the framework

1. Framework and library setup lives in `integrations/`. A module reaches a framework through that wiring, never by configuring the framework itself.
2. `lib/` never imports from `modules/`. A building block that knows a feature can no longer serve every other feature.

### Structural decisions belong to the owner

Which module owns a thing, which tier a capability sits in, and where code shared by two modules goes are the owner's call. Ask with the candidate homes and one line of pros and cons for each.

No `helpers/` or `utils/` folder, and no `helpers.ts` or `utils.ts` file. Those names say that nobody decided where the code goes, so the file turns into a junk drawer. Put the code somewhere that names it: an operation in `services/`, SQL in `db/`. For anything that fits nowhere, ask the owner and bring a suggestion.

Two habits run through the layout:

- **Name the role.** A prefix plus a descriptive name is the documentation, so prefer a named function over an anonymous expression.
- **Factor, don't inline.** A repeated technical expression, such as a SQL fragment or a unit conversion, becomes one named function. One place keeps the expression correct, and inlined copies drift apart.

## Write less code

Seven habits, applied before the first line goes down.

1. **Ask whether the thing needs to exist.** Skip a feature nobody asked for, a config value that never changes, or a flag with one caller, and say in one line that you skipped it.
2. **Look for it in this codebase first.** The prefixes make the search cheap. Reimplementing what sits a few files over is the most common way a diff grows.
3. **Never add a dependency for what a few lines can do.** Reach for the standard library, then a platform feature, then a package already installed. A new package is a structural decision, so ask the owner first.
4. **A bug fix goes to the root cause.** Grep every caller of the function before editing it. One guard in the shared function is smaller than one guard per caller.
5. **Move a check earlier before building around it.** Run the check when the feature opens, rather than adding storage or a resume flow to survive a late failure. The server check stays as the last line of defence.
6. **Automate a step instead of relying on memory.** Prefer discovery, such as a glob that finds every table. Where discovery cannot work, propose a lint rule.
7. **A test guards an invariant that can still regress.** Skip a test for a mechanism the fix already removed.

Trace the whole flow before writing, then write the smallest thing that works. Input validation at a trust boundary, error handling that prevents data loss, accessibility basics, and security measures are never cut for size.

## Naming

Identifiers that recur across the codebase carry a prefix. Typing the prefix in autocomplete lists every member of the category: `table_` lists every table, and `orpc_` lists every handler.

| Id | Prefix | For |
|----|--------|-----|
| N1 | `table_x` | Drizzle tables. |
| N2 | `pgEnum_x` | Postgres enums, kept next to their table. |
| N3 | `orpc_x` | oRPC handlers, in the module's `orpc.ts`. |
| N4 | `router_x` | Module routers that compose `orpc_x` handlers, in the same `orpc.ts`. |
| N5 | `procedure_x` | Base procedure tiers, such as `procedure_public` and `procedure_protected`. |
| N6 | `middleware_x` | oRPC middleware. |
| N7 | `service_x` | Module logic, one per file in `services/`, named `service_<ns>_<verb>`. |
| N8 | `schema_x` | Zod schemas. The inferred type is `Schema_X`. |
| N9 | `clientFn_x` | Client query and mutation options, in `client-fn.ts`. |
| N10 | `query_x` | Functions that return composable SQL. |
| N11 | `constants_x` | The object holding one concern's constants. |
| N12 | `queryClient_x` | TanStack Query client accessors. |
| N13 | `jlmrDate_x` | Date helpers and date column builders in `lib/date-and-time/`. |
| N14 | `jlmrLog_x` | Logger functions in `lib/logger/`, such as `jlmrLogError`. |
| N15 | `JlmrIcon<Name>` | Icon components in `lib/design-tokens/icons/`. |
| N16 | `<fileName>_x` | Functions exported from a module-root `<concern>.ts` or `<runner>.ts`, prefixed with the file name in camelCase: `jump-guard.ts` exports `jumpGuard_check`, and `book-downloader.ts` exports `bookDownloader_request`. |

### Don't invent a pattern

A new prefix, folder role, naming scheme, or kind of wrapper is a structural decision, so ask the owner first. Bring the candidates with one line of pros and cons for each.

The thing to avoid is a one-off that reads like a convention: an unprefixed function in a category that has a prefix, or a wrapper written for a single call site. Use the pattern that exists or ask.

### Constants live on a `constants_x` object

No floating constants. A constant belongs on a `constants_x` object named for the concern it configures, so a call site reads `constants_library.MAX_TITLE_LENGTH`. Keys are `CAPITAL_SNAKE_CASE` and drop the part the object name already says. An example:

```typescript
export const constants_readerZoom = {
  MIN: 1,
  MAX: 6,
  SETTLE_MS: 220,
} as const;
```

One object per concern, not per module. Types and guards derived from the values stay plain top-level exports.

## Schemas and data

### A schema declares field types once

A `z.object` can exist only to declare a domain object's field types. Derive the type with `z.infer`, build variants with `.shape`, `.extend` and `.pick`, and read single field types out of the inferred type. Put `.optional()` and `.nullable()` on the variant that needs them, not on the base schema.

Each domain has one schema file: a base schema plus one schema per operation. Every `z.string()` carries a `.max()`, and the limit for each kind of field lives on `constants_textLength`.

### Domain schemas live in `shared/`

A schema that describes a domain thing, such as a user, a book or a reading session, lives in `shared/src/modules/<domain>/schemas/`, even while only one package imports it. The same goes for the domain's constants and date types. A package keeps only what no other package can know about: the server keeps its tables, env, services and handlers, and the app keeps its device-only schemas, such as `schema_libraryBook`. A schema placed by meaning never has to move the day a second package needs it.

### Brand every id

An id gets a brand the moment it exists: `z.uuid().brand('book-id')` on the schema, `.$type<Schema_Book['id']>()` on the primary key and on every foreign key pointing at it, and the branded type on any service argument carrying one. A mix-up between a book id and a user id then fails to compile. Never cast to a branded type. A cast means the source is unbranded, so brand the source.

### Dates are branded ISO strings

Every date-like value is a branded ISO string: an iso-instant (`2026-09-04T10:00:00.000Z`, always UTC) for a moment, an iso-date for a calendar day. Two iso-instants compare and sort as plain strings. `Date` objects, `.toISOString()` and zod date schemas appear only inside `lib/date-and-time/`. Date columns come only from the `jlmrDate_` column builders. The one exception is the tables better-auth owns, in `modules/auth/db/`, which use Drizzle's `timestamp` in Date mode because better-auth reads and writes `Date` objects.

### A timestamp beats a boolean

A state flag on a table is a nullable timestamp: `archived_at`, not `is_archived`. Null means no. A value means yes and says when. Use a boolean column only for a state with no moment attached.

### A `query_x` subquery names itself

A `query_x()` function that returns a subquery ends in `.as(alias)`, with the alias as a parameter defaulting to the SQL name. No call site writes `.as()`.

## Server code

A module's server logic is a thin oRPC handler in its `orpc.ts` that calls a `service_x`. Errors are values: a handler and a service return a `Result` built with `ok` and `err` from `lib/result.ts`, and never throw.

1. A service takes `(ctx, args)` and never reads auth or the request.
2. A service fails with `err({ reason: 'ns/verb/what' })` and no message.
3. The handler authorizes, calls the service, and maps each reason to a message in a `switch` that ends in `exhaustiveGuard`.
4. A service never opens a transaction. The caller passes the transaction in.
5. Checks run before writes. Side effects run after the transaction commits.

Load the `services-and-orpc-handlers` skill before writing or editing a handler, a service, or a `clientFn_x`.

Env vars are read through `lib/env.ts`, which validates them with zod through `@t3-oss/env-core`.

## Ports and env

Every port comes from an env file (PROJECT.md D13). Code, compose files, `package.json` scripts, and docs read the port from env and never write the number. A URL that needs a port is built from env too, such as `EXPO_PUBLIC_API_URL`.

1. The committed `.env.example` holds jlmr's default ports, in a range of its own, so jlmr does not collide with the other Docker projects on the owner's Mac.
2. Each developer copies `.env.example` to `.env`. `.env` stays out of git.
3. A collision is fixed by editing `.env` and nothing else.
4. A value built from other variables uses `${VAR}` inside `.env`, such as `DATABASE_URL`. Every loader jlmr uses expands `${VAR}`: `scripts/with-env.sh` through sh, docker compose, and the server through Vite's `loadEnv`.
5. A command in a doc names the variable, such as `adb reverse tcp:$JLMR_SERVER_PORT tcp:$JLMR_SERVER_PORT`, or runs a script that reads it.

## Design tokens

Screens take every color, text size, icon size, control size, touch area, layer and duration from `lib/design-tokens/`. The rules below come from the udao `globals.css` and its `lib/css/` files, translated to React Native. The web app gets a full design system later, in card [05-web-app](./plans/doing/05-web-app.md). Until then, no effort goes into web styling.

| Id | Token | Rule |
|----|-------|------|
| T1 | Colors | Colors are semantic roles, such as `background`, `foreground`, `muted`, `primary`, and `danger`, each with an `-fg` partner for text on top. Every role has a light and a dark value. A call site never writes a raw color. |
| T2 | Text | Text sizes come from a named scale (`heading1` to `heading4`, `body`, `small`). Each step fixes size, line height and weight together. |
| T3 | Icons | An icon is a `JlmrIcon<Name>` component, one file per icon, wrapping one glyph from the icon library. A raw import from the icon library outside the icons folder is an error. Icon sizes come from a small named scale tied to the text scale, and an icon refuses a free pixel size. Load the `icon-creation` skill. |
| T4 | Control sizes | Buttons and inputs take their height from a named scale. |
| T5 | Touch area | A control smaller than 48 dp keeps its visible size and reaches 48 dp with `hitSlop` from `constants_hitArea`. Android asks for 48 dp touch targets. |
| T6 | Layers | `zIndex` values come from one named list, such as `toolbar` and `overlay`. |
| T7 | Motion | Durations and easings come from named tokens, shared with the polish card [12-polish-and-motion](./plans/todo/12-polish-and-motion.md). |

A value that only one call site needs is the owner's call. Ask before writing the one-off value or adding a token.

The reader's dark mode inverts the page images (PROJECT.md D5). The app chrome around the pages takes its dark colors from T1.

## Small screens and extreme content

Every screen works at the smallest width the app supports and with the most awkward content a reader can create. A layout checked only on a laptop with short titles breaks on a phone or with a long title, and the reader finds the break first.

| Id | Check | Rule |
|----|-------|------|
| S1 | Narrow width | The web app works at 320 px wide. The Android app works on a phone in portrait. Nothing scrolls sideways, and nothing is cut off at the edge. |
| S2 | Wide width | The web app works at 1920 px wide. Content keeps a readable width instead of stretching. |
| S3 | Long text | A title, a shelf name or a file name of 200 characters, and a single word of 60 characters with no spaces, wrap or end in "…". Long text never pushes a control off screen. |
| S4 | Counts | A screen works with 0 items, 1 item and 500 items. A number such as a page count of 9999 fits its box. |
| S5 | Large text | The Android app works with the system font size at its largest setting. |
| S6 | Floating parts | A note, toolbar, popup or strip that floats over the page has a maximum width of the screen minus a margin. Centering with `left-1/2` and a translate limits the box to half the screen, so a floating part uses `inset-x-*` with `mx-auto w-fit` instead. |
| S7 | Crowded bars | A bar with more controls than fit at 320 px moves the extra controls into a "⋯" menu below a breakpoint. |

Checking a change means checking S1 to S7 for every screen the change touches. The report to the owner names the widths and the content cases that were checked, and names the ones that were skipped.

## Comments

The default is delete. Keep a comment only when the code cannot say the same thing, and put it on the line it is about. Comments are written in sentence case.

Load the `writing-comments` skill before adding or editing any comment or doc comment.

## Database

Write SQL in lowercase, keywords included. Generated SQL stays as generated.

Load the `migrations` skill before writing or generating a migration. Migrations run freely against the local compose database. Never run a script that resets or overwrites a database. The owner runs those.

## Commit messages

The owner writes the commits. When the owner asks for a message, use `<scope>: <message>`, with one of the scopes feat, refactor, fix, test, docs, chore and perf. Load the `commit` skill.

## Final code review

Load the `final-code-review` skill for a last pass over a change. The skill fixes code that breaks these rules where the fix is plain, and flags the rest for the owner.
