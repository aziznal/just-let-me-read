import { err, exhaustiveGuard, ok } from "@jlmr/shared/result";

import { procedure_public } from "#/integrations/orpc/procedure.ts";

import { service_health_checkDatabase } from "./services/check-health-database";

export const orpc_getHealth = procedure_public.route({ method: "GET" }).handler(async ({ context: { db } }) => {
  const [checkErr, health] = await service_health_checkDatabase({ db });

  if (checkErr) {
    const reason = checkErr.reason;

    switch (reason) {
      case "health/check-database/query-failed":
      case "health/check-database/no-row":
      case "health/check-database/unreadable-time":
        return err({ reason, message: "The server cannot reach its database." });
      default:
        return exhaustiveGuard(reason);
    }
  }

  return ok(health);
});

export const router_health = {
  get: orpc_getHealth,
};
