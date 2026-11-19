import { router_device } from "#/modules/device/orpc.ts";
import { router_health } from "#/modules/health/orpc.ts";
import { router_library } from "#/modules/library/orpc.ts";
import { router_readingSession } from "#/modules/reading-session/orpc.ts";

export const router = {
  device: router_device,
  health: router_health,
  library: router_library,
  readingSession: router_readingSession,
};

// The one export the Expo app imports, as a type only (PROJECT.md D11).
export type Router = typeof router;
