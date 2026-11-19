import { drizzle, type ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

// The app's database is one SQLite file in the app's private storage, which Android never clears
// on its own. Writes on the one connection run in the order they were sent.
//
// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/
// Docs: https://orm.drizzle.team/docs/connect-expo-sqlite

const constants_dbFile = {
  NAME: "jlmr.db",
};

// What a service receives as `ctx.db`. The database and a transaction both fit this type.
export type DatabaseClient = ExpoSQLiteDatabase;

let opened: DatabaseClient | undefined;

// A function rather than a module constant. A release build loads every route in Node to export
// the web server manifest (app.json web.output), and SQLite does not exist there.
export function appDb(): DatabaseClient {
  if (opened) return opened;
  const client = openDatabaseSync(constants_dbFile.NAME);
  // SQLite ignores foreign keys unless each connection turns them on.
  client.execSync("pragma foreign_keys = on;");
  opened = drizzle(client);
  return opened;
}
