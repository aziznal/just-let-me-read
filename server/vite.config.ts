import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(async ({ command, mode }) => {
  // The one .env at the repo root holds every jlmr port (PROJECT.md D13). Vite's loadEnv expands
  // `${VAR}` inside the file. A variable already set in process.env wins over the file, so a
  // container's own environment wins.
  // Docs: https://vite.dev/guide/api-javascript#loadenv
  const fileEnv = loadEnv(mode, path.resolve(import.meta.dirname, ".."), "");
  for (const [key, value] of Object.entries(fileEnv)) process.env[key] ??= value;

  // A build needs no env, so the Docker build runs without secrets. The built server validates
  // the env when it starts.
  const port = command === "serve" ? (await import("./src/lib/env.ts")).env.JLMR_SERVER_PORT : undefined;

  return {
    server: { port, strictPort: true },
    // tanstackStart() comes before viteReact(), as the TanStack Start setup requires.
    // nitro() builds a Node server into .output/ for the Docker image (PROJECT.md D17).
    // Docs: https://tanstack.com/start/latest/docs/framework/react/guide/hosting
    // Docs: https://tailwindcss.com/docs/installation/using-vite
    plugins: [tailwindcss(), tanstackStart(), nitro({ preset: "node-server" }), viteReact()],
  };
});
