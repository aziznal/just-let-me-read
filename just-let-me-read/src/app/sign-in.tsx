import { Stack } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { authClient } from "@/integrations/better-auth/client";

// One screen for both signing in and creating an account. The root layout leaves this screen as
// soon as a session exists.
export default function SignIn() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    setError(null);
    setIsSubmitting(true);
    const result = isSignUp
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });
    setIsSubmitting(false);
    if (result.error) setError(result.error.message ?? "Something went wrong. Try again.");
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: isSignUp ? "Create account" : "Sign in" }} />
      {isSignUp && (
        <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} autoComplete="name" />
      )}
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        autoComplete={isSignUp ? "new-password" : "current-password"}
        secureTextEntry
      />
      {error !== null && <Text style={styles.error}>{error}</Text>}
      <Pressable
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        disabled={isSubmitting}
        onPress={() => {
          submit().catch((submitError: unknown) => {
            setIsSubmitting(false);
            setError(String(submitError));
          });
        }}
      >
        <Text style={styles.buttonText}>{isSignUp ? "Create account" : "Sign in"}</Text>
      </Pressable>
      <Pressable
        style={styles.switch}
        onPress={() => {
          setIsSignUp(!isSignUp);
          setError(null);
        }}
      >
        <Text>{isSignUp ? "I have an account. Sign in." : "No account yet? Create one."}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 12,
    padding: 24,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  input: {
    height: 48,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#d4d4d4",
    borderRadius: 8,
    fontSize: 16,
  },
  error: {
    color: "#dc2626",
  },
  button: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#171717",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
  },
  switch: {
    alignItems: "center",
    padding: 12,
  },
});
