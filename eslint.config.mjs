import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["apps/web/**", "**/generated/**", "**/dist/**"]),
  ...tseslint.configs.strict,
  {
    files: ["**/tests/**"],
    rules: { "@typescript-eslint/no-non-null-assertion": "off" },
  },
]);
