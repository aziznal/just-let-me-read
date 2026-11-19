import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import { useEffect, useState } from "react";

import migrations from "../../../database/migrations/migrations";

import { appDb } from "./drizzle-client";

type AppDbMigrations = { status: "migrating" } | { status: "ready" } | { status: "failed"; message: string };

// Brings the database up to the newest migration. Drizzle's own useMigrations hook types its
// argument with a journal that drizzle-kit 1.0 no longer writes, so this hook calls migrate.
export function useAppDbMigrations(): AppDbMigrations {
  const [state, setState] = useState<AppDbMigrations>({ status: "migrating" });

  useEffect(() => {
    migrate(appDb(), migrations).then(
      () => setState({ status: "ready" }),
      (error: unknown) => setState({ status: "failed", message: String(error) }),
    );
  }, []);

  return state;
}
