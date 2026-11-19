import { schema_registerDevice } from "@jlmr/shared/modules/device/schemas/device";
import { err, exhaustiveGuard, ok } from "@jlmr/shared/result";

import { procedure_protected } from "#/integrations/orpc/procedure.ts";

import { service_device_register } from "./services/register-device";

export const orpc_registerDevice = procedure_protected
  .input(schema_registerDevice)
  .handler(async ({ context: { auth, db }, input }) => {
    const [registerErr] = await service_device_register({ db }, { userId: auth.userId, device: input });

    if (registerErr) {
      const reason = registerErr.reason;

      switch (reason) {
        case "device/register/insert-failed":
          return err({ reason, message: "This device cannot be registered with the server." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const router_device = {
  register: orpc_registerDevice,
};
