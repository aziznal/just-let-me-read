import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import * as Network from "expo-network";
import { useEffect } from "react";
import { AppState } from "react-native";

import { serverTrackingSender_request } from "./server-tracking-sender";

// Sends the unsent sessions when the user signs in or the app starts signed in, when the app goes
// to the background, and when the network comes back.
// Docs: https://reactnative.dev/docs/appstate
// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/network/
export function useServerTrackingSync(userId: Schema_User["id"] | null) {
  useEffect(() => {
    if (!userId) return;

    serverTrackingSender_request(userId);

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "background") serverTrackingSender_request(userId);
    });
    const network = Network.addNetworkStateListener((state) => {
      if (state.isInternetReachable) serverTrackingSender_request(userId);
    });

    return () => {
      appState.remove();
      network.remove();
    };
  }, [userId]);
}
