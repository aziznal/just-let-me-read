import { sql } from "drizzle-orm";

import { jlmrDate_pgInstant } from "./date-columns";

// Spread into every table.
export const timestamps = {
  createdAt: jlmrDate_pgInstant("created_at").notNull().default(sql`now()`),
  updatedAt: jlmrDate_pgInstant("updated_at").notNull().default(sql`now()`),
};
