import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: ["src/modules/**/db/*.ts"],
  out: "./database/migrations",
  dialect: "sqlite",
  driver: "expo",
});
