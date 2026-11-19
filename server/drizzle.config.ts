import { defineConfig } from "drizzle-kit";

import { env } from "./src/lib/env";

export default defineConfig({
  schema: ["src/modules/**/db/*.ts", "src/lib/**/db/*.ts"],
  out: "./database/migrations",
  dialect: "postgresql",
  dbCredentials: { url: env.DATABASE_URL },
});
