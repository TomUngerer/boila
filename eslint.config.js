// Two rules only, each guarding against a bug this codebase has actually shipped.
// Run with `npm run lint` (also part of `npm run check`).
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import { reactRefresh } from "eslint-plugin-react-refresh";

export default defineConfig(
  { ignores: ["dist/**", ".astro/**", "node_modules/**", "convex/_generated/**", ".claude/**", "public/**"] },
  {
    files: ["src/**/*.{ts,tsx}", "convex/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      // A local variable named like an outer one hides it: `const t = ...` inside a
      // component that also calls the translator t() crashed the drink forms.
      "@typescript-eslint/no-shadow": ["error", { ignoreTypeValueShadow: true, ignoreFunctionTypeParameterNameValueShadow: true }],
    },
  },
  {
    // A .tsx file may export only components (types are fine), or Fast Refresh can't
    // hot-swap it and every edit reloads the module, recreating its contexts. Put
    // hooks, helpers and constants in a sibling .ts file. Strict preset on purpose:
    // @vitejs/plugin-react does not accept constant exports either.
    files: ["src/**/*.tsx"],
    extends: [reactRefresh.configs.recommended()],
  },
);
