import type { Schema_RegisterDevice } from "@jlmr/shared/modules/device/schemas/device";
import { err, ok } from "@jlmr/shared/result";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_device } from "../db/index.ts";

// Creates the device on its first register and leaves an existing row alone, so a name changed
// in settings is never overwritten by the device's default name.
export async function service_device_register(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; device: Schema_RegisterDevice },
) {
  const [insertErr] = await tryCatchDb(() =>
    ctx.db
      .insert(table_device)
      .values({ userId: args.userId, id: args.device.id, name: args.device.name })
      .onConflictDoNothing(),
  );
  if (insertErr) return err({ reason: "device/register/insert-failed" });

  return ok(undefined);
}
