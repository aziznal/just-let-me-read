// The same React hooks rules the Expo app gets through eslint-config-expo, plus the recommended
// JavaScript and TypeScript rules. Docs: https://eslint.org/docs/latest/use/configure/
import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  { ignores: [".output/", ".tanstack/", ".nitro/", "dist/", "src/routeTree.gen.ts"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
]);
