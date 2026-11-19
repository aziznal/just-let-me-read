import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import { pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "#/lib/db/timestamps.ts";
import { table_user } from "#/modules/auth/db/index.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

export const table_device = pgTable(
  "device",
  {
    userId: text("user_id")
      .$type<Schema_User["id"]>()
      .notNull()
      .references(() => table_user.id, { onDelete: "cascade" }),
    // The app creates the id on the first launch of an install. One install signed in to two
    // accounts is one device per account.
    id: uuid("id").$type<Schema_Device["id"]>().notNull(),
    name: text("name").notNull(),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.userId, table.id] })],
);
