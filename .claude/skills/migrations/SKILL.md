---
name: migrations
description: >-
  Write, generate and apply Drizzle migrations the jlmr way, and avoid the
  Postgres traps around them: a narrowing change failing on existing rows, a
  renamed migration folder replaying, and raw SQL that typecheck cannot see.
  Use whenever editing a module's `db/`, generating or applying a migration,
  hand-writing migration SQL, or renaming a table or column.
---

# Migrations

A migration is a folder under the server package's migrations folder, holding a `migration.sql` and a `snapshot.json`. `pnpm drizzle:generate` writes one migration from the Drizzle tables in every module's `db/`. `pnpm drizzle:migrate` applies every migration the target database has no record of.

Both scripts live in `server/package.json`. Always go through the scripts. Never run `drizzle-kit` directly and never edit a `snapshot.json`.

## Generate, then apply

1. Edit the module's `db/`.
2. Run `pnpm drizzle:generate`. When drizzle-kit cannot tell a rename from a new table or column, it asks in the terminal. A run without a terminal exits and prints a hint for each open decision. Bring those decisions to the owner.
3. Run `pnpm drizzle:migrate`. Generating never applies the migration it writes.

`drizzle:migrate` runs the pending migrations in one transaction. A failing statement rolls back the whole run, and the database records none of the migrations. Fix the SQL and run `drizzle:migrate` again.

Migrations run freely against the local compose database. A migration against any hosted database needs the owner's go-ahead first. Never run a script that resets or overwrites a database. The owner runs those.

## Hand-written SQL

Hand-written statements are allowed for data moves, backfills and functions. Walk the owner through every hand-written statement in the chat, line by line, before running the migration. Write hand-written statements in lowercase (CONVENTIONS.md, Database). Generated statements stay exactly as generated.

Try a hand-written statement against the local database inside `begin; … rollback;` before it goes into the migration. psql with `-v ON_ERROR_STOP=1` stops at the first real error.

## A narrowing change needs the owner's decision on existing rows

A narrowing change limits what a column may hold: dropping an enum value, adding `not null`, adding a check constraint, or tightening a type. Postgres rejects the whole statement when a single existing row breaks the new shape. A clean local run proves nothing about a database with other data.

Before generating a narrowing change:

1. Count the rows that break the new shape, in the widest database you can reach.
2. Present the count and the options to the owner: delete the rows, or remap them to a value that survives.
3. Put the chosen `delete` or `update` in the migration as its first statement, ahead of the type change.

## A migration is identified by its folder name

`drizzle:migrate` applies every migration whose folder name has no row in `drizzle.__drizzle_migrations`. Nothing compares file contents.

1. Renaming a migration folder makes every database that already ran the migration run it again.
2. Editing the SQL of an applied migration re-runs nothing, so the edit never reaches a database that already applied the migration.
3. A folder with an older timestamp that arrives after newer ones is applied against a schema the newer migrations already changed.

## Raw SQL is invisible to typecheck

A raw SQL string that hard-codes a table or column name is opaque to TypeScript and to Drizzle. A rename that passes `pnpm typecheck` can still break that string at runtime.

Interpolate names from the schema: `${table_x}` and `${table_x.column}` inside a Drizzle `sql` template.

A rename still needs a sweep for the old SQL name across the server package, leaving the migrations folder out. Grep for the bare name after `from`, `join`, `into`, `update` and `references`, anchored on word boundaries.

## Checklist

- [ ] `pnpm drizzle:migrate` ran after `pnpm drizzle:generate`
- [ ] A narrowing change starts with the `delete` or `update` the owner chose
- [ ] Every hand-written statement is lowercase and was walked through with the owner
- [ ] No migration folder was renamed
- [ ] A table or column rename was followed by the raw-SQL sweep
