import { constants_textLength } from "@jlmr/shared/constants/text-length";
import { schema_device } from "@jlmr/shared/modules/device/schemas/device";
import { err, ok, tryCatch, tryCatchSync } from "@jlmr/shared/result";
import * as Crypto from "expo-crypto";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";

import { constants_deviceStorage } from "../constants";

/** This device's id and name. The first call on a device creates both and stores them. */
export async function service_device_get() {
  const [readError, stored] = await tryCatch(() => SecureStore.getItemAsync(constants_deviceStorage.SECURE_STORE_KEY));
  if (readError) return err({ reason: "device/get/unreadable" });

  if (stored !== null) {
    const [jsonError, json] = tryCatchSync(() => JSON.parse(stored) as unknown);
    if (jsonError) return err({ reason: "device/get/invalid" });

    const device = schema_device.safeParse(json);
    if (!device.success) return err({ reason: "device/get/invalid" });

    return ok(device.data);
  }

  const name =
    Device.deviceName?.trim() ||
    [Device.manufacturer, Device.modelName].filter(Boolean).join(" ") ||
    constants_deviceStorage.FALLBACK_NAME;
  const device = schema_device.safeParse({ id: Crypto.randomUUID(), name: name.slice(0, constants_textLength.NAME) });
  if (!device.success) return err({ reason: "device/get/invalid" });

  const [saveError] = await tryCatch(() =>
    SecureStore.setItemAsync(constants_deviceStorage.SECURE_STORE_KEY, JSON.stringify(device.data)),
  );
  if (saveError) return err({ reason: "device/get/save-failed" });

  return ok(device.data);
}
