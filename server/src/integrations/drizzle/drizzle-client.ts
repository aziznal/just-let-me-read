import { drizzle } from "drizzle-orm/postgres-js";
import type { PgAsyncDatabase } from "drizzle-orm/pg-core";
import type { PostgresJsQueryResultHKT } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "#/lib/env.ts";

export const constants_dbPool = {
  // Five users share one server process, so a small pool never queues.
  MAX_CONNECTIONS: 10,
} as const;

// Vite reloads modules in dev, and each reload would open a fresh pool, so the pool lives on the process.
const processWide = globalThis as typeof globalThis & { jlmrDbClient?: ReturnType<typeof postgres> };

const client = (processWide.jlmrDbClient ??= postgres(env.DATABASE_URL, { max: constants_dbPool.MAX_CONNECTIONS }));

export const db = drizzle({ client });

// What a service receives as `ctx.db`. The pool and a transaction both fit this type.
export type DatabaseClient = PgAsyncDatabase<PostgresJsQueryResultHKT>;
