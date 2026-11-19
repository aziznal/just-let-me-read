import { drizzle, type ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/
// Docs: https://orm.drizzle.team/docs/connect-expo-sqlite

const constants_dbFile = {
  NAME: "jlmr.db",
};

export type DatabaseClient = ExpoSQLiteDatabase;

let opened: DatabaseClient | undefined;

// Opens on the first call, so importing this file has no side effects.
export function appDb(): DatabaseClient {
  if (opened) return opened;
  const client = openDatabaseSync(constants_dbFile.NAME);
  // Foreign keys stay off in SQLite until each connection turns them on.
  client.execSync("pragma foreign_keys = on;");
  opened = drizzle(client);
  return opened;
}
