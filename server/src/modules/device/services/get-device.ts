import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import { err, ok } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_device } from "../db/index.ts";

export async function service_device_get(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; deviceId: Schema_Device["id"] },
) {
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db
      .select({ id: table_device.id, name: table_device.name })
      .from(table_device)
      .where(and(eq(table_device.userId, args.userId), eq(table_device.id, args.deviceId)))
      .limit(1),
  );
  if (findErr) return err({ reason: "device/get/load-failed" });

  const device = rows[0];
  if (!device) return err({ reason: "device/get/not-found" });

  return ok(device);
}
