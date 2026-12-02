import { createAuthClient } from "better-auth/react";

// The browser client for the web app. With no baseURL, the client calls the page's own origin.
// Docs: https://www.better-auth.com/docs/installation#create-client-instance
export const authClient = createAuthClient();
