import { okOrThrow } from "@jlmr/shared/result";
import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";

import { orpcClient } from "@/integrations/orpc/client";

// Shows whether the app reaches the server and the server reaches its database. A temporary
// check, until sign-in gives the app a real server call to make.
export function ServerStatus() {
  const [status, setStatus] = useState("Checking the server…");

  useEffect(() => {
    orpcClient.health
      .get()
      .then(okOrThrow)
      .then(
        (health) => setStatus(`Server database time: ${health.databaseTime}`),
        (error: unknown) => setStatus(`Server unreachable: ${error instanceof Error ? error.message : String(error)}`),
      );
  }, []);

  return <Text style={styles.status}>{status}</Text>;
}

const styles = StyleSheet.create({
  status: {
    paddingHorizontal: 16,
    paddingTop: 8,
    opacity: 0.6,
  },
});
