import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

// better-auth owns these four tables and reads them through its Drizzle adapter. The adapter
// hands Date objects to the date columns and expects Date objects back, so these tables use
// Drizzle's timestamp builder in Date mode instead of the jlmrDate_ builders.
// Docs: https://www.better-auth.com/docs/concepts/database#core-schema
const authTimestamp = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const table_user = pgTable("user", {
  id: text("id").primaryKey().$type<Schema_User["id"]>(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: authTimestamp("created_at").notNull().defaultNow(),
  updatedAt: authTimestamp("updated_at").notNull().defaultNow(),
});

export const table_session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .$type<Schema_User["id"]>()
      .notNull()
      .references(() => table_user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: authTimestamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: authTimestamp("created_at").notNull().defaultNow(),
    updatedAt: authTimestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const table_account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .$type<Schema_User["id"]>()
      .notNull()
      .references(() => table_user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: authTimestamp("access_token_expires_at"),
    refreshTokenExpiresAt: authTimestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: authTimestamp("created_at").notNull().defaultNow(),
    updatedAt: authTimestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const table_verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: authTimestamp("expires_at").notNull(),
    createdAt: authTimestamp("created_at").notNull().defaultNow(),
    updatedAt: authTimestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);
