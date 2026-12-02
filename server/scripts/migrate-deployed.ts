// Applies pending migrations in a deployed container, before the server starts. The deployed image
// has no drizzle-kit config or .env, so this reads only DATABASE_URL. drizzle-orm's migrator records
// migrations in the same table as `pnpm drizzle:migrate`, so either one sees what the other applied.
// Docs: https://orm.drizzle.team/docs/migrations
import path from "node:path";

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (url === undefined) throw new Error("DATABASE_URL is not set.");

const client = postgres(url, { max: 1 });
await migrate(drizzle({ client }), {
  migrationsFolder: path.join(import.meta.dirname, "../database/migrations"),
});
await client.end();
console.log("Migrations applied.");
