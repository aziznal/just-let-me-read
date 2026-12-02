import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";

import { authClient } from "#/integrations/better-auth/client.ts";
import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";
import { JlmrTextField } from "#/lib/ui/JlmrTextField.tsx";

export const Route = createFileRoute("/sign-in")({
  head: () => ({ meta: [{ title: "Sign in · Just Let Me Read" }] }),
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const result = isSignUp
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });
    setIsSubmitting(false);
    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Try again.");
      return;
    }
    await navigate({ to: "/" });
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 py-16">
      <h1 className="text-heading1">{isSignUp ? "Create account" : "Sign in"}</h1>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          submit(event).catch((submitError: unknown) => {
            setIsSubmitting(false);
            setError(String(submitError));
          });
        }}
      >
        {isSignUp && (
          <JlmrTextField
            label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            required
          />
        )}
        <JlmrTextField
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
        <JlmrTextField
          label="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          required
        />
        {error !== null && <p className="text-danger">{error}</p>}
        <JlmrButton type="submit" variant="primary" size="lg" disabled={isSubmitting}>
          {isSignUp ? "Create account" : "Sign in"}
        </JlmrButton>
      </form>
      <JlmrButton
        variant="text"
        onClick={() => {
          setIsSignUp(!isSignUp);
          setError(null);
        }}
      >
        {isSignUp ? "I have an account. Sign in." : "No account yet? Create one."}
      </JlmrButton>
    </main>
  );
}
