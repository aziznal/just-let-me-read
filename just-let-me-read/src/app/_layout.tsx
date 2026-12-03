import { Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { authClient } from "@/integrations/better-auth/client";
import { useAppDbMigrations } from "@/integrations/drizzle/use-app-db-migrations";
import { useBookDownloadSync } from "@/modules/library/use-book-download-sync";
import { useBookUploadSync } from "@/modules/library/use-book-upload-sync";
import { useServerTrackingSync } from "@/modules/tracking/use-server-tracking-sync";
import { schema_user } from "@jlmr/shared/modules/auth/schemas/user";

export default function RootLayout() {
  const { data: session, isPending } = authClient.useSession();
  // No screen reads the database before the migrations finish.
  const database = useAppDbMigrations();
  const userId = schema_user.shape.id.safeParse(session?.user.id).data ?? null;
  const syncUserId = database.status === "ready" ? userId : null;
  useServerTrackingSync(syncUserId);
  useBookUploadSync(syncUserId);
  useBookDownloadSync(syncUserId);

  if (database.status === "failed") {
    return (
      <View style={styles.centered}>
        <Text>The database on this device cannot be updated: {database.message}</Text>
      </View>
    );
  }

  // The stored session loads from SecureStore first, so the sign-in screen does not flash.
  if (isPending || database.status === "migrating") return null;

  // Gesture Handler only sees touches inside this root view.
  // Stack.Protected sends a signed-out reader to sign-in, and a signed-in reader to the library.
  // Docs: https://docs.expo.dev/router/advanced/protected/
  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack>
        <Stack.Protected guard={session !== null}>
          <Stack.Screen name="index" />
          <Stack.Screen name="reader/[bookId]" />
          <Stack.Screen name="look" />
        </Stack.Protected>
        <Stack.Protected guard={session === null}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});
