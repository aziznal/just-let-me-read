import { constants_textLength } from "@jlmr/shared/constants/text-length";
import { schema_device } from "@jlmr/shared/modules/device/schemas/device";
import { err, ok } from "@jlmr/shared/result";

import { storedJson_read, storedJson_write } from "#/lib/stored-json.ts";

import { constants_browserDevice } from "../constants.ts";

/**
 * This browser's device id and name. The first call in a browser creates both and stores them in
 * localStorage.
 */
export function service_browserDevice_get() {
  const stored = storedJson_read(constants_browserDevice.STORAGE_KEY, schema_device);
  if (stored !== null) return ok(stored);

  // A name such as "Chrome on macOS".
  const browser = constants_browserDevice.BROWSERS.find(([token]) => navigator.userAgent.includes(token))?.[1];
  const system = constants_browserDevice.SYSTEMS.find(([token]) => navigator.userAgent.includes(token))?.[1];
  let name: string = constants_browserDevice.FALLBACK_NAME;
  if (browser !== undefined) name = system === undefined ? browser : `${browser} on ${system}`;

  const device = schema_device.safeParse({
    id: crypto.randomUUID(),
    name: name.slice(0, constants_textLength.NAME),
  });
  if (!device.success) return err({ reason: "browser-device/get/invalid" });
  if (!storedJson_write(constants_browserDevice.STORAGE_KEY, device.data)) {
    return err({ reason: "browser-device/get/save-failed" });
  }

  return ok(device.data);
}
